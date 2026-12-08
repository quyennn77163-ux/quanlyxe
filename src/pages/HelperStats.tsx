import React, { useState, useMemo } from 'react';
import { Trip, Helper } from '../types';
import { Users, BarChart3, TrendingUp, Calendar, Download, Award, AlertCircle, CheckCircle2, ChevronRight, FileSpreadsheet, ShieldAlert, Sparkles } from 'lucide-react';
import { getTripKg } from '../utils/calculations';
import { getBrokenWeekRange, getLocalDateString, parseLocalDate, formatDateVN } from '../utils/date';
import * as XLSX from 'xlsx';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell
} from 'recharts';

interface Props {
  helpers: Helper[];
  trips: Trip[];
}

export default function HelperStats({ helpers, trips }: Props) {
  const today = getLocalDateString();
  const [filterMode, setFilterMode] = useState<'today' | 'this_week' | 'last_week' | 'this_month' | 'range' | 'all'>('this_week');
  const [dateStart, setDateStart] = useState(today);
  const [dateEnd, setDateEnd] = useState(today);
  const [selectedHelperId, setSelectedHelperId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  // Calculate current broken week (Thu -> Wed)
  const currentWeekRange = useMemo(() => getBrokenWeekRange(today), [today]);

  // Calculate last broken week
  const lastWeekRange = useMemo(() => {
    const d = parseLocalDate(currentWeekRange.start);
    d.setDate(d.getDate() - 7);
    return getBrokenWeekRange(getLocalDateString(d));
  }, [currentWeekRange]);

  // Current month
  const currentMonthStr = today.substring(0, 7);

  // Filter trips based on selected period
  const filteredTrips = useMemo(() => {
    return trips.filter(t => {
      if (filterMode === 'today') return t.date === today;
      if (filterMode === 'this_week') return t.date >= currentWeekRange.start && t.date <= currentWeekRange.end;
      if (filterMode === 'last_week') return t.date >= lastWeekRange.start && t.date <= lastWeekRange.end;
      if (filterMode === 'this_month') return t.date.startsWith(currentMonthStr);
      if (filterMode === 'range') return t.date >= dateStart && t.date <= dateEnd;
      return true;
    });
  }, [trips, filterMode, today, currentWeekRange, lastWeekRange, currentMonthStr, dateStart, dateEnd]);

  // Helper KPI calculations
  const helperKpiList = useMemo(() => {
    const stats: Record<string, { tripsCount: number; bags: number; kg: number; trips: Trip[] }> = {};
    
    // Initialize for all known helpers
    helpers.forEach(h => {
      stats[h.id] = { tripsCount: 0, bags: 0, kg: 0, trips: [] };
    });

    filteredTrips.forEach(t => {
      const hIds = t.helperIds && t.helperIds.length > 0 
        ? t.helperIds 
        : (t.helperId ? [t.helperId] : []);

      if (hIds.length > 0) {
        const bagsPerHelper = (Number(t.bags) || 0) / hIds.length;
        const kgPerHelper = getTripKg(t) / hIds.length;

        hIds.forEach(hId => {
          if (!stats[hId]) {
            stats[hId] = { tripsCount: 0, bags: 0, kg: 0, trips: [] };
          }
          stats[hId].tripsCount += 1;
          stats[hId].bags += bagsPerHelper;
          stats[hId].kg += kgPerHelper;
          stats[hId].trips.push(t);
        });
      }
    });

    const list = helpers.map(h => {
      const data = stats[h.id] || { tripsCount: 0, bags: 0, kg: 0, trips: [] };
      const tons = Number((data.kg / 1000).toFixed(2));
      const avgBagsPerTrip = data.tripsCount > 0 ? Math.round(data.bags / data.tripsCount) : 0;
      return {
        id: h.id,
        name: h.name,
        isBackup: !!h.isBackup,
        tripsCount: data.tripsCount,
        bags: Math.round(data.bags),
        tons,
        avgBagsPerTrip,
        trips: data.trips
      };
    });

    return list.sort((a, b) => b.bags - a.bags);
  }, [helpers, filteredTrips]);

  // Overall aggregate stats
  const totalBags = useMemo(() => helperKpiList.reduce((sum, h) => sum + h.bags, 0), [helperKpiList]);
  const totalTons = useMemo(() => Number(helperKpiList.reduce((sum, h) => sum + h.tons, 0).toFixed(1)), [helperKpiList]);
  const totalTrips = useMemo(() => helperKpiList.reduce((sum, h) => sum + h.tripsCount, 0), [helperKpiList]);
  
  const regularHelpers = helperKpiList.filter(h => !h.isBackup);
  const avgBagsPerHelper = regularHelpers.length > 0 ? Math.round(totalBags / regularHelpers.length) : 0;

  // Max bags for charts
  const maxBags = Math.max(1, ...helperKpiList.map(h => h.bags));

  // Selected helper details
  const selectedHelper = helperKpiList.find(h => h.id === selectedHelperId) || helperKpiList[0];

  // Export Excel
  const exportToExcel = () => {
    const rows = helperKpiList.map((h, index) => ({
      'STT': index + 1,
      'Tên Lơ Xe': h.name,
      'Loại': h.isBackup ? 'Dự bị' : 'Chính thức',
      'Số Chuyến Hỗ Trợ': h.tripsCount,
      'Tổng Số Bao': h.bags,
      'Tổng Số Tấn': h.tons,
      'Trung Bình Bao/Chuyến': h.avgBagsPerTrip,
      'Tỷ Lệ So Với TB (%)': avgBagsPerHelper > 0 ? `${Math.round((h.bags / avgBagsPerHelper) * 100)}%` : '0%'
    }));

    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Doi_Soat_Lo_Xe');
    XLSX.writeFile(wb, `Doi_Soat_Lo_Xe_${filterMode}_${today}.xlsx`);
  };

  const displayedHelpers = helperKpiList.filter(h => 
    h.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-4">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-sm font-bold text-slate-700 dark:text-slate-100 uppercase flex items-center gap-2">
            <Users size={16} className="text-primary-600 dark:text-primary-400" />
            ĐỐI SOÁT & ĐÁNH GIÁ KPI LƠ XE
          </h2>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 italic mt-0.5">
            Quản trị khối lượng bốc xếp, kiểm tra tính công bằng và cân đối lịch trực giữa các lơ xe.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={exportToExcel}
            className="px-3 py-2 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-bold rounded hover:bg-emerald-100 dark:hover:bg-emerald-900/60 flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
          >
            <FileSpreadsheet size={14} />
            <span>XUẤT EXCEL ĐỐI SOÁT</span>
          </button>
        </div>
      </div>

      {/* Filter Period Toolbar */}
      <div className="bg-white dark:bg-slate-800 p-3 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700 flex flex-wrap gap-2 items-center justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase mr-1">Kỳ Đối Soát:</span>
          <button
            onClick={() => setFilterMode('today')}
            className={`px-3 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              filterMode === 'today'
                ? 'bg-primary-600 text-white shadow-sm'
                : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600'
            }`}
          >
            Hôm nay
          </button>
          <button
            onClick={() => setFilterMode('this_week')}
            className={`px-3 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              filterMode === 'this_week'
                ? 'bg-primary-600 text-white shadow-sm'
                : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600'
            }`}
          >
            Tuần này (T5 → T4)
          </button>
          <button
            onClick={() => setFilterMode('last_week')}
            className={`px-3 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              filterMode === 'last_week'
                ? 'bg-primary-600 text-white shadow-sm'
                : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600'
            }`}
          >
            Tuần trước
          </button>
          <button
            onClick={() => setFilterMode('this_month')}
            className={`px-3 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              filterMode === 'this_month'
                ? 'bg-primary-600 text-white shadow-sm'
                : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600'
            }`}
          >
            Tháng này
          </button>
          <button
            onClick={() => setFilterMode('range')}
            className={`px-3 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              filterMode === 'range'
                ? 'bg-primary-600 text-white shadow-sm'
                : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600'
            }`}
          >
            Tùy chọn ngày
          </button>
        </div>

        {filterMode === 'range' && (
          <div className="flex items-center gap-2 mt-2 sm:mt-0">
            <input
              type="date"
              value={dateStart}
              onChange={e => setDateStart(e.target.value)}
              className="border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 rounded px-2 py-1.5 text-xs outline-none"
            />
            <span className="text-slate-400 text-xs">→</span>
            <input
              type="date"
              value={dateEnd}
              onChange={e => setDateEnd(e.target.value)}
              className="border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 rounded px-2 py-1.5 text-xs outline-none"
            />
          </div>
        )}

        {filterMode === 'this_week' && (
          <span className="text-[11px] font-mono tabular-nums text-primary-700 dark:text-primary-300 bg-primary-50 dark:bg-primary-950/60 px-2 py-1 rounded border border-primary-200 dark:border-primary-800">
            {formatDateVN(currentWeekRange.start)} → {formatDateVN(currentWeekRange.end)}
          </span>
        )}
      </div>

      {/* KPI Highlights Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 tabular-nums">
        <div className="bg-white dark:bg-slate-800 p-3.5 rounded-lg border border-slate-200 dark:border-slate-700 shadow-sm flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <span className="text-[10px] font-bold text-slate-400 dark:text-slate-400 uppercase tracking-wider">Tổng Sản Lượng</span>
            <span className="p-1.5 bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 rounded-md">
              <Award size={16} />
            </span>
          </div>
          <div className="mt-2">
            <div className="text-xl font-mono font-black text-slate-800 dark:text-slate-100">{totalBags.toLocaleString()} <span className="text-xs font-normal text-slate-500 dark:text-slate-400 font-sans">bao</span></div>
            <div className="text-[10px] font-bold text-blue-600 dark:text-blue-400 mt-0.5">~ {totalTons} tấn hàng hóa</div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 p-3.5 rounded-lg border border-slate-200 dark:border-slate-700 shadow-sm flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <span className="text-[10px] font-bold text-slate-400 dark:text-slate-400 uppercase tracking-wider">Tổng Chuyến Hỗ Trợ</span>
            <span className="p-1.5 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 rounded-md">
              <Calendar size={16} />
            </span>
          </div>
          <div className="mt-2">
            <div className="text-xl font-mono font-black text-slate-800 dark:text-slate-100">{totalTrips} <span className="text-xs font-normal text-slate-500 dark:text-slate-400 font-sans">lượt lơ</span></div>
            <div className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">{filteredTrips.length} chuyến xe thực tế</div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 p-3.5 rounded-lg border border-slate-200 dark:border-slate-700 shadow-sm flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <span className="text-[10px] font-bold text-slate-400 dark:text-slate-400 uppercase tracking-wider">Mức TB / Lơ Xe</span>
            <span className="p-1.5 bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 rounded-md">
              <TrendingUp size={16} />
            </span>
          </div>
          <div className="mt-2">
            <div className="text-xl font-mono font-black text-slate-800 dark:text-slate-100">{avgBagsPerHelper.toLocaleString()} <span className="text-xs font-normal text-slate-500 dark:text-slate-400 font-sans">bao/người</span></div>
            <div className="text-[10px] font-bold text-purple-600 dark:text-purple-400 mt-0.5">Tiêu chuẩn đánh giá cân bằng</div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 p-3.5 rounded-lg border border-slate-200 dark:border-slate-700 shadow-sm flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <span className="text-[10px] font-bold text-slate-400 dark:text-slate-400 uppercase tracking-wider">Chênh Lệch Tải</span>
            <span className="p-1.5 bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 rounded-md">
              <AlertCircle size={16} />
            </span>
          </div>
          <div className="mt-2">
            {regularHelpers.length > 0 ? (
              <>
                <div className="text-xl font-mono font-black text-slate-800 dark:text-slate-100">
                  {Math.max(0, regularHelpers[0]?.bags - (regularHelpers[regularHelpers.length - 1]?.bags || 0)).toLocaleString()} <span className="text-xs font-normal text-slate-500 dark:text-slate-400 font-sans">bao</span>
                </div>
                <div className="text-[10px] font-bold text-amber-600 dark:text-amber-400 mt-0.5">
                  Cao nhất: {regularHelpers[0]?.name} ({regularHelpers[0]?.bags.toLocaleString()})
                </div>
              </>
            ) : (
              <div className="text-sm text-slate-400">Không có dữ liệu</div>
            )}
          </div>
        </div>
      </div>

      {/* Chart Section */}
      <div className="bg-white dark:bg-slate-800 p-4 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700">
        <div className="flex justify-between items-center mb-3">
          <h3 className="text-xs font-bold text-slate-700 dark:text-slate-100 uppercase flex items-center gap-1.5">
            <BarChart3 size={14} className="text-primary-600 dark:text-primary-400" />
            Biểu Đồ So Sánh Sản Lượng Bốc Xếp Giữa Các Lơ Xe
          </h3>
          <span className="text-[10px] text-slate-400 font-medium">Đơn vị tính: Bao (25kg tương đương)</span>
        </div>
        <div className="h-48 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={helperKpiList} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#94a3b8" strokeOpacity={0.2} />
              <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748b' }} interval={0} angle={-25} textAnchor="end" />
              <YAxis tick={{ fontSize: 10, fill: '#64748b' }} />
              <Tooltip
                formatter={(value: any) => [`${value} bao`, 'Tổng bốc xếp']}
                contentStyle={{ borderRadius: '8px', fontSize: '11px', border: 'none', backgroundColor: '#0f172a', color: '#f8fafc' }}
              />
              <Bar dataKey="bags" radius={[4, 4, 0, 0]}>
                {helperKpiList.map((entry) => {
                  const isHigh = avgBagsPerHelper > 0 && entry.bags > avgBagsPerHelper * 1.25;
                  const isLow = avgBagsPerHelper > 0 && entry.bags < avgBagsPerHelper * 0.75;
                  const color = entry.isBackup ? '#f97316' : isHigh ? '#3b82f6' : isLow ? '#f59e0b' : '#10b981';
                  return <Cell key={entry.id} fill={color} />;
                })}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-4 text-[10px] text-slate-500 dark:text-slate-400 mt-1">
          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-emerald-500"></span> Cân đối chuẩn</span>
          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-blue-500"></span> Khối lượng cao</span>
          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-amber-500"></span> Cần tăng tải</span>
          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-orange-500"></span> Lơ xe dự bị</span>
        </div>
      </div>

      {/* Main Table Matching Customers.tsx styling */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Table of Helpers */}
        <div className="lg:col-span-8 bg-white dark:bg-slate-800 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden flex flex-col">
          <div className="p-3 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 flex justify-between items-center gap-2">
            <h3 className="text-xs font-bold text-slate-700 dark:text-slate-100 uppercase">
              Bảng Tổng Hợp Đối Soát KPI Từng Lơ Xe ({helperKpiList.length})
            </h3>
            <input
              type="text"
              placeholder="Tìm theo tên lơ xe..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 rounded px-2.5 py-1.5 text-xs outline-none focus:border-primary-500 w-40"
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead className="bg-slate-100 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700">
                <tr>
                  <th className="px-3 py-2 font-semibold text-slate-500 dark:text-slate-400 uppercase w-10">STT</th>
                  <th className="px-3 py-2 font-semibold text-slate-500 dark:text-slate-400 uppercase">Tên Lơ Xe</th>
                  <th className="px-3 py-2 font-semibold text-slate-500 dark:text-slate-400 uppercase text-center w-24">Trạng Thái</th>
                  <th className="px-3 py-2 font-semibold text-slate-500 dark:text-slate-400 uppercase text-right w-20">Số Chuyến</th>
                  <th className="px-3 py-2 font-semibold text-slate-500 dark:text-slate-400 uppercase text-right w-24">Tổng Bao</th>
                  <th className="px-3 py-2 font-semibold text-slate-500 dark:text-slate-400 uppercase text-right w-20">Số Tấn</th>
                  <th className="px-3 py-2 font-semibold text-slate-500 dark:text-slate-400 uppercase text-center w-28">Đánh Giá</th>
                  <th className="px-3 py-2 font-semibold text-slate-500 dark:text-slate-400 uppercase text-right w-16"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700/70">
                {displayedHelpers.map((h, idx) => {
                  const isSelected = selectedHelper?.id === h.id;
                  const percentOfAvg = avgBagsPerHelper > 0 ? Math.round((h.bags / avgBagsPerHelper) * 100) : 100;
                  const isHigh = percentOfAvg > 125;
                  const isLow = percentOfAvg < 75;

                  return (
                    <tr
                      key={h.id}
                      onClick={() => setSelectedHelperId(h.id)}
                      className={`hover:bg-slate-50 dark:hover:bg-slate-700/40 cursor-pointer transition-colors ${
                        isSelected ? 'bg-primary-50/60 dark:bg-primary-950/40 font-medium' : ''
                      }`}
                    >
                      <td className="px-3 py-2.5 font-mono tabular-nums text-slate-400 font-bold">{idx + 1}</td>
                      <td className="px-3 py-2.5">
                        <div className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                          <span>{h.name}</span>
                          {idx === 0 && h.bags > 0 && (
                            <span className="text-[9px] bg-amber-100 dark:bg-amber-900/70 text-amber-800 dark:text-amber-200 px-1.5 py-0.5 rounded font-bold">
                              TOP 1
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        {h.isBackup ? (
                          <span className="px-2 py-0.5 bg-orange-50 dark:bg-orange-950/60 border border-orange-200 dark:border-orange-800 text-orange-700 dark:text-orange-300 rounded text-[10px] font-bold">
                            Dự bị
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 rounded text-[10px] font-bold">
                            Chính thức
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums font-bold text-slate-700 dark:text-slate-200">
                        {h.tripsCount}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums font-bold text-primary-600 dark:text-primary-400">
                        {h.bags.toLocaleString()}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums font-bold text-slate-600 dark:text-slate-300">
                        {h.tons}t
                      </td>
                      <td className="px-3 py-2.5 text-center tabular-nums">
                        {h.isBackup ? (
                          <span className="text-[10px] text-orange-600 dark:text-orange-400 font-bold">Tăng cường</span>
                        ) : isHigh ? (
                          <span className="text-[10px] text-blue-600 dark:text-blue-300 font-bold bg-blue-50 dark:bg-blue-950/60 px-1.5 py-0.5 rounded border border-blue-200 dark:border-blue-800">
                            Cao (+{percentOfAvg - 100}%)
                          </span>
                        ) : isLow ? (
                          <span className="text-[10px] text-amber-600 dark:text-amber-300 font-bold bg-amber-50 dark:bg-amber-950/60 px-1.5 py-0.5 rounded border border-amber-200 dark:border-amber-800">
                            Thấp ({percentOfAvg}%)
                          </span>
                        ) : (
                          <span className="text-[10px] text-emerald-600 dark:text-emerald-300 font-bold bg-emerald-50 dark:bg-emerald-950/60 px-1.5 py-0.5 rounded border border-emerald-200 dark:border-emerald-800">
                            Cân đối
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <button className="text-slate-400 hover:text-primary-600 dark:hover:text-primary-400 p-1">
                          <ChevronRight size={14} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right: Detailed Trip List for Selected Helper */}
        <div className="lg:col-span-4 bg-white dark:bg-slate-800 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden flex flex-col">
          <div className="p-3 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 flex justify-between items-center">
            <h3 className="text-xs font-bold text-slate-700 dark:text-slate-100 uppercase flex items-center gap-1.5">
              <Sparkles size={14} className="text-primary-600 dark:text-primary-400" />
              Chi Tiết Chuyến Của: {selectedHelper?.name || '---'}
            </h3>
            <span className="text-[10px] font-mono tabular-nums bg-white dark:bg-slate-800 px-2 py-0.5 border border-slate-200 dark:border-slate-700 rounded text-slate-600 dark:text-slate-300 font-bold">
              {selectedHelper?.trips.length || 0} chuyến
            </span>
          </div>

          <div className="p-3 flex-1 overflow-y-auto max-h-[500px]">
            {selectedHelper && selectedHelper.trips.length > 0 ? (
              <div className="space-y-2">
                {selectedHelper.trips.map((t, idx) => (
                  <div key={t.id || idx} className="p-2.5 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 rounded-lg text-xs space-y-1 hover:border-primary-300 dark:hover:border-primary-700 transition-colors">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-primary-700 dark:text-primary-300">
                        Chuyến C{t.tripNumber} ({formatDateVN(t.date)})
                      </span>
                      <span className="font-mono tabular-nums font-bold bg-primary-100 dark:bg-primary-950/70 text-primary-800 dark:text-primary-200 px-1.5 py-0.5 rounded text-[10px]">
                        {t.bags} bao ({getTripKg(t)}kg)
                      </span>
                    </div>
                    <div className="text-slate-700 dark:text-slate-300 font-medium truncate">
                      Khách: <span className="font-bold text-slate-900 dark:text-slate-100">{t.customerName || 'Chưa chọn KH'}</span>
                    </div>
                    <div className="flex justify-between text-[10px] text-slate-500 dark:text-slate-400 pt-0.5 border-t border-slate-200/60 dark:border-slate-700/60">
                      <span>Tài xế: <strong className="text-slate-700 dark:text-slate-200">{t.driver || 'Chưa xếp'}</strong></span>
                      <span>Kho: <strong className="text-slate-700 dark:text-slate-200">{t.warehouse || 'Kho A'}</strong></span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-12 text-center text-slate-400 text-xs">
                Không có chuyến nào cho lơ xe này trong kỳ đã chọn.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
