import React, { useMemo, useState } from 'react';
import { Trip, Customer, Settings, Vehicle, MaintenanceRecord, Driver, Helper, DailyVehicleInspection } from '../types';
import { 
  Truck, Package, Route, AlertTriangle, TrendingUp, CalendarDays, 
  BarChart2, Fuel, DollarSign, Wrench, ChevronRight, Mail, Send, 
  Activity, CheckCircle2, Sparkles, Layers, Table, LayoutGrid, Award, CheckCircle, ArrowUpRight,
  MapPin, Navigation, FileSpreadsheet, Printer, ShieldAlert, FileCheck, ClipboardCheck,
  ChevronDown, ChevronUp
} from 'lucide-react';
import { 
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, 
  Tooltip, Legend, ResponsiveContainer 
} from 'recharts';
import { calculateDriverKms } from '../utils/distance';
import { getWeekRange, getLocalDateString, parseLocalDate } from '../utils/date';
import { calculateFleetMaintenanceForecast } from '../utils/maintenanceForecast';
import { calculateFleetLegalSummary } from '../utils/vehicleLegalExpiryUtils';
import EmailAlertCenterModal from '../components/EmailAlertCenterModal';
import ExportReportModal from '../components/ExportReportModal';
import VehicleLegalAlertModal from '../components/VehicleLegalAlertModal';
import DailyVehicleChecklistModal from '../components/DailyVehicleChecklistModal';

interface Props {
  trips: Trip[];
  customers: Customer[];
  vehicles?: Vehicle[];
  setVehicles?: React.Dispatch<React.SetStateAction<Vehicle[]>>;
  maintenanceRecords?: MaintenanceRecord[];
  drivers?: Driver[];
  helpers?: Helper[];
  onNavigateToMaintenance?: () => void;
  onNavigateToTab?: (tab: string) => void;
  globalFilterMode?: 'day'|'week'|'month'|'year'|'range'|'all';
  setGlobalFilterMode?: (mode: 'day'|'week'|'month'|'year'|'range'|'all') => void;
  globalFilterDateStr?: string;
  setGlobalFilterDateStr?: (val: string) => void;
  globalFilterStartDate?: string;
  setGlobalFilterStartDate?: (val: string) => void;
  globalFilterEndDate?: string;
  setGlobalFilterEndDate?: (val: string) => void;
  globalCargoFilter?: 'all'|'bao25'|'bao20'|'tui';
  setGlobalCargoFilter?: (val: 'all'|'bao25'|'bao20'|'tui') => void;
  settings?: Settings;
  setSettings?: React.Dispatch<React.SetStateAction<Settings>>;
  inspections?: DailyVehicleInspection[];
  setInspections?: React.Dispatch<React.SetStateAction<DailyVehicleInspection[]>>;
}

export default function Dashboard({ 
  trips, 
  customers,
  vehicles = [],
  setVehicles,
  maintenanceRecords = [],
  drivers = [],
  helpers = [],
  inspections = [],
  setInspections = () => {},
  onNavigateToMaintenance,
  onNavigateToTab,
  settings, 
  setSettings,
  globalFilterMode = 'day', 
  setGlobalFilterMode = () => {}, 
  globalFilterDateStr = getLocalDateString(), 
  setGlobalFilterDateStr = () => {},
  globalFilterStartDate = getLocalDateString(),
  setGlobalFilterStartDate = () => {},
  globalFilterEndDate = getLocalDateString(),
  setGlobalFilterEndDate = () => {}
}: Props) {
  
  const [isEmailModalOpen, setIsEmailModalOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isLegalModalOpen, setIsLegalModalOpen] = useState(false);
  const [isInspectionModalOpen, setIsInspectionModalOpen] = useState(false);
  const [inspectionTargetPlate, setInspectionTargetPlate] = useState<string | undefined>(undefined);
  const [kpiViewMode, setKpiViewMode] = useState<'table' | 'cards'>(() => {
    return (localStorage.getItem('dashboard_kpi_view_mode') as 'table' | 'cards') || 'table';
  });
  const [isWorkflowExpanded, setIsWorkflowExpanded] = useState<boolean>(() => {
    const saved = localStorage.getItem('dashboard_workflow_expanded');
    if (saved !== null) return saved === 'true';
    return trips.length === 0 && customers.length === 0;
  });
  const toggleWorkflowExpanded = () => {
    setIsWorkflowExpanded(prev => {
      const next = !prev;
      localStorage.setItem('dashboard_workflow_expanded', String(next));
      return next;
    });
  };
  const today = getLocalDateString();

  const handleSetKpiViewMode = (mode: 'table' | 'cards') => {
    setKpiViewMode(mode);
    localStorage.setItem('dashboard_kpi_view_mode', mode);
  };

  const handleQuickFilter = (mode: 'day' | 'week' | 'range') => {
    setGlobalFilterMode(mode);
    setGlobalFilterDateStr(today);
  };

  // 1. Filter trips based on global filter
  const filteredTrips = useMemo(() => {
    return trips.filter(t => {
      if (globalFilterMode === 'day' && t.date !== globalFilterDateStr) return false;
      if (globalFilterMode === 'week') {
        const { start, end } = getWeekRange(globalFilterDateStr);
        if (t.date < start || t.date > end) return false;
      }
      if (globalFilterMode === 'range') {
        if (t.date < globalFilterStartDate || t.date > globalFilterEndDate) return false;
      }
      return true;
    });
  }, [trips, globalFilterMode, globalFilterDateStr, globalFilterStartDate, globalFilterEndDate]);

  // 2. Expand transfer trips (Tăng bo)
  const augmentedTrips = useMemo(() => {
    return filteredTrips.flatMap(t => {
      const arr = [t];
      if (t.isTransfer && t.transferDriver) {
        arr.push({ ...t, id: t.id + '_tb', driver: t.transferDriver, isTransferHelper: true });
      }
      return arr;
    });
  }, [filteredTrips]);

  // 3. Calculate Driver KPIs
  const driverKpis = useMemo(() => {
    const kms = calculateDriverKms(augmentedTrips, customers);
    const stats: Record<string, { trips: number, bags: number, km: number }> = {};
    
    augmentedTrips.forEach(t => {
      const d = t.driver;
      if (!d || d === "Chưa xếp xe" || d === "Khách") return;
      if (!stats[d]) stats[d] = { trips: 0, bags: 0, km: kms[d] || 0 };
      stats[d].trips += 1;
      stats[d].bags += Number(t.bags) || 0;
    });
    
    return Object.entries(stats).map(([driver, data]) => ({
      driver,
      trips: data.trips,
      bags: data.bags,
      km: Math.round(data.km),
      efficiency: data.trips > 0 ? Math.round(data.bags / data.trips) : 0,
      isWarning: data.km > (settings?.kmWarningThreshold || 300)
    })).sort((a, b) => b.km - a.km); // Sort by highest KM
  }, [augmentedTrips, customers, settings?.kmWarningThreshold]);

  // Aggregate Stats
  const totalTrips = driverKpis.reduce((acc, curr) => acc + curr.trips, 0);
  const totalKm = driverKpis.reduce((acc, curr) => acc + curr.km, 0);
  const totalBags = driverKpis.reduce((acc, curr) => acc + curr.bags, 0);
  const warningsCount = driverKpis.filter(d => d.isWarning).length;

  // Fuel & Cost Estimates
  const dieselPrice = settings?.dieselPriceVnd || 21500;
  const fuelRateL100 = settings?.defaultFuelRateL100Km || 14.5;
  const totalFuelLiters = useMemo(() => Math.round((totalKm / 100) * fuelRateL100), [totalKm, fuelRateL100]);
  const totalFuelCostVnd = useMemo(() => totalFuelLiters * dieselPrice, [totalFuelLiters, dieselPrice]);
  const costPerBagVnd = totalBags > 0 ? Math.round(totalFuelCostVnd / totalBags) : 0;
  const costPerKmVnd = totalKm > 0 ? Math.round(totalFuelCostVnd / totalKm) : 0;

  const FLEET_DRIVERS = ["Thắng", "Hưng", "Tình", "Thuận", "Sương"];
  
  // Calculate Weekly Availability Chart Data
  const weeklyAvailabilityData = useMemo(() => {
    const refDateStr = (globalFilterMode === 'day' || globalFilterMode === 'week')
      ? globalFilterDateStr
      : getLocalDateString();
    const { start, end } = getWeekRange(refDateStr);
    const startDate = parseLocalDate(start);
    const endDate = parseLocalDate(end);
    
    const data = [];
    const daysOfWeek = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
    
    for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
      const dateStr = getLocalDateString(d);
      const dayName = daysOfWeek[d.getDay()];
      
      const tripsOnDay = trips.filter(t => t.date === dateStr);
      const activeDrivers = new Set();
      
      tripsOnDay.forEach(t => {
        if (FLEET_DRIVERS.includes(t.driver)) {
          activeDrivers.add(t.driver);
        }
      });
      
      const busy = activeDrivers.size;
      const available = FLEET_DRIVERS.length - busy;
      
      data.push({
        name: dayName,
        date: dateStr,
        displayLabel: `${dayName} (${d.getDate()}/${d.getMonth() + 1})`,
        'Xe bận': busy,
        'Xe rảnh': available
      });
    }
    return data;
  }, [trips, globalFilterMode, globalFilterDateStr]);

  // Calculate Weekly Bags Volume Trend Line Chart Data
  const weeklyBagsTrendData = useMemo(() => {
    const refDateStr = (globalFilterMode === 'day' || globalFilterMode === 'week')
      ? globalFilterDateStr
      : getLocalDateString();
    const { start, end } = getWeekRange(refDateStr);
    const startDate = parseLocalDate(start);
    const endDate = parseLocalDate(end);

    const data: {
      name: string;
      date: string;
      displayLabel: string;
      'Tổng số bao': number;
      'Số chuyến xe': number;
      'Bao 25kg': number;
      'Bao 20kg': number;
      'Túi': number;
      'Sản lượng (Tấn)': number;
    }[] = [];

    const daysOfWeek = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

    for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
      const dateStr = getLocalDateString(d);
      const dayName = daysOfWeek[d.getDay()];
      const displayLabel = `${dayName} (${d.getDate()}/${d.getMonth() + 1})`;

      const tripsOnDay = trips.filter(t => t.date === dateStr);
      let totalBags = 0;
      let bao25 = 0;
      let bao20 = 0;
      let tui = 0;

      tripsOnDay.forEach(t => {
        const count = Number(t.bags) || 0;
        totalBags += count;
        if (t.unitType === 'bao20') bao20 += count;
        else if (t.unitType === 'tui') tui += count;
        else bao25 += count;
      });

      const tons = Number(((totalBags * 25) / 1000).toFixed(1));

      data.push({
        name: dayName,
        date: dateStr,
        displayLabel,
        'Tổng số bao': totalBags,
        'Số chuyến xe': tripsOnDay.length,
        'Bao 25kg': bao25,
        'Bao 20kg': bao20,
        'Túi': tui,
        'Sản lượng (Tấn)': tons
      });
    }

    return data;
  }, [trips, globalFilterMode, globalFilterDateStr]);

  // Aggregate weekly bags summary metrics
  const weeklyBagsSummary = useMemo(() => {
    const totalBags = weeklyBagsTrendData.reduce((acc, curr) => acc + curr['Tổng số bao'], 0);
    const totalTripsCount = weeklyBagsTrendData.reduce((acc, curr) => acc + curr['Số chuyến xe'], 0);
    const avgBags = Math.round(totalBags / 7);
    const totalTons = Number(((totalBags * 25) / 1000).toFixed(1));

    let peakDay = weeklyBagsTrendData[0] || { name: 'T2', 'Tổng số bao': 0, displayLabel: 'T2' };
    weeklyBagsTrendData.forEach(d => {
      if (d['Tổng số bao'] > peakDay['Tổng số bao']) {
        peakDay = d;
      }
    });

    return {
      totalBags,
      totalTripsCount,
      avgBags,
      totalTons,
      peakDay
    };
  }, [weeklyBagsTrendData]);

  // Maintenance Forecast Alert Calculation
  const fleetForecast = useMemo(() => {
    if (!vehicles || vehicles.length === 0) return null;
    return calculateFleetMaintenanceForecast(vehicles, trips, customers, maintenanceRecords);
  }, [vehicles, trips, customers, maintenanceRecords]);

  const urgentVehiclesCount = (fleetForecast?.overdueCount || 0) + (fleetForecast?.criticalCount || 0);
  const mostUrgentForecast = fleetForecast?.forecasts.find(f => f.urgency === 'overdue' || f.urgency === 'critical');

  const urgentForecasts = useMemo(() => {
    return fleetForecast?.forecasts.filter(f => f.urgency === 'overdue' || f.urgency === 'critical') || [];
  }, [fleetForecast]);

  const kmExceededDrivers = useMemo(() => {
    return driverKpis.filter(d => d.isWarning).map(d => ({
      driver: d.driver,
      km: d.km,
      trips: d.trips,
      threshold: settings?.kmWarningThreshold || 300,
      bags: d.bags
    }));
  }, [driverKpis, settings?.kmWarningThreshold]);

  // Vehicle Legal Documents (Inspection, Insurance, Road Fee) Summary
  const legalSummary = useMemo(() => {
    return calculateFleetLegalSummary(vehicles);
  }, [vehicles]);

  // Active daily inspection defect alerts (past 3 days)
  const activeDefectInspections = useMemo(() => {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - 3);
    const recentCutoff = getLocalDateString(cutoffDate);
    return inspections.filter(i => i.date >= recentCutoff && i.overallStatus === 'defect');
  }, [inspections]);

  const hasAnyAlert = urgentForecasts.length > 0 || kmExceededDrivers.length > 0 || legalSummary.attentionCount > 0 || activeDefectInspections.length > 0;

  return (
    <div className="space-y-6">
      {/* Maintenance & KM Forecast Alert Strip with Email Notification Trigger */}
      {hasAnyAlert && (
        <div className="p-4 bg-gradient-to-r from-amber-500/15 via-rose-500/15 to-indigo-500/15 dark:from-amber-950/40 dark:via-rose-950/40 dark:to-indigo-950/40 border border-amber-300 dark:border-amber-700/80 rounded-2xl shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4 animate-fade-in">
          <div className="flex items-start gap-3 min-w-0">
            <div className="p-2.5 bg-gradient-to-br from-amber-500 to-rose-600 text-white rounded-xl shadow-xs shrink-0 mt-0.5">
              <AlertTriangle size={20} />
            </div>
            <div className="min-w-0">
              <div className="font-black text-sm text-slate-900 dark:text-slate-100 flex flex-wrap items-center gap-2">
                <span>CẢNH BÁO QUẢN LÝ VẬN HÀNH:</span>
                {activeDefectInspections.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setInspectionTargetPlate(activeDefectInspections[0].vehiclePlate);
                      setIsInspectionModalOpen(true);
                    }}
                    className="px-2.5 py-0.5 bg-rose-600 hover:bg-rose-700 text-white rounded-full text-xs font-bold cursor-pointer flex items-center gap-1 shadow-xs"
                    title="Bấm để xem chi tiết hạng mục báo hỏng của xe"
                  >
                    <AlertTriangle size={12} />
                    <span>{activeDefectInspections.length} xe báo hỏng đầu ngày ({activeDefectInspections.map(i => i.vehiclePlate).join(', ')})</span>
                  </button>
                )}
                {fleetForecast && fleetForecast.overdueCount > 0 && (
                  <span className="px-2.5 py-0.5 bg-rose-600 text-white rounded-full text-xs font-bold">
                    {fleetForecast.overdueCount} xe quá hạn bảo trì
                  </span>
                )}
                {fleetForecast && fleetForecast.criticalCount > 0 && (
                  <span className="px-2.5 py-0.5 bg-amber-600 text-white rounded-full text-xs font-bold">
                    {fleetForecast.criticalCount} xe cận hạn (≤5 ngày)
                  </span>
                )}
                {legalSummary.attentionCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setIsLegalModalOpen(true)}
                    className="px-2.5 py-0.5 bg-rose-600 hover:bg-rose-700 text-white rounded-full text-xs font-bold cursor-pointer flex items-center gap-1 shadow-xs"
                    title="Bấm để xem danh sách xe cần gia hạn đăng kiểm / bảo hiểm"
                  >
                    <ShieldAlert size={12} />
                    <span>{legalSummary.attentionCount} xe sắp/đã hết hạn pháp lý (đăng kiểm, bảo hiểm)</span>
                  </button>
                )}
                {kmExceededDrivers.length > 0 && (
                  <span className="px-2.5 py-0.5 bg-orange-600 text-white rounded-full text-xs font-bold">
                    {kmExceededDrivers.length} tài xế vượt định mức KM
                  </span>
                )}
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                {activeDefectInspections.length > 0 ? (
                  <span>
                    <b>Kiểm tra đầu ngày:</b> Xe <b>{activeDefectInspections.map(i => `${i.vehiclePlate} (${i.defectsSummary || 'Có báo hỏng'})`).join('; ')}</b>. Vui lòng khắc phục ngay trước khi xuất bến!
                  </span>
                ) : legalSummary.attentionCount > 0 ? (
                  <span>
                    Có <b>{legalSummary.overdueVehiclesCount} xe quá hạn</b> và <b>{legalSummary.criticalVehiclesCount + legalSummary.warningVehiclesCount} xe cận hạn</b> kiểm định hoặc bảo hiểm. Vui lòng kiểm tra để tránh bị phạt khi lưu thông!
                  </span>
                ) : mostUrgentForecast ? (
                  <span>
                    Xe <b>{mostUrgentForecast.vehicle.plate}</b> ({mostUrgentForecast.vehicle.driverName}) {mostUrgentForecast.remainingKm <= 0 ? `đã quá hạn ${Math.abs(mostUrgentForecast.remainingKm).toLocaleString()} km` : `còn ${mostUrgentForecast.remainingKm.toLocaleString()} km nữa`} sẽ chạm mốc {mostUrgentForecast.nextMilestoneKm.toLocaleString()} km ({mostUrgentForecast.targetPackage.levelName.split(' - ')[0]}).
                  </span>
                ) : (
                  <span>Tài xế {kmExceededDrivers.map(d => `${d.driver} (${d.km}km)`).join(', ')} đã chạy vượt định mức cho phép.</span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 w-full md:w-auto justify-end">
            {legalSummary.attentionCount > 0 && (
              <button
                type="button"
                onClick={() => setIsLegalModalOpen(true)}
                className="flex items-center gap-1.5 px-3 py-2 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold rounded-xl shadow-xs transition-colors shrink-0 cursor-pointer"
              >
                <ShieldAlert size={14} />
                <span>Xem Xe Đến Hạn</span>
              </button>
            )}
            <button
              onClick={() => setIsEmailModalOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors shrink-0"
              title="Gửi thông báo email tự động cho quản lý qua Firebase Cloud Functions"
            >
              <Mail size={15} />
              <span>Gửi Email Cảnh Báo (Cloud Functions)</span>
            </button>
            {onNavigateToMaintenance && urgentVehiclesCount > 0 && (
              <button
                onClick={onNavigateToMaintenance}
                className="flex items-center gap-1 px-3 py-2 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 text-xs font-bold rounded-xl shadow-2xs transition-colors shrink-0"
              >
                <span>Xem kế hoạch</span>
                <ChevronRight size={14} />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Quick Filters Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-slate-900 p-4 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
              <BarChart2 className="text-primary-600" /> Dashboard KPI Tài Xế & Năng Lực Đội Xe
            </h2>
            <button
              onClick={() => setIsEmailModalOpen(true)}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800 transition-colors"
              title="Mở bảng điều khiển gửi thông báo email quản lý qua Firebase Cloud Functions"
            >
              <Mail size={13} />
              <span>Email Cảnh Báo</span>
              {hasAnyAlert && (
                <span className="w-2 h-2 rounded-full bg-rose-500"></span>
              )}
            </button>
            <button
              onClick={() => setIsLegalModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-bold rounded-lg bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800 transition-colors shadow-2xs cursor-pointer"
              title="Theo dõi và cảnh báo hạn Đăng kiểm, Bảo hiểm, Phí đường bộ của đội xe"
            >
              <ShieldAlert size={13} className="text-amber-600 dark:text-amber-400" />
              <span>Hạn Pháp Lý Xe</span>
              {legalSummary.attentionCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-[9px] font-black bg-rose-600 text-white tabular-nums">
                  {legalSummary.attentionCount}
                </span>
              )}
            </button>
            <button
              onClick={() => setIsExportModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-bold rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800 transition-colors shadow-2xs cursor-pointer"
              title="Xuất báo cáo Excel hoặc PDF chuẩn A4 cho tài xế, chuyến xe và bảo trì"
            >
              <FileSpreadsheet size={13} className="text-emerald-600 dark:text-emerald-400" />
              <span>Xuất Báo Cáo</span>
            </button>
            <button
              onClick={() => {
                setInspectionTargetPlate(vehicles[0]?.plate);
                setIsInspectionModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-bold rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800 transition-colors shadow-2xs cursor-pointer"
              title="Tài xế kiểm tra kỹ thuật hằng ngày: Máy lạnh cabin, phanh lốp, nước làm mát ắc quy, lọc gió bô e & an toàn"
            >
              <ClipboardCheck size={13} className="text-indigo-600 dark:text-indigo-400" />
              <span>Kiểm Tra Đầu Ngày</span>
              {activeDefectInspections.length > 0 ? (
                <span className="px-1.5 py-0.2 rounded-full text-[9px] font-black bg-rose-600 text-white tabular-nums">
                  {activeDefectInspections.length} Hỏng
                </span>
              ) : (
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
              )}
            </button>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Cập nhật theo thời gian thực từ CSDL Firebase Firestore</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {globalFilterMode === 'range' && (
            <div className="flex items-center gap-2 mr-2">
              <input 
                type="date" 
                value={globalFilterStartDate} 
                onChange={(e) => setGlobalFilterStartDate(e.target.value)}
                className="px-2 py-1.5 text-sm border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 rounded outline-none focus:border-primary-500"
              />
              <span className="text-slate-500 dark:text-slate-400">-</span>
              <input 
                type="date" 
                value={globalFilterEndDate} 
                onChange={(e) => setGlobalFilterEndDate(e.target.value)}
                className="px-2 py-1.5 text-sm border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 rounded outline-none focus:border-primary-500"
              />
            </div>
          )}
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg border border-slate-200/70 dark:border-slate-700">
            <button 
              onClick={() => handleQuickFilter('day')}
              className={`px-3 py-2 text-sm font-semibold rounded-md transition-all flex items-center gap-1.5 cursor-pointer ${globalFilterMode === 'day' ? 'bg-white dark:bg-slate-700 text-primary-600 dark:text-primary-300 shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'}`}
            >
              <CalendarDays size={16} /> Hôm nay
            </button>
            <button 
              onClick={() => handleQuickFilter('week')}
              className={`px-3 py-2 text-sm font-semibold rounded-md transition-all flex items-center gap-1.5 cursor-pointer ${globalFilterMode === 'week' ? 'bg-white dark:bg-slate-700 text-primary-600 dark:text-primary-300 shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'}`}
            >
              <TrendingUp size={16} /> Tuần này
            </button>
            <button 
              onClick={() => handleQuickFilter('range')}
              className={`px-3 py-2 text-sm font-semibold rounded-md transition-all flex items-center gap-1.5 cursor-pointer ${globalFilterMode === 'range' ? 'bg-white dark:bg-slate-700 text-primary-600 dark:text-primary-300 shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'}`}
            >
              Khoảng ngày
            </button>
          </div>
        </div>
      </div>

      {/* 4-STEP PRACTICAL LOGISTICS WORKFLOW (COLLAPSIBLE) */}
      <div className="bg-white dark:bg-slate-900 px-4 py-3 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs space-y-3">
        <button
          type="button"
          onClick={toggleWorkflowExpanded}
          className={`w-full flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-left cursor-pointer ${isWorkflowExpanded ? 'border-b border-slate-100 dark:border-slate-800 pb-2.5' : ''}`}
        >
          <div className="flex items-center gap-2 flex-wrap">
            <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0"></span>
            <h3 className="font-black text-xs sm:text-sm uppercase tracking-tight text-slate-900 dark:text-white">
              Quy Trình 4 Bước Vận Hành Đội Xe
            </h3>
            {!isWorkflowExpanded && (
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                1. KH ({customers.length}) → 2. Chuyến ({totalTrips}) → 3. Xếp xe → 4. Đối soát ({warningsCount})
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
            {isWorkflowExpanded && (
              <span className="hidden md:inline text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                Khép kín: Khách hàng → Lập chuyến → Xếp xe & Bản đồ → Đối soát KPI
              </span>
            )}
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-bold text-slate-600 dark:text-slate-300">
              {isWorkflowExpanded ? (
                <>Thu gọn <ChevronUp size={13} /></>
              ) : (
                <>Mở hướng dẫn <ChevronDown size={13} /></>
              )}
            </span>
          </div>
        </button>

        {isWorkflowExpanded && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {/* Step 1: Customers & Distance */}
            <button 
              type="button"
              onClick={() => onNavigateToTab?.('customers')}
              className="p-3.5 rounded-2xl text-left transition-all border bg-sky-50/70 border-sky-200/90 hover:bg-sky-100/80 dark:bg-sky-950/40 dark:border-sky-800 cursor-pointer group flex flex-col justify-between shadow-2xs hover:shadow-xs"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="px-2 py-0.5 rounded-md text-[9px] font-black uppercase bg-sky-100 text-sky-800 dark:bg-sky-900 dark:text-sky-200 border border-sky-300/60">
                    Bước 1
                  </span>
                  <div className="w-7 h-7 rounded-full bg-sky-200/70 dark:bg-sky-900/80 text-sky-800 dark:text-sky-200 flex items-center justify-center text-xs group-hover:scale-110 transition-transform">
                    <MapPin size={14} />
                  </div>
                </div>
                <h4 className="font-black text-xs text-sky-950 dark:text-sky-100">
                  1. Khách Hàng & Cự Ly (KM)
                </h4>
                <p className="text-[11px] text-sky-800/80 dark:text-sky-300 mt-0.5 leading-snug">
                  Đo cự ly Google Maps chính xác & xuất file Excel.
                </p>
              </div>
              <div className="mt-3 pt-2 border-t border-sky-200/60 flex items-center justify-between text-[11px] font-bold text-sky-900 dark:text-sky-200 tabular-nums">
                <span>{customers.length} khách hàng</span>
                <span className="text-[10px] flex items-center gap-0.5 opacity-80 group-hover:opacity-100">Mở danh bạ &rarr;</span>
              </div>
            </button>

            {/* Step 2: Trip Management */}
            <button 
              type="button"
              onClick={() => onNavigateToTab?.('trips')}
              className="p-3.5 rounded-2xl text-left transition-all border bg-emerald-50/70 border-emerald-200/90 hover:bg-emerald-100/80 dark:bg-emerald-950/40 dark:border-emerald-800 cursor-pointer group flex flex-col justify-between shadow-2xs hover:shadow-xs"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="px-2 py-0.5 rounded-md text-[9px] font-black uppercase bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200 border border-emerald-300/60">
                    Bước 2
                  </span>
                  <div className="w-7 h-7 rounded-full bg-emerald-200/70 dark:bg-emerald-900/80 text-emerald-800 dark:text-emerald-200 flex items-center justify-center text-xs group-hover:scale-110 transition-transform">
                    <Truck size={14} />
                  </div>
                </div>
                <h4 className="font-black text-xs text-emerald-950 dark:text-emerald-100">
                  2. Lập Đơn & Quản Lý Chuyến
                </h4>
                <p className="text-[11px] text-emerald-800/80 dark:text-emerald-300 mt-0.5 leading-snug">
                  Nhập số bao tải, gán tài xế và lịch phân bổ phụ xe.
                </p>
              </div>
              <div className="mt-3 pt-2 border-t border-emerald-200/60 flex items-center justify-between text-[11px] font-bold text-emerald-900 dark:text-emerald-200 tabular-nums">
                <span>{totalTrips} chuyến trong kỳ</span>
                <span className="text-[10px] flex items-center gap-0.5 opacity-80 group-hover:opacity-100">Mở chuyến &rarr;</span>
              </div>
            </button>

            {/* Step 3: Visual Dispatch & Map */}
            <button 
              type="button"
              onClick={() => onNavigateToTab?.('dispatch')}
              className="p-3.5 rounded-2xl text-left transition-all border bg-amber-50/70 border-amber-200/90 hover:bg-amber-100/80 dark:bg-amber-950/40 dark:border-amber-800 cursor-pointer group flex flex-col justify-between shadow-2xs hover:shadow-xs"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="px-2 py-0.5 rounded-md text-[9px] font-black uppercase bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200 border border-amber-300/60">
                    Bước 3
                  </span>
                  <div className="w-7 h-7 rounded-full bg-amber-200/70 dark:bg-amber-900/80 text-amber-800 dark:text-amber-200 flex items-center justify-center text-xs group-hover:scale-110 transition-transform">
                    <Navigation size={14} />
                  </div>
                </div>
                <h4 className="font-black text-xs text-amber-950 dark:text-amber-100">
                  3. Xếp Xe Trực Quan & Bản Đồ
                </h4>
                <p className="text-[11px] text-amber-800/80 dark:text-amber-300 mt-0.5 leading-snug">
                  Kéo thả ghép chuyến xe, kiểm tra lộ trình số Google Maps.
                </p>
              </div>
              <div className="mt-3 pt-2 border-t border-amber-200/60 flex items-center justify-between text-[11px] font-bold text-amber-900 dark:text-amber-200">
                <span>Bản đồ & Kéo thả</span>
                <span className="text-[10px] flex items-center gap-0.5 opacity-80 group-hover:opacity-100">Xếp xe &rarr;</span>
              </div>
            </button>

            {/* Step 4: Controls & Forecast */}
            <button 
              type="button"
              onClick={() => onNavigateToTab?.('driver-stats')}
              className="p-3.5 rounded-2xl text-left transition-all border bg-purple-50/70 border-purple-200/90 hover:bg-purple-100/80 dark:bg-purple-950/40 dark:border-purple-800 cursor-pointer group flex flex-col justify-between shadow-2xs hover:shadow-xs"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="px-2 py-0.5 rounded-md text-[9px] font-black uppercase bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200 border border-purple-300/60">
                    Bước 4
                  </span>
                  <div className="w-7 h-7 rounded-full bg-purple-200/70 dark:bg-purple-900/80 text-purple-800 dark:text-purple-200 flex items-center justify-center text-xs group-hover:scale-110 transition-transform">
                    <Award size={14} />
                  </div>
                </div>
                <h4 className="font-black text-xs text-purple-950 dark:text-purple-100">
                  4. Đối Soát KPI & Chi Phí Dầu
                </h4>
                <p className="text-[11px] text-purple-800/80 dark:text-purple-300 mt-0.5 leading-snug">
                  Kiểm soát vượt định mức KM, tiêu hao dầu & hạn đăng kiểm.
                </p>
              </div>
              <div className="mt-3 pt-2 border-t border-purple-200/60 flex items-center justify-between text-[11px] font-bold text-purple-900 dark:text-purple-200 tabular-nums">
                <span>{warningsCount} cảnh báo định mức</span>
                <span className="text-[10px] flex items-center gap-0.5 opacity-80 group-hover:opacity-100">Đối soát &rarr;</span>
              </div>
            </button>
          </div>
        )}
      </div>

      {/* 6 HIGH-DENSITY PASTEL FLEET SCORECARDS (INSPIRED BY REFERENCE IMAGE) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3">
        {/* 1. Tổng KM */}
        <div className="bg-sky-50/70 dark:bg-sky-950/40 p-3 sm:p-3.5 rounded-2xl border border-sky-200/90 dark:border-sky-800/80 shadow-2xs flex flex-col justify-between transition-transform hover:-translate-y-0.5">
          <div className="flex justify-between items-center text-sky-900 dark:text-sky-200">
            <span className="text-[11px] font-black uppercase tracking-wider">Tổng Cự Ly</span>
            <div className="w-7 h-7 rounded-full bg-sky-100 dark:bg-sky-900/80 text-sky-700 dark:text-sky-300 flex items-center justify-center shadow-2xs">
              <Route size={14} />
            </div>
          </div>
          <div className="mt-2.5 flex items-baseline gap-1 tabular-nums">
            <span className="text-xl sm:text-2xl font-black text-sky-950 dark:text-white font-mono">{totalKm.toLocaleString()}</span>
            <span className="text-[11px] font-bold text-sky-700/80 dark:text-sky-300">km</span>
          </div>
        </div>

        {/* 2. Số Chuyến */}
        <div className="bg-emerald-50/70 dark:bg-emerald-950/40 p-3 sm:p-3.5 rounded-2xl border border-emerald-200/90 dark:border-emerald-800/80 shadow-2xs flex flex-col justify-between transition-transform hover:-translate-y-0.5">
          <div className="flex justify-between items-center text-emerald-900 dark:text-emerald-200">
            <span className="text-[11px] font-black uppercase tracking-wider">Số Chuyến</span>
            <div className="w-7 h-7 rounded-full bg-emerald-100 dark:bg-emerald-900/80 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shadow-2xs">
              <Truck size={14} />
            </div>
          </div>
          <div className="mt-2.5 flex items-baseline gap-1 tabular-nums">
            <span className="text-xl sm:text-2xl font-black text-emerald-950 dark:text-white font-mono">{totalTrips}</span>
            <span className="text-[11px] font-bold text-emerald-700/80 dark:text-emerald-300">chuyến</span>
          </div>
        </div>

        {/* 3. Sản Lượng */}
        <div className="bg-blue-50/70 dark:bg-blue-950/40 p-3 sm:p-3.5 rounded-2xl border border-blue-200/90 dark:border-blue-800/80 shadow-2xs flex flex-col justify-between transition-transform hover:-translate-y-0.5">
          <div className="flex justify-between items-center text-blue-900 dark:text-blue-200">
            <span className="text-[11px] font-black uppercase tracking-wider">Sản Lượng</span>
            <div className="w-7 h-7 rounded-full bg-blue-100 dark:bg-blue-900/80 text-blue-700 dark:text-blue-300 flex items-center justify-center shadow-2xs">
              <Package size={14} />
            </div>
          </div>
          <div className="mt-2.5 flex items-baseline gap-1 tabular-nums">
            <span className="text-xl sm:text-2xl font-black text-blue-950 dark:text-white font-mono">{totalBags.toLocaleString()}</span>
            <span className="text-[10px] font-bold text-blue-700/80 dark:text-blue-300">bao ({Math.round(totalBags * 25 / 1000)}t)</span>
          </div>
        </div>

        {/* 4. Chi Phí Dầu */}
        <div className="bg-amber-50/70 dark:bg-amber-950/40 p-3 sm:p-3.5 rounded-2xl border border-amber-200/90 dark:border-amber-800/80 shadow-2xs flex flex-col justify-between transition-transform hover:-translate-y-0.5">
          <div className="flex justify-between items-center text-amber-900 dark:text-amber-200">
            <span className="text-[11px] font-black uppercase tracking-wider">Chi Phí Dầu</span>
            <div className="w-7 h-7 rounded-full bg-amber-100 dark:bg-amber-900/80 text-amber-700 dark:text-amber-300 flex items-center justify-center shadow-2xs">
              <Fuel size={14} />
            </div>
          </div>
          <div className="mt-2.5 flex items-baseline gap-1 tabular-nums">
            <span className="text-lg sm:text-xl font-black text-amber-950 dark:text-amber-200 font-mono">{(totalFuelCostVnd / 1000000).toFixed(1)}Tr</span>
            <span className="text-[10px] font-bold text-amber-700/80 dark:text-amber-300">({totalFuelLiters}L)</span>
          </div>
        </div>

        {/* 5. Cảnh Báo KM */}
        <div className="bg-rose-50/70 dark:bg-rose-950/40 p-3 sm:p-3.5 rounded-2xl border border-rose-200/90 dark:border-rose-800/80 shadow-2xs flex flex-col justify-between transition-transform hover:-translate-y-0.5">
          <div className="flex justify-between items-center text-rose-900 dark:text-rose-200">
            <span className="text-[11px] font-black uppercase tracking-wider">Cảnh Báo KM</span>
            <div className={`w-7 h-7 rounded-full flex items-center justify-center shadow-2xs ${warningsCount > 0 ? 'bg-rose-200 dark:bg-rose-900 text-rose-800 dark:text-rose-200' : 'bg-rose-100 dark:bg-rose-900/60 text-rose-700 dark:text-rose-300'}`}>
              <AlertTriangle size={14} />
            </div>
          </div>
          <div className="mt-2.5 flex items-baseline gap-1 tabular-nums">
            <span className={`text-xl sm:text-2xl font-black font-mono ${warningsCount > 0 ? 'text-rose-700 dark:text-rose-400' : 'text-slate-900 dark:text-white'}`}>{warningsCount}</span>
            <span className="text-[10px] font-bold text-rose-700/80 dark:text-rose-300">xe &gt;{settings?.kmWarningThreshold || 300}km</span>
          </div>
        </div>

        {/* 6. Xe Đang Chạy */}
        <div className="bg-purple-50/70 dark:bg-purple-950/40 p-3 sm:p-3.5 rounded-2xl border border-purple-200/90 dark:border-purple-800/80 shadow-2xs flex flex-col justify-between transition-transform hover:-translate-y-0.5">
          <div className="flex justify-between items-center text-purple-900 dark:text-purple-200">
            <span className="text-[11px] font-black uppercase tracking-wider">Đội Xe Vận Hành</span>
            <div className="w-7 h-7 rounded-full bg-purple-100 dark:bg-purple-900/80 text-purple-700 dark:text-purple-300 flex items-center justify-center shadow-2xs">
              <Activity size={14} />
            </div>
          </div>
          <div className="mt-2.5 flex items-baseline gap-1 tabular-nums">
            <span className="text-xl sm:text-2xl font-black text-purple-950 dark:text-white font-mono">
              {weeklyAvailabilityData.find(d => d.date === today)?.['Xe bận'] || 0}
            </span>
            <span className="text-[10px] font-bold text-purple-700/80 dark:text-purple-300">/ {FLEET_DRIVERS.length} xe bận</span>
          </div>
        </div>
      </div>

      {/* Fuel & Operating Cost Analytical Strip */}
      <div className="bg-gradient-to-r from-amber-50 via-orange-50 to-amber-50/30 dark:from-amber-950/40 dark:via-orange-950/30 dark:to-amber-950/20 border border-amber-200/80 dark:border-amber-800/70 rounded-2xl p-4 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-amber-200/60 dark:border-amber-800/60">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-amber-500 text-white rounded-xl shadow-xs">
              <Fuel size={18} />
            </div>
            <div>
              <h3 className="font-bold text-slate-800 dark:text-slate-100 text-sm">Ước Tính Nhiên Liệu & Chi Phí Vận Hành Trong Kỳ</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">Dựa trên {totalKm.toLocaleString()} km thực tế | Định mức {fuelRateL100}L/100km | Giá dầu {dieselPrice.toLocaleString()} đ/L</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right tabular-nums">
              <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">Tổng chi phí dầu ước tính</div>
              <div className="text-lg font-black text-amber-900 dark:text-amber-300 font-mono">{totalFuelCostVnd.toLocaleString()} đ</div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 text-xs tabular-nums">
          <div className="bg-white/80 dark:bg-slate-800/80 p-2.5 rounded-xl border border-amber-100 dark:border-amber-900/50">
            <span className="text-slate-500 dark:text-slate-400 font-medium">Lượng dầu tiêu hao:</span>
            <div className="font-extrabold text-slate-800 dark:text-slate-100 text-sm mt-0.5 font-mono">{totalFuelLiters.toLocaleString()} lít</div>
          </div>
          <div className="bg-white/80 dark:bg-slate-800/80 p-2.5 rounded-xl border border-amber-100 dark:border-amber-900/50">
            <span className="text-slate-500 dark:text-slate-400 font-medium">Chi phí dầu / km:</span>
            <div className="font-extrabold text-slate-800 dark:text-slate-100 text-sm mt-0.5 font-mono">~{costPerKmVnd.toLocaleString()} đ/km</div>
          </div>
          <div className="bg-white/80 dark:bg-slate-800/80 p-2.5 rounded-xl border border-amber-100 dark:border-amber-900/50">
            <span className="text-slate-500 dark:text-slate-400 font-medium">Chi phí dầu / bao hàng:</span>
            <div className="font-extrabold text-slate-800 dark:text-slate-100 text-sm mt-0.5 font-mono">~{costPerBagVnd.toLocaleString()} đ/bao</div>
          </div>
          <div className="bg-white/80 dark:bg-slate-800/80 p-2.5 rounded-xl border border-amber-100 dark:border-amber-900/50">
            <span className="text-slate-500 dark:text-slate-400 font-medium">Tỷ lệ tiêu thụ bình quân:</span>
            <div className="font-extrabold text-slate-800 dark:text-slate-100 text-sm mt-0.5 font-mono">{fuelRateL100} L / 100 km</div>
          </div>
        </div>
      </div>

      {/* WEEKLY CHARTS DUAL GRID: LINE CHART (BAGS TREND) & BAR CHART (VEHICLE AVAILABILITY) */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 print:break-inside-avoid">
        {/* LINE CHART: WEEKLY TOTAL BAGS OUTPUT TREND */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <div>
                <h3 className="font-bold text-slate-800 dark:text-slate-100 text-base sm:text-lg flex items-center gap-2">
                  <TrendingUp className="text-blue-600 dark:text-blue-400" size={20} />
                  Xu Hướng Tổng Số Lượng Bao Vận Chuyển Qua Các Ngày
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Theo dõi biến động sản lượng hàng hóa vận chuyển trong tuần (Recharts Line Chart)
                </p>
              </div>
            </div>

            {/* Quick KPI stats strip for weekly bags */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 my-3 p-2.5 bg-blue-50/60 dark:bg-blue-950/30 rounded-xl border border-blue-100 dark:border-blue-900/50 text-xs tabular-nums">
              <div>
                <span className="text-slate-500 dark:text-slate-400 text-[10px] uppercase font-bold">Tổng sản lượng</span>
                <div className="font-extrabold text-blue-700 dark:text-blue-300 text-sm font-mono">
                  {weeklyBagsSummary.totalBags.toLocaleString()} <span className="text-[10px] font-normal text-slate-600 dark:text-slate-400 font-sans">bao</span>
                </div>
              </div>
              <div>
                <span className="text-slate-500 dark:text-slate-400 text-[10px] uppercase font-bold">Quy đổi tải</span>
                <div className="font-bold text-slate-700 dark:text-slate-200 text-sm font-mono">
                  ~{weeklyBagsSummary.totalTons} <span className="text-[10px] font-normal text-slate-600 dark:text-slate-400 font-sans">tấn</span>
                </div>
              </div>
              <div>
                <span className="text-slate-500 dark:text-slate-400 text-[10px] uppercase font-bold">Bình quân / ngày</span>
                <div className="font-bold text-slate-700 dark:text-slate-200 text-sm font-mono">
                  {weeklyBagsSummary.avgBags.toLocaleString()} <span className="text-[10px] font-normal text-slate-600 dark:text-slate-400 font-sans">bao</span>
                </div>
              </div>
              <div>
                <span className="text-slate-500 dark:text-slate-400 text-[10px] uppercase font-bold">Ngày đỉnh điểm</span>
                <div className="font-black text-rose-600 dark:text-rose-400 text-sm truncate font-mono">
                  {weeklyBagsSummary.peakDay.name}: {weeklyBagsSummary.peakDay['Tổng số bao'].toLocaleString()}
                </div>
              </div>
            </div>
          </div>

          <div className="h-64 sm:h-72 w-full mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={weeklyBagsTrendData}
                margin={{ top: 12, right: 24, left: 0, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#94a3b8" strokeOpacity={0.2} />
                <XAxis 
                  dataKey="displayLabel" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#64748b', fontSize: 11, fontWeight: 500 }} 
                  dy={10} 
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#64748b', fontSize: 11 }}
                  tickFormatter={(val) => val >= 1000 ? `${(val / 1000).toFixed(1)}k` : val}
                />
                <Tooltip
                  cursor={{ stroke: '#94a3b8', strokeWidth: 1, strokeDasharray: '4 4' }}
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      return (
                        <div className="bg-slate-900 text-white p-3 rounded-xl shadow-xl border border-slate-700 text-xs space-y-1 min-w-[190px]">
                          <div className="flex justify-between items-center border-b border-slate-700 pb-1">
                            <span className="font-bold text-blue-300">{data.displayLabel}</span>
                            <span className="text-[10px] text-slate-400 font-mono">{data.date}</span>
                          </div>
                          <div className="flex justify-between items-center pt-1">
                            <span className="text-slate-300">Tổng số bao:</span>
                            <span className="font-black text-blue-400 text-sm tabular-nums">{data['Tổng số bao'].toLocaleString()} bao</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-slate-300">Số chuyến xe:</span>
                            <span className="font-bold text-emerald-400 tabular-nums">{data['Số chuyến xe']} chuyến</span>
                          </div>
                          <div className="flex justify-between items-center text-[11px] text-slate-400 pt-0.5">
                            <span>Sản lượng quy đổi:</span>
                            <span className="text-slate-200 font-semibold tabular-nums">{data['Sản lượng (Tấn)']} tấn</span>
                          </div>
                          {(data['Bao 20kg'] > 0 || data['Túi'] > 0) && (
                            <div className="pt-1 border-t border-slate-800 text-[10px] text-slate-400 flex justify-between">
                              <span>Bao 25kg: {data['Bao 25kg']}</span>
                              <span>Bao 20kg: {data['Bao 20kg']}</span>
                            </div>
                          )}
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Legend iconType="circle" wrapperStyle={{ paddingTop: '14px', fontSize: '12px' }} />
                <Line 
                  type="monotone" 
                  dataKey="Tổng số bao" 
                  name="Tổng số bao"
                  stroke="#2563eb" 
                  strokeWidth={3.5} 
                  dot={{ fill: '#2563eb', r: 4.5, strokeWidth: 2, stroke: '#ffffff' }}
                  activeDot={{ r: 7, stroke: '#1d4ed8', strokeWidth: 2, fill: '#ffffff' }} 
                />
                <Line 
                  type="monotone" 
                  dataKey="Số chuyến xe" 
                  name="Số chuyến xe"
                  stroke="#10b981" 
                  strokeWidth={2} 
                  strokeDasharray="4 4"
                  dot={{ fill: '#10b981', r: 3.5, strokeWidth: 1.5, stroke: '#ffffff' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* BAR CHART: WEEKLY VEHICLE AVAILABILITY */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <div>
                <h3 className="font-bold text-slate-800 dark:text-slate-100 text-base sm:text-lg flex items-center gap-2">
                  <BarChart2 className="text-primary-600" size={20} />
                  Tình Trạng & Năng Lực Đội Xe Trong Tuần
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Số lượng xe rảnh / bận theo từng ngày</p>
              </div>
            </div>

            {/* Availability stats strip */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 my-3 p-2.5 bg-slate-50 dark:bg-slate-800/70 rounded-xl border border-slate-200/80 dark:border-slate-700 text-xs tabular-nums">
              <div>
                <span className="text-slate-500 dark:text-slate-400 text-[10px] uppercase font-bold">Tổng xe đội nội bộ</span>
                <div className="font-extrabold text-slate-800 dark:text-slate-100 text-sm font-mono">
                  {FLEET_DRIVERS.length} <span className="text-[10px] font-normal text-slate-500 dark:text-slate-400 font-sans">xe</span>
                </div>
              </div>
              <div>
                <span className="text-slate-500 dark:text-slate-400 text-[10px] uppercase font-bold">Xe đang chạy hôm nay</span>
                <div className="font-bold text-rose-600 dark:text-rose-400 text-sm font-mono">
                  {weeklyAvailabilityData.find(d => d.date === today)?.['Xe bận'] || 0} <span className="text-[10px] font-normal text-slate-500 dark:text-slate-400 font-sans">xe bận</span>
                </div>
              </div>
              <div>
                <span className="text-slate-500 dark:text-slate-400 text-[10px] uppercase font-bold">Xe sẵn sàng hôm nay</span>
                <div className="font-bold text-emerald-600 dark:text-emerald-400 text-sm font-mono">
                  {weeklyAvailabilityData.find(d => d.date === today)?.['Xe rảnh'] || FLEET_DRIVERS.length} <span className="text-[10px] font-normal text-slate-500 dark:text-slate-400 font-sans">xe rảnh</span>
                </div>
              </div>
            </div>
          </div>

          <div className="h-64 sm:h-72 w-full mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={weeklyAvailabilityData}
                margin={{ top: 12, right: 24, left: 0, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#94a3b8" strokeOpacity={0.2} />
                <XAxis 
                  dataKey="displayLabel" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#64748b', fontSize: 11, fontWeight: 500 }} 
                  dy={10} 
                />
                <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11 }} />
                <Tooltip 
                  cursor={{ fill: 'rgba(148, 163, 184, 0.12)' }}
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.2)', backgroundColor: '#0f172a', color: '#f8fafc', fontSize: '12px' }}
                />
                <Legend iconType="circle" wrapperStyle={{ paddingTop: '14px', fontSize: '12px' }} />
                <Bar dataKey="Xe bận" stackId="a" fill="#e11d48" radius={[0, 0, 4, 4]} barSize={34} />
                <Bar dataKey="Xe rảnh" stackId="a" fill="#10b981" radius={[4, 4, 0, 0]} barSize={34} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* HIGH-DENSITY DRIVER KPI SECTION */}
      <div className="mt-5 pt-3 border-t border-slate-200 dark:border-slate-800">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 mb-3">
          <div className="flex items-center gap-2">
            <h3 className="font-bold text-slate-800 dark:text-slate-100 text-sm sm:text-base flex items-center gap-1.5">
              <BarChart2 className="text-primary-600" size={17} />
              <span>Bảng Đối Soát & Hiệu Suất Đội Tài Xế</span>
            </h3>
            <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px] font-bold">
              {driverKpis.length} tài xế
            </span>
          </div>

          {/* View Switcher: Bảng Thu Gọn (Độ Phủ Cao) vs Dạng Thẻ */}
          <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs">
            <button
              type="button"
              onClick={() => handleSetKpiViewMode('table')}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold transition-all cursor-pointer ${
                kpiViewMode === 'table'
                  ? 'bg-white dark:bg-slate-700 text-primary-600 dark:text-primary-300 shadow-2xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
              title="Xem bảng đa cột thu gọn: Toàn bộ tài xế hiển thị trong 1 màn hình với độ phủ số liệu tối đa"
            >
              <Table size={13} />
              <span>Bảng Dữ Liệu (Độ Phủ Cao)</span>
            </button>
            <button
              type="button"
              onClick={() => handleSetKpiViewMode('cards')}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold transition-all cursor-pointer ${
                kpiViewMode === 'cards'
                  ? 'bg-white dark:bg-slate-700 text-primary-600 dark:text-primary-300 shadow-2xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              <LayoutGrid size={13} />
              <span>Dạng Thẻ</span>
            </button>
          </div>
        </div>

        {driverKpis.length === 0 ? (
          <div className="py-8 text-center text-slate-400 text-xs italic bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
            Không có dữ liệu tài xế trong thời gian đã chọn.
          </div>
        ) : kpiViewMode === 'table' ? (
          <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-2xs overflow-hidden">
            <div className="overflow-x-auto touch-scroll">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 tracking-wider">
                  <tr>
                    <th className="py-2 px-3 text-center w-12">Hạng</th>
                    <th className="py-2 px-3 min-w-[120px]">Tài Xế</th>
                    <th className="py-2 px-3 text-center w-24">Số Chuyến</th>
                    <th className="py-2 px-3 text-right w-28">Sản Lượng (Bao)</th>
                    <th className="py-2 px-3 text-right w-24">Khối Lượng</th>
                    <th className="py-2 px-3 text-right w-28">Quãng Đường</th>
                    <th className="py-2 px-3 text-center w-28">Hiệu Suất (Bao/Ch)</th>
                    <th className="py-2 px-3 text-right w-32">Dầu Ước Tính</th>
                    <th className="py-2 px-3 text-center w-32">Trạng Thái Định Mức</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
                  {driverKpis.map((stat, idx) => {
                    const estLiters = Math.round((stat.km / 100) * fuelRateL100);
                    const estCost = estLiters * dieselPrice;
                    const tons = ((stat.bags * 25) / 1000).toFixed(1);
                    return (
                      <tr 
                        key={stat.driver} 
                        className={`hover:bg-slate-50/80 dark:hover:bg-slate-700/40 transition-colors ${
                          stat.isWarning ? 'bg-rose-50/40 dark:bg-rose-950/20' : ''
                        }`}
                      >
                        <td className="py-1.5 px-3 text-center font-bold font-mono text-slate-400">
                          {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`}
                        </td>
                        <td className="py-1.5 px-3 font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                          <span className="w-5 h-5 rounded-full bg-primary-100 dark:bg-primary-950 text-primary-700 dark:text-primary-300 flex items-center justify-center text-[10px] font-black shrink-0">
                            {stat.driver.charAt(0)}
                          </span>
                          <span className="truncate">{stat.driver}</span>
                        </td>
                        <td className="py-1.5 px-3 text-center font-mono font-bold text-slate-800 dark:text-slate-200">
                          <span className="px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/60">
                            {stat.trips} chuyến
                          </span>
                        </td>
                        <td className="py-1.5 px-3 text-right font-mono font-bold text-slate-900 dark:text-white">
                          {stat.bags.toLocaleString()}
                        </td>
                        <td className="py-1.5 px-3 text-right font-mono text-slate-500 dark:text-slate-400 text-[11px]">
                          {tons} tấn
                        </td>
                        <td className="py-1.5 px-3 text-right font-mono font-bold">
                          <span className={stat.isWarning ? 'text-rose-600 font-black' : 'text-slate-800 dark:text-slate-200'}>
                            {stat.km.toLocaleString()} km
                          </span>
                        </td>
                        <td className="py-1.5 px-3 text-center">
                          <span className="font-mono text-[11px] font-bold px-1.5 py-0.5 bg-slate-100 dark:bg-slate-700 text-primary-700 dark:text-primary-300 rounded border border-slate-200 dark:border-slate-600">
                            {stat.efficiency}
                          </span>
                        </td>
                        <td className="py-1.5 px-3 text-right font-mono text-[11px] text-slate-600 dark:text-slate-300">
                          {estLiters}L (~{(estCost / 1000).toLocaleString()}k)
                        </td>
                        <td className="py-1.5 px-3 text-center">
                          {stat.isWarning ? (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300 border border-rose-200">
                              <AlertTriangle size={10} /> &gt;{settings?.kmWarningThreshold || 300}km
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-200">
                              <CheckCircle size={10} /> Đạt chuẩn
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2.5">
            {driverKpis.map(stat => (
              <div key={stat.driver} className={`relative bg-white dark:bg-slate-800 rounded-xl p-3 shadow-2xs border ${stat.isWarning ? 'border-red-300 dark:border-red-800 bg-red-50/20' : 'border-slate-200 dark:border-slate-700'} transition-all hover:shadow-xs`}>
                {stat.isWarning && (
                  <div className="absolute -top-2 -right-2 bg-red-500 text-white px-2 py-0.5 rounded-full text-[9px] font-black shadow-xs flex items-center gap-0.5">
                    <AlertTriangle size={9} /> Vượt KM
                  </div>
                )}
                
                <div className="flex items-center gap-2 mb-2 pb-2 border-b border-slate-100 dark:border-slate-700/60">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs ${stat.isWarning ? 'bg-red-50 text-red-600' : 'bg-primary-50 text-primary-700 dark:bg-primary-950 dark:text-primary-300'}`}>
                    {stat.driver.charAt(0)}
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-bold text-slate-800 dark:text-slate-100 text-xs truncate">{stat.driver}</h4>
                    <p className="text-[10px] text-slate-400">Tài xế nội bộ</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 mb-2 text-xs">
                  <div>
                    <p className="text-[9px] font-bold text-slate-400 uppercase">Tổng KM</p>
                    <p className={`font-black font-mono text-sm ${stat.isWarning ? 'text-red-600' : 'text-slate-800 dark:text-slate-100'}`}>{stat.km} <span className="text-[10px] font-normal text-slate-400">km</span></p>
                  </div>
                  <div>
                    <p className="text-[9px] font-bold text-slate-400 uppercase">Chuyến</p>
                    <p className="font-black font-mono text-sm text-slate-800 dark:text-slate-100">{stat.trips} <span className="text-[10px] font-normal text-slate-400">ch</span></p>
                  </div>
                </div>

                <div className="bg-slate-50 dark:bg-slate-700/40 rounded-lg p-1.5 flex items-center justify-between text-[11px]">
                  <span className="font-medium text-slate-500 dark:text-slate-400">Sản lượng:</span>
                  <span className="font-mono font-bold text-primary-700 dark:text-primary-300">{stat.bags} bao</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Manager Email Alert Center Modal */}
      <EmailAlertCenterModal
        isOpen={isEmailModalOpen}
        onClose={() => setIsEmailModalOpen(false)}
        urgentForecasts={urgentForecasts}
        kmExceededDrivers={kmExceededDrivers}
        settings={settings || { kmWarningThreshold: 300 }}
        setSettings={setSettings}
      />

      {/* Universal Export Report Center Modal */}
      <ExportReportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        drivers={drivers}
        trips={trips}
        customers={customers}
        vehicles={vehicles}
        maintenanceRecords={maintenanceRecords}
        helpers={helpers}
      />

      {/* Vehicle Legal Documents Expiry & Quick Renew Modal */}
      <VehicleLegalAlertModal
        isOpen={isLegalModalOpen}
        onClose={() => setIsLegalModalOpen(false)}
        vehicles={vehicles}
        setVehicles={setVehicles}
        onNavigateToFleet={() => onNavigateToTab ? onNavigateToTab('fleet-drivers') : undefined}
      />

      {/* Daily Driver Vehicle Technical & Safety Inspection Checklist Modal */}
      <DailyVehicleChecklistModal
        isOpen={isInspectionModalOpen}
        onClose={() => setIsInspectionModalOpen(false)}
        vehicles={vehicles}
        drivers={drivers}
        inspections={inspections}
        setInspections={setInspections}
        defaultVehiclePlate={inspectionTargetPlate}
      />
    </div>
  );
}
