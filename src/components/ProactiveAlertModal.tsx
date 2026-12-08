import React, { useState } from 'react';
import { Vehicle, MaintenanceRecord } from '../types';
import { 
  Bell, AlertTriangle, ShieldAlert, Wrench, Calendar, 
  Phone, Building2, Check, X, ExternalLink, ChevronRight,
  Clock, ArrowRight, ShieldCheck, CheckCircle2, Search
} from 'lucide-react';
import { formatDateVi } from '../utils/exportExcel';
import { VehicleMaintenanceForecast } from '../utils/maintenanceForecast';
import { getTruckTonnageGroup, getVehicleDisplayGroup } from '../utils/truckTonnageUtils';
import toast from 'react-hot-toast';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  vehicles: Vehicle[];
  forecasts: VehicleMaintenanceForecast[];
  onSelectVehicleForSearch: (plate: string) => void;
  onOpenMaintenanceModal: (forecast: VehicleMaintenanceForecast) => void;
}

export default function ProactiveAlertModal({
  isOpen,
  onClose,
  vehicles,
  forecasts,
  onSelectVehicleForSearch,
  onOpenMaintenanceModal
}: Props) {
  const [activeTab, setActiveTab] = useState<'all' | 'registration' | 'maintenance'>('all');

  if (!isOpen) return null;

  const todayTime = new Date().setHours(0, 0, 0, 0);

  // Analyze registration urgencies
  const registrationAlerts = forecasts.map(f => {
    const v = f.vehicle;
    const regDays = v.registrationExpiryDate 
      ? Math.ceil((new Date(v.registrationExpiryDate).getTime() - todayTime) / 86400000) 
      : null;
    
    let severity: 'overdue' | 'critical' | 'warning' | 'normal' = 'normal';
    if (regDays !== null) {
      if (regDays <= 0) severity = 'overdue';
      else if (regDays <= 15) severity = 'critical'; // Đỏ (<= 15 ngày)
      else if (regDays <= 30) severity = 'warning';  // Cam (16-30 ngày)
    }

    return {
      forecast: f,
      vehicle: v,
      regDays,
      severity
    };
  }).filter(item => item.severity !== 'normal')
    .sort((a, b) => (a.regDays ?? 999) - (b.regDays ?? 999));

  // Analyze maintenance urgencies
  const maintenanceAlerts = forecasts.filter(f => f.urgency === 'overdue' || f.urgency === 'critical')
    .sort((a, b) => a.remainingKm - b.remainingKm);

  const totalUrgentCount = registrationAlerts.filter(a => a.severity === 'critical' || a.severity === 'overdue').length + 
                           maintenanceAlerts.filter(f => f.urgency === 'overdue').length;

  const handleCallDriver = (plate: string, driverName?: string) => {
    toast.success(`Đang mở kết nối cuộc gọi tới lái xe ${driverName || plate}...`);
  };

  const handleCallGarage = () => {
    toast.success('Đang gọi Gara Thành Đạt (Sóng Thần) - Hotline: 0908.123.456...');
  };

  const handleCallRegistry = () => {
    toast.success('Đang liên hệ Trạm Đăng Kiểm 50-03S (Sóng Thần) - Hotline: 0274.379.0566 để đặt lịch xét xe...');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/70 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
        
        {/* Modal Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-rose-600 via-rose-700 to-amber-600 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-white/20 rounded-xl backdrop-blur-xs">
              <Bell className="animate-bounce" size={22} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-black tracking-tight">
                  Trung Tâm Cảnh Báo Điều Hành Đội Xe
                </h3>
                <span className="px-2 py-0.5 rounded-full text-xs font-black bg-white text-rose-700 shadow-xs">
                  {totalUrgentCount} xe khẩn cấp
                </span>
              </div>
              <p className="text-xs text-rose-100 mt-0.5">
                Cảnh báo sớm từ Giám đốc Vận hành: Phòng ngừa đứt gãy chuyến và tránh phạt quá hạn đăng kiểm
              </p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 text-white/80 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        {/* Operational Risk Advisory Box */}
        <div className="px-5 py-2.5 bg-rose-50 dark:bg-rose-950/40 border-b border-rose-200 dark:border-rose-900 flex items-start gap-2.5 text-xs text-rose-900 dark:text-rose-200 shrink-0">
          <AlertTriangle className="text-rose-600 shrink-0 mt-0.5" size={16} />
          <div className="flex-1">
            <span className="font-bold">Khuyến cáo COO: </span>
            Có <strong>{registrationAlerts.filter(a => a.severity === 'critical' || a.severity === 'overdue').length} xe</strong> cận hạn xét xe &le; 15 ngày. Xe quá hạn đăng kiểm sẽ bị phạt tiền 4-6 triệu đồng và tước phù hiệu vận tải, gây đình trệ giao hàng cam kết cho khách hàng B2B.
          </div>
          <button
            onClick={handleCallRegistry}
            className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-md text-[11px] font-bold shrink-0 transition-colors cursor-pointer flex items-center gap-1 shadow-xs"
          >
            <Phone size={11} />
            <span>Đặt Lịch Đăng Kiểm</span>
          </button>
        </div>

        {/* Tabs Bar */}
        <div className="px-5 py-2.5 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setActiveTab('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'all'
                  ? 'bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 shadow-xs border border-slate-200 dark:border-slate-700'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              Tất Cả Cảnh Báo ({registrationAlerts.length + maintenanceAlerts.length})
            </button>
            <button
              onClick={() => setActiveTab('registration')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'registration'
                  ? 'bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 shadow-xs border border-slate-200 dark:border-slate-700'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              <Calendar size={13} className="text-rose-500" />
              <span>Hạn Đăng Kiểm ({registrationAlerts.length})</span>
            </button>
            <button
              onClick={() => setActiveTab('maintenance')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'maintenance'
                  ? 'bg-white dark:bg-slate-900 text-amber-600 dark:text-amber-400 shadow-xs border border-slate-200 dark:border-slate-700'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              <Wrench size={13} className="text-amber-500" />
              <span>Bảo Dưỡng Hãng ({maintenanceAlerts.length})</span>
            </button>
          </div>

          <button
            onClick={handleCallGarage}
            className="text-xs font-bold text-slate-700 dark:text-slate-300 hover:text-primary-600 flex items-center gap-1 cursor-pointer"
          >
            <Building2 size={13} className="text-primary-600" />
            <span className="hidden sm:inline">Hotline Gara Thành Đạt</span>
          </button>
        </div>

        {/* Scrollable Alerts Content */}
        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          {/* SECTION 1: REGISTRATION EXPIRIES */}
          {(activeTab === 'all' || activeTab === 'registration') && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <span className="flex items-center gap-1.5 text-rose-600 dark:text-rose-400">
                  <ShieldAlert size={14} />
                  <span>Danh Sách Cần Xét Xe Đăng Kiểm (Sắp Xếp Càng Gần Càng Lên Đầu)</span>
                </span>
                <span className="text-[11px] font-bold text-slate-400 lowercase">
                  {registrationAlerts.length} xe đến kỳ
                </span>
              </div>

              {registrationAlerts.length === 0 ? (
                <div className="p-4 bg-emerald-50 dark:bg-emerald-950/30 rounded-xl border border-emerald-200 text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
                  <CheckCircle2 size={16} />
                  <span>Toàn bộ xe đều còn hạn đăng kiểm trên 30 ngày an toàn.</span>
                </div>
              ) : (
                <div className="space-y-2">
                  {registrationAlerts.map(({ vehicle, regDays, severity, forecast }) => {
                    const group = getVehicleDisplayGroup(vehicle);
                    const isOverdue = severity === 'overdue';
                    const isCritical = severity === 'critical';

                    return (
                      <div 
                        key={`reg-${vehicle.id}`}
                        className={`p-3 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                          isOverdue 
                            ? 'bg-rose-100/60 dark:bg-rose-950/50 border-rose-400 dark:border-rose-800' 
                            : (isCritical 
                                ? 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-300 dark:border-rose-800' 
                                : 'bg-amber-50/60 dark:bg-amber-950/20 border-amber-300 dark:border-amber-800')
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <div className={`p-2 rounded-lg font-mono font-black text-xs shrink-0 ${
                            isOverdue || isCritical 
                              ? 'bg-rose-600 text-white' 
                              : 'bg-amber-500 text-white'
                          }`}>
                            {regDays !== null && regDays <= 0 ? 'QUÁ HẠN' : `${regDays} NGÀY`}
                          </div>
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-mono font-black text-slate-900 dark:text-slate-100 text-sm">
                                {vehicle.plate}
                              </span>
                              <span className={`text-[10px] px-2 py-0.5 rounded-md font-bold border ${group.badgeClass}`}>
                                {group.badgeLabel}
                              </span>
                              <span className="text-xs text-slate-500 dark:text-slate-400">
                                {vehicle.brand} • {vehicle.model}
                              </span>
                            </div>
                            <div className="text-xs text-slate-600 dark:text-slate-300 mt-1 flex items-center gap-3 flex-wrap">
                              <span>Tài xế: <strong>{vehicle.driverName || 'Chưa gán'}</strong></span>
                              <span>•</span>
                              <span>Hạn đăng kiểm: <strong className={isOverdue || isCritical ? 'text-rose-600 font-mono' : 'text-amber-700 font-mono'}>{formatDateVi(vehicle.registrationExpiryDate)}</strong></span>
                            </div>
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-1.5 self-end sm:self-center shrink-0">
                          <button
                            onClick={() => {
                              onSelectVehicleForSearch(vehicle.plate);
                              onClose();
                            }}
                            className="px-2.5 py-1.5 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1"
                            title="Lọc xem xe này trên bảng"
                          >
                            <Search size={12} />
                            <span>Xem trên bảng</span>
                          </button>
                          <button
                            onClick={() => handleCallDriver(vehicle.plate, vehicle.driverName)}
                            className="px-2.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1 shadow-2xs"
                            title="Gọi điện cho tài xế"
                          >
                            <Phone size={12} />
                            <span>Gọi lái xe</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* SECTION 2: MAINTENANCE ALERTS */}
          {(activeTab === 'all' || activeTab === 'maintenance') && (
            <div className="space-y-2.5 pt-2">
              <div className="flex items-center justify-between text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <span className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
                  <Wrench size={14} />
                  <span>Danh Sách Cần Bảo Dưỡng / Thay Nhớt Máy</span>
                </span>
                <span className="text-[11px] font-bold text-slate-400 lowercase">
                  {maintenanceAlerts.length} xe cần chăm sóc
                </span>
              </div>

              {maintenanceAlerts.length === 0 ? (
                <div className="p-4 bg-emerald-50 dark:bg-emerald-950/30 rounded-xl border border-emerald-200 text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
                  <CheckCircle2 size={16} />
                  <span>Tất cả các xe đều đang trong chu kỳ bảo dưỡng ổn định.</span>
                </div>
              ) : (
                <div className="space-y-2">
                  {maintenanceAlerts.map(f => {
                    const v = f.vehicle;
                    const pkg = f.targetPackage;
                    const group = getVehicleDisplayGroup(v);
                    const isOverdue = f.urgency === 'overdue';

                    return (
                      <div 
                        key={`maint-${v.id}`}
                        className={`p-3 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                          isOverdue 
                            ? 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-300 dark:border-rose-800' 
                            : 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <div className={`p-2 rounded-lg font-mono font-black text-xs shrink-0 ${
                            isOverdue ? 'bg-rose-600 text-white' : 'bg-amber-600 text-white'
                          }`}>
                            {isOverdue ? 'QUÁ HẠN' : `${f.remainingKm} KM`}
                          </div>
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-mono font-black text-slate-900 dark:text-slate-100 text-sm">
                                {v.plate}
                              </span>
                              <span className={`text-[10px] px-2 py-0.5 rounded-md font-bold border ${group.badgeClass}`}>
                                {group.badgeLabel}
                              </span>
                              <span className="text-xs font-bold text-primary-600 dark:text-primary-400">
                                {pkg.levelName.split(' - ')[0]}: {pkg.summaryTitle}
                              </span>
                            </div>
                            <div className="text-xs text-slate-600 dark:text-slate-300 mt-1 flex items-center gap-3 flex-wrap">
                              <span>Odo: <strong>{f.currentOdometerKm.toLocaleString()} km</strong> / Mốc: <strong>{f.nextMilestoneKm.toLocaleString()} km</strong></span>
                              <span>•</span>
                              <span>Dự toán: <strong className="text-emerald-600 font-mono">~{pkg.totalEstimatedCostVnd.toLocaleString('vi-VN')} đ</strong></span>
                            </div>
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-1.5 self-end sm:self-center shrink-0">
                          <button
                            onClick={() => {
                              onOpenMaintenanceModal(f);
                              onClose();
                            }}
                            className="px-3 py-1.5 bg-primary-600 hover:bg-primary-700 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1 shadow-2xs"
                          >
                            <Wrench size={12} />
                            <span>Ghi nhận bảo dưỡng</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-5 py-3 bg-slate-50 dark:bg-slate-800/80 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
          <div className="text-xs text-slate-500">
            Hệ thống tự động tính toán từ lịch sử chuyến và Odometer thời gian thực
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-200 rounded-lg text-xs font-bold transition-colors cursor-pointer"
          >
            Đóng
          </button>
        </div>

      </div>
    </div>
  );
}
