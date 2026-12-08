import React, { useState, useMemo } from 'react';
import { Customer, Trip, Helper } from '../types';
import { calculateEntityKms } from '../utils/distance';
import { getTripKg } from '../utils/calculations';
import { getBrokenWeekRange, getLocalDateString, parseLocalDate, formatDateVN } from '../utils/date';
import { BrainCircuit, Loader2, BarChart2, Lightbulb, BookmarkPlus, ShieldCheck, Sparkles, Truck } from 'lucide-react';
import Markdown from 'react-markdown';
import toast from 'react-hot-toast';

interface Props {
  trips: Trip[];
  helpers: Helper[];
  customers: Customer[];
}

interface WeeklyPlanItem {
  driver: string;
  loadAdjustment: string;
  recommendedHelpers: string[];
  strategyNote: string;
}

export default function AIAnalysis({ trips, helpers, customers }: Props) {
  const today = getLocalDateString();
  const [periodMode, setPeriodMode] = useState<'this_week' | 'last_week' | 'this_month' | 'range'>('this_week');
  const [customStart, setCustomStart] = useState(today);
  const [customEnd, setCustomEnd] = useState(today);
  
  const [analysis, setAnalysis] = useState('');
  const [suggestion, setSuggestion] = useState('');
  const [weeklyPlan, setWeeklyPlan] = useState<WeeklyPlanItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [isSavedPlan, setIsSavedPlan] = useState(() => !!localStorage.getItem('active_ai_weekly_plan'));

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

  // Period label & filtered trips
  const { periodLabel, periodTrips } = useMemo(() => {
    let label = '';
    let filtered = trips;

    if (periodMode === 'this_week') {
      label = `Tuần này (${formatDateVN(currentWeekRange.start)} đến ${formatDateVN(currentWeekRange.end)})`;
      filtered = trips.filter(t => t.date >= currentWeekRange.start && t.date <= currentWeekRange.end);
    } else if (periodMode === 'last_week') {
      label = `Tuần trước (${formatDateVN(lastWeekRange.start)} đến ${formatDateVN(lastWeekRange.end)})`;
      filtered = trips.filter(t => t.date >= lastWeekRange.start && t.date <= lastWeekRange.end);
    } else if (periodMode === 'this_month') {
      label = `Tháng ${currentMonthStr}`;
      filtered = trips.filter(t => t.date.startsWith(currentMonthStr));
    } else {
      label = `Từ ${formatDateVN(customStart)} đến ${formatDateVN(customEnd)}`;
      filtered = trips.filter(t => t.date >= customStart && t.date <= customEnd);
    }

    return { periodLabel: label, periodTrips: filtered };
  }, [periodMode, trips, currentWeekRange, lastWeekRange, currentMonthStr, customStart, customEnd]);

  // Handle AI Audit & Plan
  const handleAnalyze = async () => {
    if (periodTrips.length === 0) {
      toast.error(`Không có dữ liệu chuyến xe nào trong kỳ: ${periodLabel}`);
      return;
    }

    setLoading(true);
    setError('');

    try {
      // 1. Calculate Driver Stats for this period
      const driverKms = calculateEntityKms(periodTrips, customers, 'driver');
      const driverStats: Record<string, { trips: number; bags: number; km: number }> = {};
      
      periodTrips.forEach(t => {
        const d = t.driver;
        if (!d || d === 'Chưa xếp xe' || d === 'Khách') return;
        if (!driverStats[d]) driverStats[d] = { trips: 0, bags: 0, km: 0 };
        driverStats[d].trips += 1;
        driverStats[d].bags += Number(t.bags) || 0;
        driverStats[d].km = driverKms[d] || 0;
      });

      // 2. Calculate Helper Stats for this period
      const helperStats: Record<string, { name: string; isBackup: boolean; trips: number; bags: number }> = {};
      helpers.forEach(h => {
        helperStats[h.id] = { name: h.name, isBackup: !!h.isBackup, trips: 0, bags: 0 };
      });

      periodTrips.forEach(t => {
        const hIds = t.helperIds && t.helperIds.length > 0 
          ? t.helperIds 
          : (t.helperId ? [t.helperId] : []);

        const bagsPerHelper = (Number(t.bags) || 0) / (hIds.length || 1);
        hIds.forEach(hId => {
          if (helperStats[hId]) {
            helperStats[hId].trips += 1;
            helperStats[hId].bags += Math.round(bagsPerHelper);
          }
        });
      });

      const response = await fetch('/api/ai/analyze-trends', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          timeRangeLabel: periodLabel,
          driverStats,
          helperStats: Object.values(helperStats),
          driverKms,
          trips: periodTrips,
          helpers
        })
      });

      if (!response.ok) {
        let errStr = `Lỗi API: ${response.status}`;
        try {
          const errData = await response.json();
          errStr += ' ' + (errData.details || errData.error || '');
        } catch (e) {}
        throw new Error(errStr);
      }

      const data = await response.json();
      setAnalysis(data.analysis || 'Không có dữ liệu phân tích.');
      setSuggestion(data.suggestion || 'Không có đề xuất.');
      setWeeklyPlan(data.weeklyPlan || []);

      toast.success('Đã hoàn thành đối soát KPI và lập kế hoạch đề xuất tuần sau!');
    } catch (err: any) {
      setError(err.message || 'Đã xảy ra lỗi khi phân tích AI.');
      toast.error('Có lỗi xảy ra khi phân tích.');
    } finally {
      setLoading(false);
    }
  };

  // Save suggestion to system storage so DispatchBoard can utilize it
  const handleSaveWeeklyPlan = () => {
    if (weeklyPlan.length === 0) return;
    localStorage.setItem('active_ai_weekly_plan', JSON.stringify({
      periodLabel,
      createdAt: new Date().toISOString(),
      plan: weeklyPlan
    }));
    setIsSavedPlan(true);
    toast.success('Đã lưu gợi ý vào Hệ Thống Xếp Xe! Bạn có thể xem và áp dụng trực tiếp tại trang Xếp Xe.');
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-sm font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2 uppercase">
            <BrainCircuit size={18} className="text-primary-600 dark:text-primary-400" />
            AI TỰ ĐỘNG ĐỐI SOÁT KPI & ĐỀ XUẤT PHÂN BỔ TUẦN SAU
          </h2>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 italic mt-0.5">
            Phân tích tự động độ cân bằng công việc của Tài xế & Lơ xe trong một kỳ, từ đó đưa ra kế hoạch điều phối tuần sau.
          </p>
        </div>

        <button 
          onClick={handleAnalyze}
          disabled={loading || trips.length === 0}
          className={`px-4 py-2.5 text-xs font-bold rounded-lg flex items-center gap-2 shadow-sm transition-all cursor-pointer ${
            loading || trips.length === 0
              ? 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400 cursor-not-allowed'
              : 'bg-primary-600 text-white hover:bg-primary-700'
          }`}
        >
          {loading ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
          <span>{loading ? 'AI ĐANG ĐỐI SOÁT & LẬP KẾ HOẠCH...' : '1-CLICK: ĐỐI SOÁT & GỢI Ý TUẦN SAU'}</span>
        </button>
      </div>

      {/* Period Selection Bar */}
      <div className="bg-white dark:bg-slate-800 p-3 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700 flex flex-wrap gap-3 items-center justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase mr-1">Khoảng Thời Gian Đối Soát:</span>
          <button
            onClick={() => setPeriodMode('this_week')}
            className={`px-3 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              periodMode === 'this_week'
                ? 'bg-primary-600 text-white shadow-xs'
                : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600'
            }`}
          >
            Tuần này (T5 → T4)
          </button>

          <button
            onClick={() => setPeriodMode('last_week')}
            className={`px-3 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              periodMode === 'last_week'
                ? 'bg-primary-600 text-white shadow-xs'
                : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600'
            }`}
          >
            Tuần trước
          </button>

          <button
            onClick={() => setPeriodMode('this_month')}
            className={`px-3 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              periodMode === 'this_month'
                ? 'bg-primary-600 text-white shadow-xs'
                : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600'
            }`}
          >
            Tháng này
          </button>

          <button
            onClick={() => setPeriodMode('range')}
            className={`px-3 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              periodMode === 'range'
                ? 'bg-primary-600 text-white shadow-xs'
                : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600'
            }`}
          >
            Tùy chọn ngày
          </button>
        </div>

        {periodMode === 'range' && (
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={customStart}
              onChange={e => setCustomStart(e.target.value)}
              className="border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded px-2 py-1.5 text-xs outline-none"
            />
            <span className="text-slate-400 text-xs">→</span>
            <input
              type="date"
              value={customEnd}
              onChange={e => setCustomEnd(e.target.value)}
              className="border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded px-2 py-1.5 text-xs outline-none"
            />
          </div>
        )}

        <span className="text-xs font-mono tabular-nums font-bold text-primary-700 dark:text-primary-300 bg-primary-50 dark:bg-primary-950/60 px-2.5 py-1 rounded border border-primary-200 dark:border-primary-800">
          {periodTrips.length} chuyến trong kỳ: {periodLabel}
        </span>
      </div>

      {error && (
        <div className="bg-red-50 dark:bg-red-950/50 border-l-4 border-red-500 p-3 rounded text-xs font-bold text-red-700 dark:text-red-300 shadow-xs">
          {error}
        </div>
      )}

      {/* Initial Empty State */}
      {!analysis && !loading && !error && (
        <div className="bg-white dark:bg-slate-800 p-8 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700 flex flex-col items-center justify-center text-center">
          <div className="w-14 h-14 bg-primary-50 dark:bg-primary-950/60 rounded-full flex items-center justify-center mb-3 text-primary-600 dark:text-primary-400">
            <Sparkles size={28} />
          </div>
          <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100 mb-1 uppercase">Sẵn Sàng Đối Soát & Lập Kế Hoạch</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-lg mb-4">
            Chọn một khoảng thời gian (ví dụ: Tuần này, Tuần trước) và bấm nút <strong>"1-Click: Đối Soát & Gợi Ý Tuần Sau"</strong>. 
            AI sẽ tự động tính toán tổng KM, sản lượng bao bốc xếp của từng tài xế và lơ xe, tìm ra những người vượt tải hoặc thiếu việc, 
            và xuất ra bảng kế hoạch phân bổ cụ thể cho tuần tiếp theo để nạp vào hệ thống xếp xe.
          </p>
        </div>
      )}

      {/* Analysis Results */}
      {(analysis || suggestion || weeklyPlan.length > 0) && (
        <div className="space-y-4">
          {/* Action Bar for applying weekly plan */}
          {weeklyPlan.length > 0 && (
            <div className="bg-gradient-to-r from-primary-600 to-indigo-600 text-white p-3.5 rounded-lg shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div>
                <div className="font-bold text-xs uppercase flex items-center gap-1.5 tabular-nums">
                  <ShieldCheck size={16} />
                  KẾ HOẠCH ĐIỀU PHỐI ĐỀ XUẤT CHO TUẦN TIẾP THEO ({weeklyPlan.length} TÀI XẾ)
                </div>
                <div className="text-[11px] text-white/80 mt-0.5">
                  Dựa trên kết quả đối soát thực tế của: {periodLabel}
                </div>
              </div>

              <button
                onClick={handleSaveWeeklyPlan}
                className="px-3.5 py-2 bg-white text-primary-700 hover:bg-primary-50 rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
              >
                <BookmarkPlus size={14} />
                <span>{isSavedPlan ? 'CẬP NHẬT VÀO HỆ THỐNG XẾP XE' : 'LƯU & KÍCH HOẠT VÀO XẾP XE'}</span>
              </button>
            </div>
          )}

          {/* Structured Weekly Plan Table */}
          {weeklyPlan.length > 0 && (
            <div className="bg-white dark:bg-slate-800 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
              <div className="p-3 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-700 dark:text-slate-200 uppercase flex items-center gap-1.5">
                  <Truck size={14} className="text-primary-600 dark:text-primary-400" />
                  Bảng Phân Bổ Gợi Ý Cụ Thể Từng Xe Cho Tuần Sau
                </h3>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">Tự động cân bằng tải lao động</span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse">
                  <thead className="bg-slate-100 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700">
                    <tr>
                      <th className="px-3 py-2 font-semibold text-slate-500 dark:text-slate-400 uppercase w-28">Tài Xế</th>
                      <th className="px-3 py-2 font-semibold text-slate-500 dark:text-slate-400 uppercase w-32 text-center">Định Hướng Tuần Sau</th>
                      <th className="px-3 py-2 font-semibold text-slate-500 dark:text-slate-400 uppercase w-48">Lơ Xe Ưu Tiên Ghép Cặp</th>
                      <th className="px-3 py-2 font-semibold text-slate-500 dark:text-slate-400 uppercase">Lý Do & Chiến Lược Điều Phối</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-700/70">
                    {weeklyPlan.map((item, idx) => {
                      const isReduce = item.loadAdjustment.toLowerCase().includes('giảm');
                      const isIncrease = item.loadAdjustment.toLowerCase().includes('tăng');

                      return (
                        <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-700/40 transition-colors">
                          <td className="px-3 py-2.5 font-bold text-slate-800 dark:text-slate-100 text-xs">
                            Xe {item.driver}
                          </td>
                          <td className="px-3 py-2.5 text-center">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                              isReduce 
                                ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800' 
                                : isIncrease 
                                ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800' 
                                : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                            }`}>
                              {item.loadAdjustment}
                            </span>
                          </td>
                          <td className="px-3 py-2.5">
                            <div className="flex flex-wrap gap-1">
                              {item.recommendedHelpers && item.recommendedHelpers.length > 0 ? (
                                item.recommendedHelpers.map((hName, hIdx) => (
                                  <span key={hIdx} className="bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 px-1.5 py-0.5 rounded text-[10px] font-bold border border-slate-200 dark:border-slate-600">
                                    {hName}
                                  </span>
                                ))
                              ) : (
                                <span className="text-slate-400 italic text-[10px]">Theo lịch luân phiên</span>
                              )}
                            </div>
                          </td>
                          <td className="px-3 py-2.5 text-slate-600 dark:text-slate-300 text-xs leading-relaxed">
                            {item.strategyNote}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Detailed Markdown Reports */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white dark:bg-slate-800 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700 flex flex-col overflow-hidden">
              <div className="p-3 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 flex items-center gap-2">
                <BarChart2 size={16} className="text-slate-500 dark:text-slate-400" />
                <h3 className="font-bold text-xs text-slate-700 dark:text-slate-200 uppercase">1. Báo Cáo Đối Soát KPI Trong Kỳ</h3>
              </div>
              <div className="p-4 text-xs text-slate-700 dark:text-slate-200 leading-relaxed max-h-[450px] overflow-y-auto">
                <div className="markdown-body dark:text-slate-200">
                  <Markdown>{analysis}</Markdown>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-800 rounded-lg shadow-sm border border-primary-200 dark:border-primary-800 flex flex-col overflow-hidden ring-1 ring-primary-500/10">
              <div className="p-3 border-b border-primary-200 dark:border-primary-800 bg-primary-50 dark:bg-primary-950/50 flex items-center gap-2">
                <Lightbulb size={16} className="text-primary-600 dark:text-primary-400" />
                <h3 className="font-bold text-xs text-primary-800 dark:text-primary-200 uppercase">2. Đề Xuất & Chiến Lược Cân Bằng Tuần Sau</h3>
              </div>
              <div className="p-4 text-xs text-slate-700 dark:text-slate-200 leading-relaxed max-h-[450px] overflow-y-auto">
                <div className="markdown-body dark:text-slate-200">
                  <Markdown>{suggestion}</Markdown>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
