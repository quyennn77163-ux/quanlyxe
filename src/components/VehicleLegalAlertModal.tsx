import React, { useState, useMemo } from 'react';
import { Vehicle } from '../types';
import { 
  X, AlertTriangle, ShieldCheck, Calendar, CheckCircle2, 
  Search, Filter, Clock, Edit2, Check, RefreshCw, Truck,
  FileCheck, ShieldAlert, Sparkles, ExternalLink
} from 'lucide-react';
import toast from 'react-hot-toast';
import { 
  calculateFleetLegalSummary, 
  getUrgencyBadgeStyle, 
  VehicleLegalReport, 
  LegalUrgency,
  formatDaysRemainingText
} from '../utils/vehicleLegalExpiryUtils';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  vehicles: Vehicle[];
  setVehicles?: React.Dispatch<React.SetStateAction<Vehicle[]>>;
  onNavigateToFleet?: () => void;
}

export default function VehicleLegalAlertModal({
  isOpen,
  onClose,
  vehicles = [],
  setVehicles,
  onNavigateToFleet
}: Props) {
  const [filterType, setFilterType] = useState<'attention' | 'registration' | 'insurance' | 'roadFee' | 'all'>('attention');
  const [searchQuery, setSearchQuery] = useState('');

  // Quick Renewing State
  const [quickRenewVehicle, setQuickRenewVehicle] = useState<Vehicle | null>(null);
  const [renewDocType, setRenewDocType] = useState<'registration' | 'insurance' | 'roadFee'>('registration');
  const [renewNewDate, setRenewNewDate] = useState('');
  const [renewNotes, setRenewNotes] = useState('');

  const summary = useMemo(() => calculateFleetLegalSummary(vehicles), [vehicles]);

  const filteredReports = useMemo(() => {
    return summary.reports.filter(r => {
      // Search filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchPlate = r.vehicle.plate.toLowerCase().includes(q);
        const matchDriver = (r.vehicle.driverName || '').toLowerCase().includes(q);
        const matchBrand = (r.vehicle.brand || '').toLowerCase().includes(q);
        if (!matchPlate && !matchDriver && !matchBrand) return false;
      }

      // Tab filter
      if (filterType === 'attention') {
        return r.hasAttentionNeeded;
      }
      if (filterType === 'registration') {
        return r.registration.urgency === 'overdue' || r.registration.urgency === 'critical' || r.registration.urgency === 'warning';
      }
      if (filterType === 'insurance') {
        return r.insurance.urgency === 'overdue' || r.insurance.urgency === 'critical' || r.insurance.urgency === 'warning';
      }
      if (filterType === 'roadFee') {
        return r.roadFee.urgency === 'overdue' || r.roadFee.urgency === 'critical' || r.roadFee.urgency === 'warning';
      }
      return true; // 'all'
    });
  }, [summary, filterType, searchQuery]);

  if (!isOpen) return null;

  const handleOpenQuickRenew = (veh: Vehicle, docType: 'registration' | 'insurance' | 'roadFee') => {
    setQuickRenewVehicle(veh);
    setRenewDocType(docType);

    // Default new date: 1 year from current or today + 1 year
    const currentDate = docType === 'registration' 
      ? veh.registrationExpiryDate 
      : (docType === 'insurance' ? veh.insuranceExpiryDate : veh.roadFeeExpiryDate);

    let nextDate = '';
    if (currentDate) {
      const parts = currentDate.split('-');
      if (parts.length === 3) {
        const d = new Date(Number(parts[0]) + 1, Number(parts[1]) - 1, Number(parts[2]));
        nextDate = d.toISOString().split('T')[0];
      }
    }
    if (!nextDate) {
      const d = new Date();
      d.setFullYear(d.getFullYear() + 1);
      nextDate = d.toISOString().split('T')[0];
    }

    setRenewNewDate(nextDate);
    setRenewNotes(veh.notes || '');
  };

  const handleSaveQuickRenew = () => {
    if (!quickRenewVehicle || !renewNewDate) {
      toast.error('Vui lòng chọn ngày hết hạn mới');
      return;
    }

    if (!setVehicles) {
      toast.error('Chức năng cập nhật chưa sẵn sàng');
      return;
    }

    const docLabels = {
      registration: 'Đăng kiểm',
      insurance: 'Bảo hiểm',
      roadFee: 'Phí đường bộ'
    };

    setVehicles(prev => prev.map(v => {
      if (v.id === quickRenewVehicle.id) {
        const updated = { ...v };
        if (renewDocType === 'registration') {
          updated.registrationExpiryDate = renewNewDate;
        } else if (renewDocType === 'insurance') {
          updated.insuranceExpiryDate = renewNewDate;
        } else if (renewDocType === 'roadFee') {
          updated.roadFeeExpiryDate = renewNewDate;
        }
        if (renewNotes) {
          updated.notes = renewNotes;
        }
        return updated;
      }
      return v;
    }));

    toast.success(`Đã gia hạn thành công ${docLabels[renewDocType]} cho xe ${quickRenewVehicle.plate}!`);
    setQuickRenewVehicle(null);
  };

  const setShortcutDate = (months: number) => {
    const d = new Date();
    d.setMonth(d.getMonth() + months);
    setRenewNewDate(d.toISOString().split('T')[0]);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/70 backdrop-blur-xs">
      <div className="relative w-full max-w-5xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col max-h-[92vh] overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* HEADER */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-gradient-to-r from-amber-500/10 via-rose-500/5 to-transparent">
          <div className="flex items-center gap-3">
            <span className="p-2.5 rounded-xl bg-gradient-to-br from-amber-500 to-rose-600 text-white shadow-xs">
              <ShieldAlert size={22} />
            </span>
            <div>
              <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
                Hạn Pháp Lý Đội Xe (Đăng Kiểm, Bảo Hiểm, Phí Đường Bộ)
                {summary.attentionCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-xs font-black bg-rose-500 text-white animate-pulse">
                    {summary.attentionCount} xe cần xử lý
                  </span>
                )}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Cảnh báo trước 15 - 30 ngày giúp doanh nghiệp kịp thời đặt lịch kiểm định và gia hạn, tránh bị xử phạt khi lưu thông
              </p>
            </div>
          </div>

          <button 
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        {/* TOP KPI COUNTERS */}
        <div className="px-5 py-3.5 bg-slate-50/70 dark:bg-slate-800/40 border-b border-slate-200 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          <div className="bg-white dark:bg-slate-800 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs">
            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Tổng quy mô đội xe</div>
            <div className="text-lg font-black text-slate-900 dark:text-slate-100 mt-0.5 font-mono">{summary.totalVehicles} <span className="text-xs font-normal">xe</span></div>
          </div>

          <div className="bg-rose-50 dark:bg-rose-950/40 p-2.5 rounded-xl border border-rose-200 dark:border-rose-900/60 shadow-xs">
            <div className="text-[11px] font-bold text-rose-700 dark:text-rose-400 flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse"></span>
              Đã Quá Hạn
            </div>
            <div className="text-lg font-black text-rose-700 dark:text-rose-300 mt-0.5 font-mono">{summary.overdueVehiclesCount} <span className="text-xs font-normal">xe</span></div>
          </div>

          <div className="bg-amber-50 dark:bg-amber-950/40 p-2.5 rounded-xl border border-amber-200 dark:border-amber-900/60 shadow-xs">
            <div className="text-[11px] font-bold text-amber-800 dark:text-amber-400 flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-amber-500"></span>
              Khẩn cấp (≤ 15 ngày)
            </div>
            <div className="text-lg font-black text-amber-800 dark:text-amber-300 mt-0.5 font-mono">{summary.criticalVehiclesCount} <span className="text-xs font-normal">xe</span></div>
          </div>

          <div className="bg-yellow-50 dark:bg-yellow-950/40 p-2.5 rounded-xl border border-yellow-200 dark:border-yellow-900/60 shadow-xs">
            <div className="text-[11px] font-bold text-yellow-800 dark:text-yellow-400 flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-yellow-500"></span>
              Cận hạn (16 - 30 ngày)
            </div>
            <div className="text-lg font-black text-yellow-800 dark:text-yellow-300 mt-0.5 font-mono">{summary.warningVehiclesCount} <span className="text-xs font-normal">xe</span></div>
          </div>

          <div className="bg-emerald-50 dark:bg-emerald-950/40 p-2.5 rounded-xl border border-emerald-200 dark:border-emerald-900/60 shadow-xs col-span-2 sm:col-span-1">
            <div className="text-[11px] font-bold text-emerald-800 dark:text-emerald-400 flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              An Toàn (&gt; 30 ngày)
            </div>
            <div className="text-lg font-black text-emerald-800 dark:text-emerald-300 mt-0.5 font-mono">{summary.safeVehiclesCount} <span className="text-xs font-normal">xe</span></div>
          </div>
        </div>

        {/* FILTER TOOLBAR */}
        <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white dark:bg-slate-900">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
            <button
              type="button"
              onClick={() => setFilterType('attention')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                filterType === 'attention'
                  ? 'bg-rose-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
              }`}
            >
              Cần Chú Ý ({summary.attentionCount})
            </button>
            <button
              type="button"
              onClick={() => setFilterType('registration')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                filterType === 'registration'
                  ? 'bg-primary-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
              }`}
            >
              Đăng Kiểm ({summary.registrationDueCount})
            </button>
            <button
              type="button"
              onClick={() => setFilterType('insurance')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                filterType === 'insurance'
                  ? 'bg-primary-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
              }`}
            >
              Bảo Hiểm ({summary.insuranceDueCount})
            </button>
            <button
              type="button"
              onClick={() => setFilterType('roadFee')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                filterType === 'roadFee'
                  ? 'bg-primary-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
              }`}
            >
              Phí Đường Bộ ({summary.roadFeeDueCount})
            </button>
            <button
              type="button"
              onClick={() => setFilterType('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                filterType === 'all'
                  ? 'bg-slate-800 text-white dark:bg-slate-200 dark:text-slate-900 shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
              }`}
            >
              Tất Cả ({summary.totalVehicles})
            </button>
          </div>

          <div className="relative min-w-[200px] sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
            <input
              type="text"
              placeholder="Tìm biển số, tài xế..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>
        </div>

        {/* LIST / TABLE CONTENT */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {filteredReports.length === 0 ? (
            <div className="py-12 text-center">
              <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center mx-auto mb-3">
                <CheckCircle2 size={32} />
              </div>
              <h3 className="font-extrabold text-slate-800 dark:text-slate-200 text-base">
                Mọi xe đều an toàn và đầy đủ hạn pháp lý!
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
                Không có phương tiện nào bị quá hạn hoặc cận hạn kiểm định trong phạm vi lọc hiện tại.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {filteredReports.map((report) => {
                const veh = report.vehicle;
                const overallStyle = getUrgencyBadgeStyle(report.overallUrgency);

                return (
                  <div 
                    key={veh.id}
                    className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4 shadow-xs hover:border-slate-300 dark:hover:border-slate-600 transition-all flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
                  >
                    {/* Left: Vehicle Info */}
                    <div className="flex items-center gap-3 min-w-[220px]">
                      <div className="w-11 h-11 rounded-xl bg-slate-100 dark:bg-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 font-bold shrink-0">
                        <Truck size={22} />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-black text-sm text-slate-900 dark:text-slate-100 font-mono tracking-wide">
                            {veh.plate}
                          </span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded font-extrabold bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                            {veh.brand || 'Xe tải'} • {veh.tonnageTon}T
                          </span>
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          Tài xế phụ trách: <strong className="text-slate-700 dark:text-slate-300">{veh.driverName || 'Chưa gán'}</strong>
                        </div>
                      </div>
                    </div>

                    {/* Middle: 3 Documents Status */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 flex-1 w-full md:w-auto">
                      {/* Đăng Kiểm */}
                      <div className={`p-2.5 rounded-xl border transition-all ${getUrgencyBadgeStyle(report.registration.urgency).bg} ${getUrgencyBadgeStyle(report.registration.urgency).border}`}>
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                            Đăng Kiểm
                          </span>
                          <button
                            type="button"
                            onClick={() => handleOpenQuickRenew(veh, 'registration')}
                            title="Gia hạn ngày mới"
                            className="text-[10px] font-bold text-primary-600 hover:text-primary-700 dark:text-primary-400 flex items-center gap-0.5 cursor-pointer hover:underline"
                          >
                            <Edit2 size={10} /> Gia hạn
                          </button>
                        </div>
                        <div className="text-xs font-mono font-bold text-slate-800 dark:text-slate-100 mt-1">
                          {report.registration.dateStr || 'Chưa nhập'}
                        </div>
                        <div className={`text-[11px] font-extrabold mt-0.5 flex items-center gap-1 ${getUrgencyBadgeStyle(report.registration.urgency).text}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${getUrgencyBadgeStyle(report.registration.urgency).dot}`}></span>
                          {report.registration.badgeText}
                        </div>
                      </div>

                      {/* Bảo Hiểm */}
                      <div className={`p-2.5 rounded-xl border transition-all ${getUrgencyBadgeStyle(report.insurance.urgency).bg} ${getUrgencyBadgeStyle(report.insurance.urgency).border}`}>
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                            Bảo Hiểm
                          </span>
                          <button
                            type="button"
                            onClick={() => handleOpenQuickRenew(veh, 'insurance')}
                            title="Gia hạn ngày mới"
                            className="text-[10px] font-bold text-primary-600 hover:text-primary-700 dark:text-primary-400 flex items-center gap-0.5 cursor-pointer hover:underline"
                          >
                            <Edit2 size={10} /> Gia hạn
                          </button>
                        </div>
                        <div className="text-xs font-mono font-bold text-slate-800 dark:text-slate-100 mt-1">
                          {report.insurance.dateStr || 'Chưa nhập'}
                        </div>
                        <div className={`text-[11px] font-extrabold mt-0.5 flex items-center gap-1 ${getUrgencyBadgeStyle(report.insurance.urgency).text}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${getUrgencyBadgeStyle(report.insurance.urgency).dot}`}></span>
                          {report.insurance.badgeText}
                        </div>
                      </div>

                      {/* Phí Đường Bộ */}
                      <div className={`p-2.5 rounded-xl border transition-all ${getUrgencyBadgeStyle(report.roadFee.urgency).bg} ${getUrgencyBadgeStyle(report.roadFee.urgency).border}`}>
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                            Phí Đường Bộ
                          </span>
                          <button
                            type="button"
                            onClick={() => handleOpenQuickRenew(veh, 'roadFee')}
                            title="Gia hạn ngày mới"
                            className="text-[10px] font-bold text-primary-600 hover:text-primary-700 dark:text-primary-400 flex items-center gap-0.5 cursor-pointer hover:underline"
                          >
                            <Edit2 size={10} /> Gia hạn
                          </button>
                        </div>
                        <div className="text-xs font-mono font-bold text-slate-800 dark:text-slate-100 mt-1">
                          {report.roadFee.dateStr || 'Chưa nhập'}
                        </div>
                        <div className={`text-[11px] font-extrabold mt-0.5 flex items-center gap-1 ${getUrgencyBadgeStyle(report.roadFee.urgency).text}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${getUrgencyBadgeStyle(report.roadFee.urgency).dot}`}></span>
                          {report.roadFee.badgeText}
                        </div>
                      </div>
                    </div>

                    {/* Right: Overall status badge */}
                    <div className="shrink-0 flex items-center gap-2 self-end md:self-center">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-black border flex items-center gap-1.5 ${overallStyle.bg} ${overallStyle.text} ${overallStyle.border}`}>
                        <span className={`w-2 h-2 rounded-full ${overallStyle.dot}`}></span>
                        {overallStyle.label}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* FOOTER */}
        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Hệ thống tự động đồng bộ ngày hết hạn vào cơ sở dữ liệu thời gian thực.
          </div>

          <div className="flex items-center gap-2">
            {onNavigateToFleet && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigateToFleet();
                }}
                className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <span>Đến Quản Trị Đội Xe</span>
                <ExternalLink size={14} />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer"
            >
              Đóng
            </button>
          </div>
        </div>

        {/* QUICK RENEW SUB-MODAL */}
        {quickRenewVehicle && (
          <div className="absolute inset-0 z-60 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 max-w-md w-full p-5 space-y-4 animate-in fade-in zoom-in-95">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <span className="p-2 rounded-lg bg-primary-100 dark:bg-primary-950 text-primary-600">
                    <Calendar size={18} />
                  </span>
                  <div>
                    <h3 className="font-extrabold text-sm text-slate-900 dark:text-slate-100">
                      Gia Hạn Nhanh: {renewDocType === 'registration' ? 'Hạn Đăng Kiểm' : (renewDocType === 'insurance' ? 'Hạn Bảo Hiểm' : 'Phí Đường Bộ')}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Xe: <strong className="text-slate-800 dark:text-slate-200 font-mono">{quickRenewVehicle.plate}</strong> ({quickRenewVehicle.driverName || 'Chưa gán'})
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setQuickRenewVehicle(null)}
                  className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Date Input */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Ngày Hết Hạn Mới (YYYY-MM-DD):
                </label>
                <input
                  type="date"
                  value={renewNewDate}
                  onChange={(e) => setRenewNewDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>

              {/* Quick Preset Buttons */}
              <div className="space-y-1">
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Chọn nhanh chu kỳ:</span>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setShortcutDate(6)}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    +6 Tháng
                  </button>
                  <button
                    type="button"
                    onClick={() => setShortcutDate(12)}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    +1 Năm (12T)
                  </button>
                  <button
                    type="button"
                    onClick={() => setShortcutDate(24)}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    +2 Năm (24T)
                  </button>
                </div>
              </div>

              {/* Optional Note */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Ghi chú hồ sơ / đơn vị thực hiện:
                </label>
                <input
                  type="text"
                  placeholder="VD: Kiểm định tại Trung tâm 50-05V, đã nộp phí đủ..."
                  value={renewNotes}
                  onChange={(e) => setRenewNotes(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>

              {/* Actions */}
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setQuickRenewVehicle(null)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:text-slate-800 dark:text-slate-400 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  onClick={handleSaveQuickRenew}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition-all shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  <Check size={14} />
                  <span>Xác Nhận Lưu Gia Hạn</span>
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
