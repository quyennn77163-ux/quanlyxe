const fs = require('fs');

let content = `import React, { useState } from 'react';
import { Trip, Customer } from '../types';
import { Calendar, Download, Truck, Search, TrendingUp, Filter } from 'lucide-react';
import ExcelJS from 'exceljs';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { calculateTotalKm, calculateDriverKms } from '../utils/distance';

interface Props {
  trips: Trip[];
  customers: Customer[];
}

export default function DriverStats({ trips, customers }: Props) {
  const [selectedDriver, setSelectedDriver] = useState<string>('');
  const [viewMode, setViewMode] = useState<'day' | 'week' | 'month'>('day');
  
  const today = new Date().toISOString().split('T')[0];
  const [kpiFilterMode, setKpiFilterMode] = useState<'day' | 'week' | 'month' | 'year' | 'range' | 'all'>('month');
  const [kpiDateStr, setKpiDateStr] = useState(today);
  const [kpiStartDate, setKpiStartDate] = useState(today);
  const [kpiEndDate, setKpiEndDate] = useState(today);

  // Lấy danh sách tài xế duy nhất từ các chuyến đi
  const drivers = Array.from(new Set(trips.map(t => t.driver))).filter(Boolean).sort();

  const handleExportPDF = () => {
    const doc = new jsPDF();
    doc.text('BÁO CÁO TỔNG HỢP THEO TÀI XẾ', 14, 15);
    doc.setFontSize(10);
    doc.text(\`Ngày xuất: \${new Date().toLocaleDateString('vi-VN')}\`, 14, 22);

    const filteredForPDF = selectedDriver ? trips.filter(t => t.driver === selectedDriver) : trips;
    const allDriverKms = calculateDriverKms(filteredForPDF, customers);
    const driverStatsMap: Record<string, { trips: number, bags: number }> = {};
    
    filteredForPDF.forEach(t => {
      if (!driverStatsMap[t.driver]) driverStatsMap[t.driver] = { trips: 0, bags: 0 };
      driverStatsMap[t.driver].trips += 1;
      driverStatsMap[t.driver].bags += t.bags;
    });

    const tableData = Object.keys(driverStatsMap).sort().map(d => {
      const stats = driverStatsMap[d];
      return [
        d,
        stats.trips.toString(),
        stats.bags.toString(),
        (stats.bags * 25).toString(),
        Math.round(allDriverKms[d] || 0).toString()
      ];
    });

    autoTable(doc, {
      startY: 30,
      head: [['Tài xế', 'Tổng chuyến', 'Tổng bao', 'Tổng kg', 'Tổng KM']],
      body: tableData,
      theme: 'grid',
      headStyles: { fillColor: [79, 70, 229] },
      styles: { font: 'helvetica', fontSize: 10 }
    });

    doc.save(\`BaoCaoTaiXe_\${new Date().toISOString().split('T')[0]}.pdf\`);
  };

  const handleExportExcel = async () => {
    const workbook = new ExcelJS.Workbook();
    
    // Sheet 1: Chi tiết chuyến
    const wsTrips = workbook.addWorksheet('Chi Tiết Chuyến');
    wsTrips.addRow(['Tuần (T5-T4)', 'Ngày', 'Tài Xế', 'Chuyến', 'Khách Hàng', 'Số Bao', 'Số KM', 'Ghi Chú']);
    
    // Style headers
    wsTrips.getRow(1).font = { bold: true };
    wsTrips.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
    
    const sortedTrips = [...filteredTrips].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    
    sortedTrips.forEach(t => {
      const d = new Date(t.date);
      const day = d.getDay(); 
      const diffToThursday = day >= 4 ? day - 4 : day + 3; 
      const lastThursday = new Date(d);
      lastThursday.setDate(d.getDate() - diffToThursday);
      const nextWednesday = new Date(lastThursday);
      nextWednesday.setDate(lastThursday.getDate() + 6);
      
      const weekLabel = \`\${lastThursday.toLocaleDateString('vi-VN')} - \${nextWednesday.toLocaleDateString('vi-VN')}\`;
      const c = customers.find(c => c.id === t.customerId);
      const km = c ? c.distanceKm * 2 : 0;
      const customerName = c ? c.name : 'Unknown';
      
      wsTrips.addRow([
        weekLabel,
        t.date,
        t.driver,
        \`C\${t.tripNumber}\`,
        customerName,
        t.bags,
        km,
        t.note || ''
      ]);
    });

    // Sheet 2: Thống kê KPI
    const wsKPI = workbook.addWorksheet('KPI Tài Xế');
    wsKPI.addRow(['Tài Xế', 'Tổng Chuyến', 'Tổng Bao', 'Tổng KM']);
    wsKPI.getRow(1).font = { bold: true };
    wsKPI.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
    
    const allDriverKms = calculateDriverKms(kpiTrips, customers);
    const driverStatsMap: Record<string, { trips: number, bags: number }> = {};
    
    kpiTrips.forEach(t => {
      if (!driverStatsMap[t.driver]) driverStatsMap[t.driver] = { trips: 0, bags: 0 };
      driverStatsMap[t.driver].trips += 1;
      driverStatsMap[t.driver].bags += t.bags;
    });
    
    Object.keys(driverStatsMap).forEach(d => {
      wsKPI.addRow([d, driverStatsMap[d].trips, driverStatsMap[d].bags, allDriverKms[d] || 0]);
    });

    // Generate and download
    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = \`Bao_Cao_Chuyen_Xe_\${new Date().toISOString().split('T')[0]}.xlsx\`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Lọc dữ liệu theo tài xế
  const filteredTrips = trips.filter(t => !selectedDriver || t.driver === selectedDriver);

  // Nhóm dữ liệu
  const groupedData: Record<string, { bags: number, km: number, trips: number, label: string, tripList: Trip[] }> = {};
  filteredTrips.forEach(trip => {
    const d = new Date(trip.date);
    let key = '';
    let label = '';
    if (viewMode === 'day') {
      key = trip.date;
      label = d.toLocaleDateString('vi-VN');
    } else if (viewMode === 'month') {
      key = \`\${d.getFullYear()}-\${String(d.getMonth() + 1).padStart(2, '0')}\`;
      label = \`Tháng \${d.getMonth() + 1}, \${d.getFullYear()}\`;
    } else if (viewMode === 'week') {
      // Logic gộp tuần (Thứ 5 -> Thứ 4)
      const day = d.getDay(); // 0=CN, 1=T2,... 4=T5
      const diffToThursday = day >= 4 ? day - 4 : day + 3; 
      const lastThursday = new Date(d);
      lastThursday.setDate(d.getDate() - diffToThursday);
      
      const nextWednesday = new Date(lastThursday);
      nextWednesday.setDate(lastThursday.getDate() + 6);
      
      key = lastThursday.toISOString().split('T')[0];
      label = \`\${lastThursday.toLocaleDateString('vi-VN')} - \${nextWednesday.toLocaleDateString('vi-VN')}\`;
    }

    if (!groupedData[key]) {
      groupedData[key] = { bags: 0, km: 0, trips: 0, label, tripList: [] };
    }
    groupedData[key].trips += 1;
    groupedData[key].bags += trip.bags;
    groupedData[key].tripList.push(trip);
  });

  // Calculate KM for each group
  Object.keys(groupedData).forEach(key => {
    groupedData[key].km = calculateTotalKm(groupedData[key].tripList, customers);
  });

  const sortedKeys = Object.keys(groupedData).sort((a, b) => b.localeCompare(a)); // Mới nhất lên đầu

  // Helper for broken week
  const getBrokenWeekRange = (dateStr: string) => {
    const d = new Date(dateStr);
    const day = d.getDay(); 
    const diffToThursday = day >= 4 ? day - 4 : day + 3;
    const start = new Date(d);
    start.setDate(d.getDate() - diffToThursday);
    const end = new Date(start);
    end.setDate(start.getDate() + 6);
    return {
      start: start.toISOString().split('T')[0],
      end: end.toISOString().split('T')[0]
    };
  };

  // KPI filtered trips
  const kpiTrips = trips.filter(t => {
    if (kpiFilterMode === 'all') return true;
    if (kpiFilterMode === 'day' && t.date !== kpiDateStr) return false;
    if (kpiFilterMode === 'month' && t.date.substring(0, 7) !== kpiDateStr.substring(0, 7)) return false;
    if (kpiFilterMode === 'year' && t.date.substring(0, 4) !== kpiDateStr.substring(0, 4)) return false;
    if (kpiFilterMode === 'week') {
      const { start, end } = getBrokenWeekRange(kpiDateStr);
      if (t.date < start || t.date > end) return false;
    }
    if (kpiFilterMode === 'range' && (t.date < kpiStartDate || t.date > kpiEndDate)) return false;
    return true;
  });

  const kpiData: Record<string, { trips: number, bags: number, km: number, status: string }> = {};
  const currentKpiDriverKms = calculateDriverKms(kpiTrips, customers);
  
  kpiTrips.forEach(t => {
    if (!kpiData[t.driver]) kpiData[t.driver] = { trips: 0, bags: 0, km: currentKpiDriverKms[t.driver] || 0, status: '' };
    kpiData[t.driver].trips += 1;
    kpiData[t.driver].bags += t.bags;
  });
  
  Object.keys(kpiData).forEach(driver => {
    const data = kpiData[driver];
    if (data.km >= 1500 && data.bags >= 2000) data.status = 'Xuất Sắc';
    else if (data.km >= 1000 || data.bags >= 1000) data.status = 'Đạt Tiêu Chuẩn';
    else data.status = 'Cần Cải Thiện';
  });

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-sm font-bold text-slate-700 uppercase flex items-center gap-2">
          <Truck size={16} />
          ĐỐI SOÁT & LỊCH SỬ TÀI XẾ
        </h2>
        <div className="flex items-center gap-2">
          <button 
            onClick={() => window.print()}
            className="px-3 py-1.5 bg-primary-600 text-white text-xs font-bold rounded hover:bg-primary-700 flex items-center gap-1 shadow-sm transition-colors print:hidden"
          >
            <Download size={14} />
            <span className="hidden sm:inline">IN / PDF</span>
          </button>
          <div className="flex gap-2">
            <button 
              onClick={handleExportPDF}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-600 border border-rose-700 rounded text-xs font-semibold text-white hover:bg-rose-700 transition-colors shadow-sm"
            >
              <Download size={14} />
              Xuất PDF
            </button>
            <button 
              onClick={handleExportExcel}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-primary-600 border border-primary-700 rounded text-xs font-semibold text-white hover:bg-primary-700 transition-colors shadow-sm"
            >
              <Download size={14} />
              Xuất Excel
            </button>
          </div>
        </div>
      </div>

      {/* Bảng Thống Kê KPI */}
      <div className="bg-white rounded-lg shadow-sm border border-slate-200 flex flex-col overflow-hidden mb-6">
        <div className="p-3 border-b border-slate-200 bg-slate-50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <TrendingUp size={16} className="text-slate-500" />
            <h2 className="font-bold text-sm text-slate-700 uppercase">Thống Kê KPI Tài Xế</h2>
          </div>
          
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center bg-white border border-slate-300 rounded overflow-hidden">
              <select 
                value={kpiFilterMode} 
                onChange={(e) => setKpiFilterMode(e.target.value as any)}
                className="px-2 py-1.5 text-xs font-medium text-slate-700 bg-transparent border-none outline-none focus:ring-0"
              >
                <option value="all">Tất cả thời gian</option>
                <option value="day">Theo ngày</option>
                <option value="week">Tuần gãy (T5-T4)</option>
                <option value="month">Theo tháng</option>
                <option value="year">Theo năm</option>
                <option value="range">Khoảng ngày</option>
              </select>
            </div>

            {kpiFilterMode !== 'all' && kpiFilterMode !== 'range' && (
              <input 
                type={kpiFilterMode === 'month' ? 'month' : 'date'} 
                className="px-2 py-1.5 text-xs border border-slate-300 rounded outline-none focus:border-primary-500"
                value={kpiDateStr.substring(0, kpiFilterMode === 'month' ? 7 : 10)}
                onChange={(e) => {
                  if (kpiFilterMode === 'month') {
                    setKpiDateStr(e.target.value + '-01');
                  } else {
                    setKpiDateStr(e.target.value);
                  }
                }}
              />
            )}

            {kpiFilterMode === 'range' && (
              <div className="flex items-center gap-1">
                <input 
                  type="date" 
                  className="px-2 py-1.5 text-xs border border-slate-300 rounded outline-none focus:border-primary-500"
                  value={kpiStartDate}
                  onChange={(e) => setKpiStartDate(e.target.value)}
                />
                <span className="text-xs text-slate-500">-</span>
                <input 
                  type="date" 
                  className="px-2 py-1.5 text-xs border border-slate-300 rounded outline-none focus:border-primary-500"
                  value={kpiEndDate}
                  onChange={(e) => setKpiEndDate(e.target.value)}
                />
              </div>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead className="bg-slate-100/50">
              <tr>
                <th className="px-3 py-2 font-semibold text-slate-500">Tài Xế</th>
                <th className="px-3 py-2 font-semibold text-slate-500 text-center">Số Chuyến</th>
                <th className="px-3 py-2 font-semibold text-slate-500 text-right">Tổng Bao</th>
                <th className="px-3 py-2 font-semibold text-slate-500 text-right">Tổng KM</th>
                <th className="px-3 py-2 font-semibold text-slate-500 text-center">Đánh Giá</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {Object.keys(kpiData).map(driver => {
                const data = kpiData[driver];
                let statusClass = "bg-slate-100 text-slate-600";
                if (data.status === 'Xuất Sắc') statusClass = "bg-primary-100 text-primary-700 border border-primary-200";
                if (data.status === 'Đạt Tiêu Chuẩn') statusClass = "bg-primary-100 text-primary-700 border border-primary-200";
                if (data.status === 'Cần Cải Thiện') statusClass = "bg-teal-100 text-teal-700 border border-teal-200";
                
                return (
                  <tr key={driver} className="hover:bg-slate-50">
                    <td className="px-3 py-2 font-bold text-slate-800">{driver}</td>
                    <td className="px-3 py-2 text-center font-mono font-bold text-primary-600">{data.trips}</td>
                    <td className="px-3 py-2 text-right font-mono text-slate-700">{data.bags}</td>
                    <td className="px-3 py-2 text-right font-mono font-bold text-slate-800">{data.km}</td>
                    <td className="px-3 py-2 text-center">
                      <span className={\`px-2 py-0.5 rounded text-[10px] font-bold \${statusClass}\`}>
                        {data.status}
                      </span>
                    </td>
                  </tr>
                );
              })}
              {Object.keys(kpiData).length === 0 && (
                <tr>
                  <td colSpan={5} className="px-3 py-8 text-center text-slate-400 italic">
                    Chưa có dữ liệu chuyến đi trong khoảng thời gian này.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white p-4 rounded-lg shadow-sm border border-slate-200 flex flex-col md:flex-row gap-4 items-end print:hidden">
        <div className="w-full md:w-64">
          <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Tra Cứu Đối Soát</label>
          <div className="relative">
            <Search size={14} className="absolute left-2.5 top-2.5 text-slate-400" />
            <select 
              className="w-full pl-8 pr-3 py-1.5 border border-slate-300 rounded text-xs focus:border-primary-500 outline-none appearance-none bg-transparent"
              value={selectedDriver}
              onChange={(e) => setSelectedDriver(e.target.value)}
            >
              <option value="">Tất cả tài xế</option>
              {drivers.map(d => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={() => setViewMode('day')}
            className={\`px-3 py-1.5 text-xs font-bold rounded border transition-colors \${viewMode === 'day' ? 'bg-primary-50 text-primary-700 border-primary-200' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}\`}
          >
            THEO NGÀY
          </button>
          <button 
            onClick={() => setViewMode('week')}
            className={\`px-3 py-1.5 text-xs font-bold rounded border transition-colors \${viewMode === 'week' ? 'bg-primary-50 text-primary-700 border-primary-200' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}\`}
          >
            THEO TUẦN (T5-T4)
          </button>
          <button 
            onClick={() => setViewMode('month')}
            className={\`px-3 py-1.5 text-xs font-bold rounded border transition-colors \${viewMode === 'month' ? 'bg-primary-50 text-primary-700 border-primary-200' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}\`}
          >
            THEO THÁNG
          </button>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-slate-200 flex flex-col overflow-hidden">
        <div className="flex-1 overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead className="bg-slate-100 sticky top-0 border-b border-slate-200">
              <tr>
                <th className="px-3 py-2 font-semibold text-slate-500">Thời gian</th>
                <th className="px-3 py-2 font-semibold text-slate-500 text-center">Tổng chuyến</th>
                <th className="px-3 py-2 font-semibold text-slate-500 text-right">Tổng bao</th>
                <th className="px-3 py-2 font-semibold text-slate-500 text-right">Tổng KM (2 chiều)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sortedKeys.map(key => {
                const data = groupedData[key];
                return (
                  <tr key={key} className="hover:bg-slate-50">
                    <td className="px-3 py-2 font-bold text-slate-800 flex items-center gap-2">
                      <Calendar size={12} className="text-slate-400" />
                      {data.label}
                    </td>
                    <td className="px-3 py-2 text-center font-mono font-bold text-primary-600">{data.trips}</td>
                    <td className="px-3 py-2 text-right font-mono text-slate-700">{data.bags}</td>
                    <td className="px-3 py-2 text-right font-mono font-bold text-primary-600">{data.km}</td>
                  </tr>
                );
              })}
              {sortedKeys.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-3 py-8 text-center text-slate-400 italic">
                    Chưa có dữ liệu.
                  </td>
                </tr>
              )}
            </tbody>
            {sortedKeys.length > 0 && (
              <tfoot className="bg-slate-50 border-t border-slate-200">
                <tr>
                  <td className="px-3 py-2 font-bold text-slate-700">TỔNG CỘNG</td>
                  <td className="px-3 py-2 text-center font-mono font-bold text-primary-700">
                    {sortedKeys.reduce((sum, key) => sum + groupedData[key].trips, 0)}
                  </td>
                  <td className="px-3 py-2 text-right font-mono font-bold text-slate-800">
                    {sortedKeys.reduce((sum, key) => sum + groupedData[key].bags, 0)}
                  </td>
                  <td className="px-3 py-2 text-right font-mono font-bold text-primary-700">
                    {sortedKeys.reduce((sum, key) => sum + groupedData[key].km, 0)}
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
    </div>
  );
}
`;
fs.writeFileSync('src/pages/DriverStats.tsx', content);
