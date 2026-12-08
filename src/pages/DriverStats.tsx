import React, { useState, useMemo } from 'react';
import { Trip, Customer, Helper, Settings } from '../types';
import { Download, Truck, Search, TrendingUp, Calendar, Map, BarChart2, FileSpreadsheet } from 'lucide-react';
import { getTripKg } from '../utils/calculations';
import { calculateDriverKms, calculateEntityKms } from '../utils/distance';
import { getPdfDoc } from '../utils/pdfHelper';
import autoTable from 'jspdf-autotable';
import toast from 'react-hot-toast';
import { exportDriverReconciliationToExcel, exportDriverReconciliationToCSV } from '../utils/exportExcel';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ComposedChart, Line
} from 'recharts';
import { getBrokenWeekRange, getLocalDateString, formatDateVN } from '../utils/date';

interface Props {
  trips: Trip[];
  customers: Customer[];
  helpers?: Helper[];
  settings?: Settings;
}

export default function DriverStats({ trips, customers, helpers, settings }: Props) {
  const [selectedDriver, setSelectedDriver] = useState<string>('');
  const [selectedCustomer, setSelectedCustomer] = useState<string>('');
  const [viewMode, setViewMode] = useState<'day' | 'week' | 'month'>('day');
  
  const today = getLocalDateString();
  const [kpiFilterMode, setKpiFilterMode] = useState<'month' | 'range' | 'all'>('month');
  const [kpiMonth, setKpiMonth] = useState(today.substring(0, 7));
  const [kpiDateStart, setKpiDateStart] = useState(today);
  const [kpiDateEnd, setKpiDateEnd] = useState(today);
  const [kpiGroupMode, setKpiGroupMode] = useState<'driver' | 'vehicle'>('driver');

  const FLEET_DRIVERS = ["Thắng", "Sương", "Thuận", "Tình", "Hưng", "Tường", "Thu"];
  const allDrivers = Array.from(new Set(trips.map(t => t.driver))).filter(Boolean).filter(d => d !== "Khách" && d !== "Chưa xếp xe").sort();

  const augmentedTrips = useMemo(() => {
    return trips.flatMap(t => {
      const arr = [t];
      if (t.isTransfer && t.transferDriver) {
        arr.push({ ...t, id: t.id + '_tb', driver: t.transferDriver, isTransferHelper: true });
      }
      return arr;
    });
  }, [trips]);

  // --- KPI Heatmap & Chart Logic ---
  const kpiDataList = useMemo(() => {
    let filtered = augmentedTrips;
    if (kpiFilterMode === 'month') {
      filtered = augmentedTrips.filter(t => t.date.startsWith(kpiMonth));
    } else if (kpiFilterMode === 'range') {
      filtered = augmentedTrips.filter(t => t.date >= kpiDateStart && t.date <= kpiDateEnd);
    }
    
    // Use calculateEntityKms for these specific filtered trips
    const kms = calculateEntityKms(filtered, customers, kpiGroupMode);
    
    const stats: Record<string, { trips: number, bags: number, kg: number, km: number }> = {};
    filtered.forEach(t => {
      const d = kpiGroupMode === 'vehicle' ? (t.vehicle || 'Chưa gắn xe') : t.driver;
      if (!d || d === "Chưa xếp xe" || d === "Khách") return;
      if (!stats[d]) stats[d] = { trips: 0, bags: 0, kg: 0, km: 0 };
      stats[d].trips += 1;
      stats[d].bags += Number(t.bags) || 0;
      stats[d].kg += getTripKg(t);
      stats[d].km = kms[d] || 0;
    });
    
    return Object.entries(stats).map(([name, data]) => ({
      name,
      ...data,
      tons: Number((data.kg / 1000).toFixed(1))
    })).sort((a, b) => b.km - a.km);
  }, [augmentedTrips, customers, kpiFilterMode, kpiMonth, kpiDateStart, kpiDateEnd, kpiGroupMode]);

  // Max values for heatmap calculation
  const maxTrips = Math.max(1, ...kpiDataList.map(d => d.trips));
  const maxBags = Math.max(1, ...kpiDataList.map(d => d.bags));
  const maxKm = Math.max(1, ...kpiDataList.map(d => d.km));

  // --- History Table Logic ---
  const historyData = useMemo(() => {
    let list = augmentedTrips;
    if (selectedDriver) list = list.filter(t => t.driver === selectedDriver);
    if (selectedCustomer) list = list.filter(t => t.customerId === selectedCustomer);

    const grouped: Record<string, { trips: number, bags: number, kg: number, km: number, label: string, tripList: Trip[] }> = {};
    list.forEach(t => {
      let key = t.date;
      let label = formatDateVN(t.date);
      
      if (viewMode === 'month') {
        key = t.date.substring(0, 7);
        label = `Tháng ${key.split('-')[1]}/${key.split('-')[0]}`;
      } else if (viewMode === 'week') {
        const { start, end } = getBrokenWeekRange(t.date);
        key = start;
        label = `Tuần (${formatDateVN(start)} - ${formatDateVN(end)})`;
      }

      if (!grouped[key]) grouped[key] = { trips: 0, bags: 0, kg: 0, km: 0, label, tripList: [] };
      grouped[key].trips += 1;
      grouped[key].bags += Number(t.bags) || 0;
      grouped[key].kg += getTripKg(t);
      grouped[key].tripList.push(t);
    });

    // Calc KM for grouped lists
    Object.keys(grouped).forEach(k => {
      const gTrips = grouped[k].tripList;
      const gKms = calculateDriverKms(gTrips, customers);
      // sum all kms in this group
      grouped[k].km = Object.values(gKms).reduce((sum, val) => sum + val, 0);
    });

    return Object.entries(grouped).sort((a, b) => b[0].localeCompare(a[0])).map(e => e[1]);
  }, [augmentedTrips, customers, selectedDriver, selectedCustomer, viewMode]);

  const filterPeriodLabel = useMemo(() => {
    if (kpiFilterMode === 'month') return `Tháng ${kpiMonth}`;
    if (kpiFilterMode === 'range') return `Từ ${kpiDateStart} đến ${kpiDateEnd}`;
    return 'Toàn bộ thời gian';
  }, [kpiFilterMode, kpiMonth, kpiDateStart, kpiDateEnd]);

  const selectedCustomerName = useMemo(() => {
    return customers.find(c => c.id === selectedCustomer)?.name;
  }, [customers, selectedCustomer]);

  // Trips corresponding to current history / reconciliation filter
  const currentReconciliationTrips = useMemo(() => {
    let list = augmentedTrips;
    if (selectedDriver) list = list.filter(t => t.driver === selectedDriver);
    if (selectedCustomer) list = list.filter(t => t.customerId === selectedCustomer);
    if (kpiFilterMode === 'month') {
      list = list.filter(t => t.date.startsWith(kpiMonth));
    } else if (kpiFilterMode === 'range') {
      list = list.filter(t => t.date >= kpiDateStart && t.date <= kpiDateEnd);
    }
    return list;
  }, [augmentedTrips, selectedDriver, selectedCustomer, kpiFilterMode, kpiMonth, kpiDateStart, kpiDateEnd]);

  const handleExportExcel = () => {
    try {
      if (kpiDataList.length === 0 && historyData.length === 0) {
        toast.error('Không có dữ liệu đối soát để xuất Excel.');
        return;
      }
      const periodClean = filterPeriodLabel.replace(/[^a-zA-Z0-9]/g, '_');
      const filename = `Bao_Cao_Doi_Soat_${kpiGroupMode === 'vehicle' ? 'Dau_Xe' : 'Tai_Xe'}_${periodClean}_${getLocalDateString()}.xlsx`;

      exportDriverReconciliationToExcel({
        kpiDataList,
        historyData,
        trips: currentReconciliationTrips,
        customers,
        helpers: helpers || [],
        groupMode: kpiGroupMode,
        filterPeriodLabel,
        selectedDriver: selectedDriver || undefined,
        selectedCustomerName: selectedCustomerName || undefined,
        dieselPriceVnd: settings?.dieselPriceVnd || 21500,
        defaultFuelRateL100Km: settings?.defaultFuelRateL100Km || 14,
        filename
      });

      toast.success('Đã xuất thành công file Excel Báo Cáo Đối Soát Tài Xế (.xlsx)!');
    } catch (err: any) {
      toast.error(err.message || 'Lỗi khi xuất file Excel');
    }
  };

  const handleExportCSV = () => {
    try {
      if (kpiDataList.length === 0 && historyData.length === 0) {
        toast.error('Không có dữ liệu đối soát để xuất CSV.');
        return;
      }
      const periodClean = filterPeriodLabel.replace(/[^a-zA-Z0-9]/g, '_');
      const filename = `Bao_Cao_Doi_Soat_${kpiGroupMode === 'vehicle' ? 'Dau_Xe' : 'Tai_Xe'}_${periodClean}_${getLocalDateString()}.csv`;

      exportDriverReconciliationToCSV({
        kpiDataList,
        historyData,
        groupMode: kpiGroupMode,
        filterPeriodLabel,
        selectedDriver: selectedDriver || undefined,
        selectedCustomerName: selectedCustomerName || undefined,
        dieselPriceVnd: settings?.dieselPriceVnd || 21500,
        defaultFuelRateL100Km: settings?.defaultFuelRateL100Km || 14,
        filename
      });

      toast.success('Đã xuất thành công file CSV Đối Soát Tài Xế (UTF-8)!');
    } catch (err: any) {
      toast.error(err.message || 'Lỗi khi xuất file CSV');
    }
  };

  const handleExportPDF = async () => {
    const doc = await getPdfDoc();
    doc.text('BÁO CÁO ĐỐI SOÁT TÀI XẾ', 14, 15);
    doc.setFontSize(10);
    doc.text(`Ngày xuất: ${new Date().toLocaleDateString('vi-VN')}`, 14, 22);
    
    const tableData = historyData.map(d => [
      d.label,
      d.trips.toString(),
      d.bags.toString(),
      Math.round(d.km).toString()
    ]);
    
    tableData.push([
      'TỔNG CỘNG',
      historyData.reduce((s, d) => s + d.trips, 0).toString(),
      historyData.reduce((s, d) => s + d.bags, 0).toString(),
      Math.round(historyData.reduce((s, d) => s + d.km, 0)).toString()
    ]);

    autoTable(doc, {
      startY: 25,
      head: [['Thời gian', 'Tổng chuyến', 'Tổng bao', 'Tổng KM']],
      body: tableData,
      theme: 'grid'
    });
    doc.save(`doi-soat-tai-xe-${Date.now()}.pdf`);
  };

  const getOptimalRouteUrl = (tripList: Trip[]) => {
    const customerIds = Array.from(new Set(tripList.map(t => t.customerId))).filter(Boolean);
    if (customerIds.length === 0) return '#';
    const addresses = customerIds.map(id => customers.find(c => c.id === id)?.address || '').filter(a => a.trim() !== '');
    if (addresses.length === 0) return '#';
    if (addresses.length === 1) return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(addresses[0])}`;
    
    const origin = addresses[0];
    const destination = addresses[addresses.length - 1];
    const waypoints = addresses.slice(1, -1);
    let url = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(destination)}`;
    if (waypoints.length > 0) url += `&waypoints=optimize:true|${waypoints.map(w => encodeURIComponent(w)).join('|')}`;
    return url;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 print:hidden">
        <h2 className="text-sm font-bold text-slate-700 dark:text-slate-100 uppercase flex items-center gap-2">
          <Truck size={16} className="text-primary-600 dark:text-primary-400" /> ĐỐI SOÁT & KPI TÀI XẾ
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          <button 
            onClick={handleExportExcel} 
            className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
            title="Xuất báo cáo đối soát & KPI đầy đủ ra file Excel (.xlsx)"
          >
            <FileSpreadsheet size={14} />
            <span>XUẤT EXCEL</span>
          </button>
          <button 
            onClick={handleExportCSV} 
            className="px-3 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
            title="Xuất dữ liệu đối soát ra file CSV chuẩn UTF-8"
          >
            <Download size={14} />
            <span>XUẤT CSV</span>
          </button>
          <button onClick={() => window.print()} className="px-3 py-2 bg-slate-600 hover:bg-slate-700 text-white text-xs font-bold rounded shadow-sm cursor-pointer">
            IN / PDF
          </button>
        </div>
      </div>

      {/* CHART SECTION */}
      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 flex flex-col xl:flex-row justify-between gap-4">
          <div className="flex items-center gap-2">
            <BarChart2 size={18} className="text-primary-600 dark:text-primary-400" />
            <h3 className="font-bold text-slate-700 dark:text-slate-100 uppercase text-sm">Biểu đồ So Sánh (KM & Tấn)</h3>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 border-r border-slate-300 dark:border-slate-700 pr-3">
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">Đối tượng:</span>
              <select 
                className="px-2 py-1.5 text-xs border border-slate-300 dark:border-slate-600 rounded outline-none bg-white dark:bg-slate-900 font-semibold text-primary-700 dark:text-primary-300"
                value={kpiGroupMode}
                onChange={e => setKpiGroupMode(e.target.value as any)}
              >
                <option value="driver">Tài xế</option>
                <option value="vehicle">Đầu xe</option>
              </select>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">Thời gian:</span>
              <select 
                className="px-2 py-1.5 text-xs border border-slate-300 dark:border-slate-600 rounded outline-none bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100"
                value={kpiFilterMode}
                onChange={e => setKpiFilterMode(e.target.value as any)}
              >
                <option value="month">Trong tháng</option>
                <option value="range">Khoảng ngày</option>
                <option value="all">Tất cả thời gian</option>
              </select>
              {kpiFilterMode === 'month' && (
                <input type="month" className="px-2 py-1.5 text-xs border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 rounded outline-none" value={kpiMonth} onChange={e => setKpiMonth(e.target.value)} />
              )}
              {kpiFilterMode === 'range' && (
                <div className="flex items-center gap-1">
                  <input type="date" className="px-2 py-1.5 text-xs border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 rounded outline-none" value={kpiDateStart} onChange={e => setKpiDateStart(e.target.value)} />
                  <span className="text-slate-400">-</span>
                  <input type="date" className="px-2 py-1.5 text-xs border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 rounded outline-none" value={kpiDateEnd} onChange={e => setKpiDateEnd(e.target.value)} />
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="p-4 h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={kpiDataList} margin={{ top: 20, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#94a3b8" strokeOpacity={0.2} />
              <XAxis dataKey="name" tick={{fontSize: 12, fill: '#64748b', fontWeight: 600}} axisLine={false} tickLine={false} />
              <YAxis yAxisId="left" tick={{fontSize: 12, fill: '#4f46e5'}} axisLine={false} tickLine={false} />
              <YAxis yAxisId="right" orientation="right" tick={{fontSize: 12, fill: '#0ea5e9'}} axisLine={false} tickLine={false} />
              <Tooltip cursor={{fill: 'rgba(148, 163, 184, 0.12)'}} contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.2)', backgroundColor: '#0f172a', color: '#f8fafc'}} />
              <Legend wrapperStyle={{fontSize: '12px'}} />
              <Bar yAxisId="left" dataKey="km" name="Tổng KM" fill="#4f46e5" radius={[4, 4, 0, 0]} maxBarSize={40} />
              <Bar yAxisId="right" dataKey="tons" name="Số Tấn" fill="#0ea5e9" radius={[4, 4, 0, 0]} maxBarSize={40} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* HEATMAP TABLE */}
      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 flex items-center justify-between flex-wrap gap-2">
          <h3 className="font-bold text-slate-700 dark:text-slate-100 uppercase text-sm">{kpiGroupMode === 'vehicle' ? 'Bảng KPI Đầu Xe (Heatmap)' : 'Bảng KPI Tài Xế (Heatmap)'}</h3>
          <div className="flex items-center gap-2">
            <button
              onClick={handleExportExcel}
              className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-800 px-2.5 py-1.5 rounded flex items-center gap-1 cursor-pointer transition-colors"
              title="Xuất bảng KPI & Đối soát ra Excel"
            >
              <FileSpreadsheet size={13} />
              <span>Xuất Excel KPI</span>
            </button>
            <button
              onClick={handleExportCSV}
              className="text-[11px] font-bold text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/60 border border-teal-200 dark:border-teal-800 px-2.5 py-1.5 rounded flex items-center gap-1 cursor-pointer transition-colors"
              title="Xuất bảng KPI & Đối soát ra CSV"
            >
              <Download size={13} />
              <span>Xuất CSV</span>
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead className="bg-slate-100/80 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th className="px-4 py-3 font-bold text-slate-500 dark:text-slate-400">{kpiGroupMode === 'vehicle' ? 'Đầu Xe' : 'Tài Xế'}</th>
                <th className="px-4 py-3 font-bold text-slate-500 dark:text-slate-400 text-center">Số Chuyến</th>
                <th className="px-4 py-3 font-bold text-slate-500 dark:text-slate-400 text-center">Tổng Bao</th>
                <th className="px-4 py-3 font-bold text-slate-500 dark:text-slate-400 text-center">Khối Lượng (Tấn)</th>
                <th className="px-4 py-3 font-bold text-slate-500 dark:text-slate-400 text-center">Tổng KM</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700/70">
              {kpiDataList.map((data, index) => {
                const tripIntensity = data.trips / maxTrips;
                const bagsIntensity = data.bags / maxBags;
                const kmIntensity = data.km / maxKm;
                
                return (
                  <tr key={data.name} className="hover:bg-slate-50 dark:hover:bg-slate-700/40 transition-colors">
                    <td className="px-4 py-3 font-bold text-slate-800 dark:text-slate-100 border-r border-slate-100 dark:border-slate-700/70">
                      {index === 0 && <span className="mr-1">🏆</span>}
                      {data.name}
                    </td>
                    <td className="px-4 py-3 text-center font-mono tabular-nums font-bold text-slate-900 dark:text-slate-100" style={{ backgroundColor: `rgba(16, 185, 129, ${tripIntensity * 0.35})` }}>
                      {data.trips}
                    </td>
                    <td className="px-4 py-3 text-center font-mono tabular-nums font-bold text-slate-900 dark:text-slate-100" style={{ backgroundColor: `rgba(245, 158, 11, ${bagsIntensity * 0.35})` }}>
                      {data.bags.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-center font-mono tabular-nums font-bold text-slate-900 dark:text-slate-100" style={{ backgroundColor: `rgba(245, 158, 11, ${bagsIntensity * 0.2})` }}>
                      {data.tons} t
                    </td>
                    <td className="px-4 py-3 text-center font-mono tabular-nums font-bold text-slate-900 dark:text-slate-100" style={{ backgroundColor: `rgba(79, 70, 229, ${kmIntensity * 0.35})` }}>
                      {Math.round(data.km).toLocaleString()}
                    </td>
                  </tr>
                );
              })}
              {kpiDataList.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-400 italic">Không có dữ liệu</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* HISTORY & FILTER TABLE */}
      <div className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
        <h3 className="font-bold text-slate-700 dark:text-slate-100 uppercase text-sm mb-4">Lịch Sử Đối Soát</h3>
        <div className="flex flex-col md:flex-row gap-4 mb-4 items-end">
          <div className="flex-1 md:max-w-xs w-full">
            <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Lọc Tài Xế</label>
            <select className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 rounded text-xs outline-none" value={selectedDriver} onChange={e => setSelectedDriver(e.target.value)}>
              <option value="">Tất cả tài xế</option>
              {allDrivers.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
          <div className="flex-1 md:max-w-xs w-full">
            <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Lọc Khách Hàng</label>
            <select className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 rounded text-xs outline-none" value={selectedCustomer} onChange={e => setSelectedCustomer(e.target.value)}>
              <option value="">Tất cả khách hàng</option>
              {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="flex gap-2">
            <button onClick={() => setViewMode('day')} className={`px-3 py-2 text-xs font-bold rounded border cursor-pointer ${viewMode === 'day' ? 'bg-primary-50 dark:bg-primary-950/60 text-primary-700 dark:text-primary-300 border-primary-300 dark:border-primary-700' : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-700'}`}>Theo Ngày</button>
            <button onClick={() => setViewMode('week')} className={`px-3 py-2 text-xs font-bold rounded border cursor-pointer ${viewMode === 'week' ? 'bg-primary-50 dark:bg-primary-950/60 text-primary-700 dark:text-primary-300 border-primary-300 dark:border-primary-700' : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-700'}`}>Theo Tuần</button>
            <button onClick={() => setViewMode('month')} className={`px-3 py-2 text-xs font-bold rounded border cursor-pointer ${viewMode === 'month' ? 'bg-primary-50 dark:bg-primary-950/60 text-primary-700 dark:text-primary-300 border-primary-300 dark:border-primary-700' : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-700'}`}>Theo Tháng</button>
          </div>
          <div className="ml-auto flex items-center gap-2 flex-wrap">
            <button 
              onClick={handleExportExcel} 
              className="flex items-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 border border-emerald-700 rounded text-xs font-bold text-white shadow-sm transition-colors cursor-pointer"
              title="Xuất bảng đối soát lịch sử ra file Excel (.xlsx)"
            >
              <FileSpreadsheet size={14} /> Xuất Excel
            </button>
            <button 
              onClick={handleExportCSV} 
              className="flex items-center gap-1.5 px-3 py-2 bg-teal-600 hover:bg-teal-700 border border-teal-700 rounded text-xs font-bold text-white shadow-sm transition-colors cursor-pointer"
              title="Xuất bảng đối soát lịch sử ra file CSV (.csv)"
            >
              <Download size={14} /> Xuất CSV
            </button>
            <button 
              onClick={handleExportPDF} 
              className="flex items-center gap-1.5 px-3 py-2 bg-rose-600 hover:bg-rose-700 border border-rose-700 rounded text-xs font-bold text-white shadow-sm transition-colors cursor-pointer"
            >
              <Download size={14} /> Xuất PDF
            </button>
          </div>
        </div>

        <div className="overflow-x-auto border border-slate-200 dark:border-slate-700 rounded-lg">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-100 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th className="px-4 py-3 font-semibold text-slate-500 dark:text-slate-400">Thời gian</th>
                <th className="px-4 py-3 font-semibold text-slate-500 dark:text-slate-400 text-center">Tổng chuyến</th>
                <th className="px-4 py-3 font-semibold text-slate-500 dark:text-slate-400 text-right">Tổng bao</th>
                <th className="px-4 py-3 font-semibold text-slate-500 dark:text-slate-400 text-right">Tổng KM</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700/70">
              {historyData.map((data, idx) => (
                <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-700/40">
                  <td className="px-4 py-3 font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2 flex-wrap">
                    <Calendar size={12} className="text-slate-400" /> {data.label}
                    {viewMode === 'day' && data.tripList.length > 0 && (
                      <a href={getOptimalRouteUrl(data.tripList)} target="_blank" rel="noreferrer" className="ml-2 inline-flex items-center gap-1 px-2 py-1 bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 rounded text-[10px]">
                        <Map size={12} /> Tối ưu lộ trình
                      </a>
                    )}
                  </td>
                  <td className="px-4 py-3 text-center font-mono tabular-nums font-bold text-primary-600 dark:text-primary-400">{data.trips}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-200">{data.bags.toLocaleString()}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums font-bold text-primary-600 dark:text-primary-400">{Math.round(data.km).toLocaleString()}</td>
                </tr>
              ))}
              {historyData.length === 0 && <tr><td colSpan={4} className="p-8 text-center text-slate-400">Không có dữ liệu</td></tr>}
            </tbody>
            {historyData.length > 0 && (
              <tfoot className="bg-slate-50 dark:bg-slate-900/70 border-t border-slate-200 dark:border-slate-700 font-bold tabular-nums">
                <tr>
                  <td className="px-4 py-3 text-slate-700 dark:text-slate-200">TỔNG CỘNG</td>
                  <td className="px-4 py-3 text-center font-mono text-primary-700 dark:text-primary-300">{historyData.reduce((s, d) => s + d.trips, 0)}</td>
                  <td className="px-4 py-3 text-right font-mono text-slate-800 dark:text-slate-100">{historyData.reduce((s, d) => s + d.bags, 0).toLocaleString()}</td>
                  <td className="px-4 py-3 text-right font-mono text-primary-700 dark:text-primary-300">{Math.round(historyData.reduce((s, d) => s + d.km, 0)).toLocaleString()}</td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
    </div>
  );
}
