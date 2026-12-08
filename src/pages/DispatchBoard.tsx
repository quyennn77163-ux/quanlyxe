import React, { useState, useMemo, useRef } from 'react';
import { Trip, Customer, Helper, AuditLog, TripStatus, Driver, Vehicle, DailyVehicleInspection, ExternalCarrier, ExternalDispatchInfo } from '../types';
import { 
  Truck, Users, Package, AlertTriangle, Lightbulb, Move, Sparkles, 
  ClipboardPaste, Minimize2, Maximize2, X, ArrowLeftRight, UserMinus, 
  Shuffle, CheckCircle, ChevronDown, RefreshCw, MessageSquare, Fuel, 
  FileSpreadsheet, Download, Table, LayoutGrid, Maximize, Minimize, Check, 
  Smartphone, Tablet, Edit3, Trash2, Info, Calendar, Filter, RotateCcw, 
  FileText, MapPin, Clock, CheckCircle2, Navigation, Webhook, Loader2, Printer, ClipboardCheck
} from 'lucide-react';
import toast from 'react-hot-toast';
import { getWarehouseDisplayLabel, getWarehouseBadgeColor } from '../utils/warehouse';
import SmartClusterModal from '../components/SmartClusterModal';
import ZaloDispatchModal from '../components/ZaloDispatchModal';
import DispatchPdfModal from '../components/DispatchPdfModal';
import DailyVehicleChecklistModal from '../components/DailyVehicleChecklistModal';
import { ExternalDispatchModal } from '../components/ExternalDispatchModal';
import { exportTripsToExcel, exportTripsToCSV, formatUnitTypeVi } from '../utils/exportExcel';
import { sendZaloDispatchWebhook, formatZaloDispatchMessage } from '../utils/zaloWebhookService';
import { printDispatchOrders } from '../utils/dispatchOrderPrintUtils';
import { Settings } from '../types';
import { getLocalDateString } from '../utils/date';
import { ConfirmDialog } from '../components/ConfirmDialog';

interface Props {
  trips: Trip[];
  setTrips: React.Dispatch<React.SetStateAction<Trip[]>>;
  customers: Customer[];
  helpers: Helper[];
  setAuditLogs: React.Dispatch<React.SetStateAction<AuditLog[]>>;
  settings?: Settings;
  onNavigateTab?: (tab: string) => void;
  drivers?: Driver[];
  vehicles?: Vehicle[];
  inspections?: DailyVehicleInspection[];
  setInspections?: React.Dispatch<React.SetStateAction<DailyVehicleInspection[]>>;
  externalCarriers?: ExternalCarrier[];
  setExternalCarriers?: React.Dispatch<React.SetStateAction<ExternalCarrier[]>>;
}

const DRIVERS = ["Chưa xếp xe", "Thắng", "Hưng", "Tình", "Thuận", "Sương", "Khách"];

export const DEFAULT_VEHICLE_MAP: Record<string, string> = {
  "Thắng": "61C-15342",
  "Hưng": "61C-57975",
  "Tình": "61C-61653",
  "Thuận": "61C-20678",
  "Sương": "61C-61422",
  "Khách": "Xe Ngoài"
};

export const DRIVER_VEHICLES_MAP: Record<string, { plate: string; tonnage: number; label: string }[]> = {
  "Thắng": [
    { plate: "61C-15342", tonnage: 14, label: "61C-15342 (14T)" },
    { plate: "61C-21086", tonnage: 2.35, label: "61C-21086 (2.35T)" }
  ],
  "Hưng": [
    { plate: "61C-57975", tonnage: 8, label: "61C-57975 (8T)" },
    { plate: "61C-61354", tonnage: 5.2, label: "61C-61354 (5.2T)" }
  ],
  "Tình": [
    { plate: "61C-61653", tonnage: 7.7, label: "61C-61653 (7.7T)" },
    { plate: "61C-22807", tonnage: 2.35, label: "61C-22807 (2.35T)" }
  ],
  "Thuận": [
    { plate: "61C-20678", tonnage: 6.8, label: "61C-20678 (6.8T)" },
    { plate: "61C-20994", tonnage: 4.65, label: "61C-20994 (4.65T)" }
  ],
  "Sương": [
    { plate: "61C-61422", tonnage: 6.8, label: "61C-61422 (6.8T)" },
    { plate: "61C-46101", tonnage: 2.55, label: "61C-46101 (2.55T)" }
  ]
};

const formatDateShort = (dateStr: string) => {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length === 3) return `${parts[2]}/${parts[1]}`;
  return dateStr;
};

export const getTripStatus = (trip: Trip): TripStatus => {
  if (trip.status === 'Đã hoàn thành') return 'Đã hoàn thành';
  if (trip.status === 'Đang vận chuyển') return 'Đang vận chuyển';
  return 'Đang chờ';
};

export function TripStatusIndicator({
  status,
  onClick,
  compact = false,
  showLabel = true
}: {
  status: TripStatus;
  onClick?: (e: React.MouseEvent) => void;
  compact?: boolean;
  showLabel?: boolean;
}) {
  const isPending = status === 'Đang chờ';
  const isInTransit = status === 'Đang vận chuyển';
  const isCompleted = status === 'Đã hoàn thành';

  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1 rounded font-bold transition-all ${
        compact ? 'px-1 py-0.2 text-[8px]' : 'px-1.5 py-0.5 text-[9px]'
      } border ${
        isPending
          ? 'bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800 hover:bg-amber-100'
          : isInTransit
          ? 'bg-blue-50 text-blue-800 border-blue-300 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800 hover:bg-blue-100'
          : 'bg-emerald-50 text-emerald-800 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800 hover:bg-emerald-100'
      } cursor-pointer active:scale-95 shrink-0`}
      title={`Trạng thái: ${status} (Bấm để chuyển nhanh)`}
    >
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${
        isPending
          ? 'bg-amber-500 shadow-2xs'
          : isInTransit
          ? 'bg-blue-500 animate-pulse ring-2 ring-blue-400/40'
          : 'bg-emerald-500 shadow-2xs'
      }`} />
      {showLabel && (
        <span className="tracking-tight">
          {compact ? (isPending ? 'Chờ' : isInTransit ? 'Chạy' : 'Xong') : status}
        </span>
      )}
    </button>
  );
}

function MatrixTripItem({
  trip,
  customers,
  helpers,
  onDragStart,
  onSelectAction,
  onDriverChange,
  onOpenDetail,
  onToggleStatus,
  drivers
}: {
  trip: Trip;
  customers: Customer[];
  helpers: Helper[];
  onDragStart: (e: React.DragEvent, tripId: string) => void;
  onSelectAction: (trip: Trip) => void;
  onDriverChange: (tripId: string, newDriver: string) => void;
  onOpenDetail: (trip: Trip) => void;
  onToggleStatus?: (tripId: string, e?: React.MouseEvent) => void;
  drivers: string[];
}) {
  const longPressTimerRef = useRef<NodeJS.Timeout | null>(null);
  const isLongPressedRef = useRef(false);
  const currentStatus = getTripStatus(trip);

  const tripHelpers = (trip.helperIds || []).map(id => {
    const h = helpers.find(x => x.id === id);
    return h ? h.name : '';
  }).filter(Boolean);

  let customerName = trip.customerName || 'Chưa chọn KH';
  if (trip.customerId) {
    const found = customers.find(c => c.id === trip.customerId);
    if (found) customerName = found.name;
  }

  const badgeColor =
    trip.tripNumber === 1 ? 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800' :
    trip.tripNumber === 2 ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800' :
    trip.tripNumber === 3 ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800' :
    'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/50 dark:text-purple-300 dark:border-purple-800';

  const handleStartPress = () => {
    isLongPressedRef.current = false;
    longPressTimerRef.current = setTimeout(() => {
      isLongPressedRef.current = true;
      try {
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          navigator.vibrate(40);
        }
      } catch {}
      onOpenDetail(trip);
    }, 450);
  };

  const handleEndPress = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const handleClick = (e: React.MouseEvent) => {
    if (isLongPressedRef.current) {
      e.stopPropagation();
      return;
    }
    onSelectAction(trip);
  };

  return (
    <div
      draggable
      onDragStart={(e) => onDragStart(e, trip.id)}
      onClick={handleClick}
      onTouchStart={handleStartPress}
      onTouchEnd={handleEndPress}
      onTouchMove={handleEndPress}
      onMouseDown={handleStartPress}
      onMouseUp={handleEndPress}
      onMouseLeave={handleEndPress}
      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-2xs hover:border-primary-400 hover:shadow-xs transition-all cursor-pointer group flex flex-col justify-between gap-1 select-none"
      title="Bấm để đổi tài xế; Nhấn giữ hoặc bấm biểu tượng (i) để xem loại hàng & ghi chú"
    >
      <div className="flex items-center justify-between gap-1">
        <div className="flex items-center gap-1 min-w-0">
          <span className={`px-1 py-0.2 rounded text-[9px] font-black border ${badgeColor}`}>
            C{trip.tripNumber}
          </span>
          <TripStatusIndicator
            status={currentStatus}
            onClick={(e) => onToggleStatus?.(trip.id, e)}
            compact
          />
          <span className="font-mono font-bold text-slate-800 dark:text-slate-100 text-[11px]">
            {trip.bags} bao
          </span>
          {trip.note && (
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" title={`Có ghi chú: ${trip.note}`} />
          )}
        </div>
        <div className="flex items-center gap-0.5">
          {trip.warehouse && (
            <span className={`px-1 py-0.2 rounded text-[8px] font-bold border ${getWarehouseBadgeColor(trip.warehouse)}`}>
              {getWarehouseDisplayLabel(trip.warehouse).replace('Kho ', 'K')}
            </span>
          )}
          {/* Info button with accessible tap target */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenDetail(trip);
            }}
            className="p-1.5 -m-0.5 rounded-md text-slate-400 hover:text-primary-600 dark:hover:text-primary-400 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            title="Xem chi tiết loại hàng & ghi chú"
          >
            <Info size={13} />
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between gap-1 text-[11px]">
        <span className="font-bold text-slate-800 dark:text-slate-200 truncate" title={customerName}>
          {customerName}
        </span>
        {trip.isTransfer && (
          <span className="text-[9px] font-black px-1 py-0.2 rounded bg-yellow-100 text-yellow-800 border border-yellow-300 shrink-0">
            ⚡ Bo
          </span>
        )}
      </div>

      {trip.externalDispatch && (
        <div className="text-[9px] font-semibold text-amber-800 dark:text-amber-300 truncate tabular-nums">
          Xe ngoài: {trip.externalDispatch.providerName}
          {trip.externalDispatch.vehiclePlate ? ` · ${trip.externalDispatch.vehiclePlate}` : ''}
        </div>
      )}

      {tripHelpers.length > 0 && (
        <div className="text-[9px] text-slate-400 dark:text-slate-500 truncate">
          Lơ: <strong className="text-slate-600 dark:text-slate-300">{tripHelpers.join(', ')}</strong>
        </div>
      )}
    </div>
  );
}

export default function DispatchBoard({ 
  trips, 
  setTrips, 
  customers, 
  helpers, 
  setAuditLogs, 
  settings, 
  onNavigateTab,
  drivers = [],
  vehicles = [],
  inspections = [],
  setInspections = () => {},
  externalCarriers = [],
  setExternalCarriers
}: Props) {
  const [selectedDate, setSelectedDate] = useState(() => getLocalDateString(new Date()));
  const [isInspectionModalOpen, setIsInspectionModalOpen] = useState(false);
  const [inspectionTargetPlate, setInspectionTargetPlate] = useState<string | undefined>(undefined);
  const [externalModalTrip, setExternalModalTrip] = useState<Trip | null>(null);
  const [draggedTripId, setDraggedTripId] = useState<string | null>(null);
  const [dragOverDriver, setDragOverDriver] = useState<string | null>(null);
  const [isSendingQuickZalo, setIsSendingQuickZalo] = useState(false);

  // Active settings with fallback to localStorage
  const activeSettings = useMemo(() => {
    if (settings?.zaloWebhookUrl) return settings;
    try {
      const stored = localStorage.getItem('app_settings');
      return stored ? JSON.parse(stored) : settings;
    } catch {
      return settings;
    }
  }, [settings]);
  const [viewMode, setViewMode] = useState<'matrix' | 'fit_screen' | 'kanban'>(() => {
    const saved = localStorage.getItem('dispatch_view_mode');
    if (saved === 'matrix' || saved === 'fit_screen' || saved === 'kanban') return saved;
    return 'matrix'; // Mặc định chế độ Ma trận 1 khung hình cho cả mobile & tablet
  });
  const [isFocusFullscreen, setIsFocusFullscreen] = useState(false);
  const [selectedTripForAction, setSelectedTripForAction] = useState<Trip | null>(null);
  const [detailPopoverTrip, setDetailPopoverTrip] = useState<Trip | null>(null);
  const [filterDriver, setFilterDriver] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | TripStatus>('all');
  const [showEmptyOnly, setShowEmptyOnly] = useState(false);
  const [showExcelModal, setShowExcelModal] = useState(false);
  const [excelData, setExcelData] = useState('');
  const [isSuggesting, setIsSuggesting] = useState<string | null>(null);
  const [aiReplaceConfirm, setAiReplaceConfirm] = useState<{ missingDriver: string; suggestedDriver: string; reason: string } | null>(null);

  const todayDate = useMemo(() => getLocalDateString(new Date()), []);

  // Active AI Weekly Plan from AI Analysis tab
  const [activeWeeklyPlan, setActiveWeeklyPlan] = useState<{
    periodLabel: string;
    plan: Array<{ driver: string; loadAdjustment: string; recommendedHelpers: string[]; strategyNote: string }>;
  } | null>(() => {
    try {
      const raw = localStorage.getItem('active_ai_weekly_plan');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [showPlanBanner, setShowPlanBanner] = useState(true);

  // Driver absence & quick swap modal state
  const [absenceModal, setAbsenceModal] = useState<{
    isOpen: boolean;
    sourceDriver: string;
    targetDriver: string;
    actionType: 'transfer_all' | 'swap' | 'distribute_evenly' | 'ai_suggest';
  }>({
    isOpen: false,
    sourceDriver: '',
    targetDriver: '',
    actionType: 'transfer_all'
  });

  // Smart Cluster & Zalo Dispatch & PDF Export modal states
  const [showSmartCluster, setShowSmartCluster] = useState(false);
  const [showZaloModal, setShowZaloModal] = useState(false);
  const [showPdfModal, setShowPdfModal] = useState(false);
  const [showToolsDropdown, setShowToolsDropdown] = useState(false);
  const [zaloTargetDriver, setZaloTargetDriver] = useState<string | undefined>(undefined);

  // Active daily inspection defect alerts for selected date
  const activeInspectionDefects = useMemo(() => {
    return (inspections || []).filter(i => (i.date === selectedDate || i.date === todayDate) && i.overallStatus === 'defect');
  }, [inspections, selectedDate, todayDate]);

  // Filter trips for the selected date
  const dateTrips = useMemo(() => trips.filter(t => t.date === selectedDate), [trips, selectedDate]);

  // Counts of each status for the selected date
  const statusCounts = useMemo(() => {
    const counts = { 'Đang chờ': 0, 'Đang vận chuyển': 0, 'Đã hoàn thành': 0 };
    dateTrips.forEach(t => {
      const st = getTripStatus(t);
      counts[st] = (counts[st] || 0) + 1;
    });
    return counts;
  }, [dateTrips]);

  // Filtered trips considering status filter
  const filteredDateTrips = useMemo(() => {
    if (filterStatus === 'all') return dateTrips;
    return dateTrips.filter(t => getTripStatus(t) === filterStatus);
  }, [dateTrips, filterStatus]);

  // Dynamic list of drivers for today (Prioritize active drivers from store)
  const dynamicDrivers = useMemo(() => {
    const list: string[] = ["Chưa xếp xe"];
    const activeFromStore = (drivers || []).filter(d => d.status === 'active').map(d => d.name);
    if (activeFromStore.length > 0) {
      activeFromStore.forEach(name => {
        if (!list.includes(name) && name !== 'Khách') list.push(name);
      });
    } else {
      DRIVERS.forEach(d => {
        if (!list.includes(d) && d !== 'Khách') list.push(d);
      });
    }
    // Include any drivers that have trips assigned today
    dateTrips.forEach(t => {
      if (t.driver && !list.includes(t.driver) && t.driver !== 'Khách') {
        list.push(t.driver);
      }
    });
    // Khách always at end
    if (!list.includes('Khách')) list.push('Khách');
    return list;
  }, [drivers, dateTrips]);

  // Quick direct Zalo Webhook Dispatch function
  const handleQuickZaloWebhook = async (driver?: string, showNotification = true) => {
    const webhookUrl = activeSettings?.zaloWebhookUrl;
    if (!webhookUrl || !webhookUrl.trim().startsWith('http')) {
      if (showNotification) {
        toast.error('Chưa cấu hình Zalo Webhook URL! Đang chuyển tới Cài Đặt...', {
          duration: 4000,
          icon: '⚙️'
        });
        if (onNavigateTab) {
          onNavigateTab('settings');
        } else {
          setZaloTargetDriver(driver);
          setShowZaloModal(true);
        }
      }
      return;
    }

    const targetDrivers = (!driver || driver === 'all')
      ? dynamicDrivers.filter(d => d !== 'Chưa xếp xe')
      : [driver];

    const relevantTrips = dateTrips.filter(t => 
      (!driver || driver === 'all') ? t.driver && t.driver !== 'Chưa xếp xe' : t.driver === driver
    );

    if (relevantTrips.length === 0) {
      if (showNotification) {
        toast.error(`Không có chuyến xe nào để gửi cho ${driver || 'ngày ' + selectedDate}!`);
      }
      return;
    }

    setIsSendingQuickZalo(true);
    let toastId: string | undefined;
    if (showNotification) {
      toastId = toast.loading(`Đang bắn lệnh điều xe ${driver && driver !== 'all' ? `cho ${driver}` : 'toàn đội'} qua Zalo Webhook...`);
    }

    try {
      const messageSections = targetDrivers.map(d => {
        return formatZaloDispatchMessage({
          trips: dateTrips,
          customers,
          helpers,
          driver: d,
          date: selectedDate,
          vehiclePlate: DEFAULT_VEHICLE_MAP[d] || 'Đội xe'
        });
      });

      const fullMessage = messageSections.join('\n\n==============================\n\n');

      const res = await sendZaloDispatchWebhook({
        webhookUrl: webhookUrl.trim(),
        secretToken: activeSettings?.zaloSecretToken,
        channelName: activeSettings?.zaloChannelName,
        messageText: fullMessage,
        driver: driver === 'all' ? undefined : driver,
        date: selectedDate,
        trips: relevantTrips
      });

      if (res.success) {
        if (showNotification && toastId) {
          toast.success(`Đã tự động bắn lệnh điều xe (${relevantTrips.length} chuyến) qua Zalo Webhook!`, {
            id: toastId,
            duration: 4000,
            icon: '🚀'
          });
        }
      } else {
        if (showNotification && toastId) {
          toast.error(`Gửi Zalo Webhook thất bại: ${res.error || 'Máy chủ không phản hồi'}`, {
            id: toastId,
            duration: 5000
          });
        }
      }
    } catch (err: any) {
      if (showNotification && toastId) {
        toast.error(`Lỗi gửi Webhook: ${err?.message || err}`, { id: toastId });
      }
    } finally {
      setIsSendingQuickZalo(false);
    }
  };

  // Toggle trip status (1-click cycle: Đang chờ -> Đang vận chuyển -> Đã hoàn thành -> Đang chờ)
  const handleToggleTripStatus = (tripId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setTrips(prev => prev.map(t => {
      if (t.id !== tripId) return t;
      const current = getTripStatus(t);
      const next: TripStatus = 
        current === 'Đang chờ' ? 'Đang vận chuyển' :
        current === 'Đang vận chuyển' ? 'Đã hoàn thành' : 'Đang chờ';

      toast.success(`Chuyến C${t.tripNumber}: ${next}`, {
        icon: next === 'Đang vận chuyển' ? '🚚' : next === 'Đã hoàn thành' ? '✅' : '⏳',
        duration: 2000
      });

      return { ...t, status: next };
    }));

    // Also update currently open detail popover if viewing this trip
    setDetailPopoverTrip(prev => {
      if (!prev || prev.id !== tripId) return prev;
      const current = getTripStatus(prev);
      const next: TripStatus = 
        current === 'Đang chờ' ? 'Đang vận chuyển' :
        current === 'Đang vận chuyển' ? 'Đã hoàn thành' : 'Đang chờ';
      return { ...prev, status: next };
    });
  };

  // Direct set status
  const handleSetTripStatus = (tripId: string, newStatus: TripStatus) => {
    setTrips(prev => prev.map(t => t.id === tripId ? { ...t, status: newStatus } : t));
    toast.success(`Đã cập nhật: ${newStatus}`, {
      icon: newStatus === 'Đang vận chuyển' ? '🚚' : newStatus === 'Đã hoàn thành' ? '✅' : '⏳',
      duration: 2000
    });
    setDetailPopoverTrip(prev => prev && prev.id === tripId ? { ...prev, status: newStatus } : prev);
    setSelectedTripForAction(prev => prev && prev.id === tripId ? { ...prev, status: newStatus } : prev);
  };

  // Group trips by driver
  const tripsByDriver = useMemo(() => {
    return dynamicDrivers.reduce((acc, driver) => {
      acc[driver] = filteredDateTrips
        .filter(t => (t.driver || "Chưa xếp xe") === driver)
        .sort((a, b) => a.tripNumber - b.tripNumber);
      return acc;
    }, {} as Record<string, Trip[]>);
  }, [dynamicDrivers, filteredDateTrips]);

  const displayedDrivers = useMemo(() => {
    let list = dynamicDrivers;
    if (filterDriver !== 'all') {
      list = list.filter(d => d === filterDriver);
    }
    if (showEmptyOnly) {
      list = list.filter(d => d === 'Chưa xếp xe' || (tripsByDriver[d] && tripsByDriver[d].length === 0));
    }
    return list;
  }, [dynamicDrivers, filterDriver, showEmptyOnly, tripsByDriver]);

  // Total daily stats
  const totalBagsToday = useMemo(() => dateTrips.reduce((sum, t) => sum + (Number(t.bags) || 0), 0), [dateTrips]);
  const activeDriversCount = useMemo(() => {
    return Object.entries(tripsByDriver).filter(([d, list]) => d !== 'Chưa xếp xe' && list.length > 0).length;
  }, [tripsByDriver]);

  // Daily KM and estimated fuel consumption
  const totalDailyKm = useMemo(() => {
    const custMap = new Map(customers.map(c => [c.id, Number(c.distanceKm) || 0]));
    return dateTrips.reduce((sum, t) => sum + ((custMap.get(t.customerId) || 0) * 2), 0);
  }, [dateTrips, customers]);

  const estimatedFuelLiters = useMemo(() => Math.round((totalDailyKm / 100) * 14.5), [totalDailyKm]);
  const estimatedFuelCostVnd = useMemo(() => estimatedFuelLiters * 21500, [estimatedFuelLiters]);

  // Drag and drop handlers
  const handleDragStart = (e: React.DragEvent, tripId: string) => {
    setDraggedTripId(tripId);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', tripId);
  };

  const handleDragOver = (e: React.DragEvent, driver: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverDriver !== driver) {
      setDragOverDriver(driver);
    }
  };

  const handleDrop = (e: React.DragEvent, targetDriver: string) => {
    e.preventDefault();
    setDragOverDriver(null);
    const tripId = e.dataTransfer.getData('text/plain') || draggedTripId;
    if (!tripId) return;

    const trip = trips.find(t => t.id === tripId);
    if (!trip) return;

    if (trip.driver === targetDriver) {
      setDraggedTripId(null);
      return;
    }

    const prevDriver = trip.driver || 'Chưa xếp xe';
    
    // Perform instant swap without blocking confirm
    setTrips(prev => prev.map(t => t.id === tripId ? { ...t, driver: targetDriver } : t));
    
    setAuditLogs(prev => [...prev, {
      id: Date.now().toString(),
      tripId: trip.id,
      action: 'UPDATE',
      timestamp: new Date().toISOString(),
      user: 'Admin',
      details: `Đổi xe chuyến C${trip.tripNumber}: ${prevDriver} -> ${targetDriver}`
    }]);

    toast.success(`Đã chuyển chuyến sang xe ${targetDriver}`, {
      duration: 3000,
      icon: '🚚'
    });
    setDraggedTripId(null);

    // If auto-send on dispatch is enabled, send direct webhook notification
    if (activeSettings?.autoSendZaloOnDispatch && activeSettings?.zaloWebhookUrl && targetDriver !== 'Chưa xếp xe') {
      setTimeout(() => {
        handleQuickZaloWebhook(targetDriver, false);
      }, 600);
    }
  };

  // Direct 1-click driver reassignment from trip card
  const handleDirectDriverChange = (tripId: string, newDriver: string) => {
    const trip = trips.find(t => t.id === tripId);
    if (!trip || trip.driver === newDriver) return;

    const prevDriver = trip.driver || 'Chưa xếp xe';
    setTrips(prev => prev.map(t => t.id === tripId ? { ...t, driver: newDriver } : t));

    setAuditLogs(prev => [...prev, {
      id: Date.now().toString(),
      tripId: trip.id,
      action: 'UPDATE',
      timestamp: new Date().toISOString(),
      user: 'Admin',
      details: `Đổi xe chuyến C${trip.tripNumber}: ${prevDriver} -> ${newDriver}`
    }]);

    toast.success(`Đã gán chuyến cho xe ${newDriver}`);

    // If auto-send on dispatch is enabled, send direct webhook notification
    if (activeSettings?.autoSendZaloOnDispatch && activeSettings?.zaloWebhookUrl && newDriver !== 'Chưa xếp xe') {
      setTimeout(() => {
        handleQuickZaloWebhook(newDriver, false);
      }, 600);
    }
  };

  // Open driver absence & reassign modal
  const openAbsenceModal = (sourceDriver: string) => {
    const otherDrivers = dynamicDrivers.filter(d => d !== sourceDriver && d !== 'Chưa xếp xe');
    setAbsenceModal({
      isOpen: true,
      sourceDriver,
      targetDriver: otherDrivers[0] || 'Thắng',
      actionType: 'transfer_all'
    });
  };

  // Execute Driver Absence / Swap Action
  const handleExecuteAbsenceAction = () => {
    const { sourceDriver, targetDriver, actionType } = absenceModal;
    const sourceTrips = tripsByDriver[sourceDriver] || [];

    if (sourceTrips.length === 0 && actionType !== 'swap') {
      toast.error(`Xe ${sourceDriver} hiện không có chuyến nào để chuyển.`);
      return;
    }

    if (actionType === 'transfer_all') {
      // Transfer ALL trips of sourceDriver to targetDriver
      setTrips(prev => prev.map(t => {
        if (t.date === selectedDate && (t.driver || 'Chưa xếp xe') === sourceDriver) {
          return { ...t, driver: targetDriver };
        }
        return t;
      }));
      toast.success(`Đã chuyển toàn bộ ${sourceTrips.length} chuyến của ${sourceDriver} sang xe ${targetDriver}!`);
    } else if (actionType === 'swap') {
      // Swap trips between sourceDriver and targetDriver
      setTrips(prev => prev.map(t => {
        if (t.date === selectedDate) {
          const currentD = t.driver || 'Chưa xếp xe';
          if (currentD === sourceDriver) return { ...t, driver: targetDriver };
          if (currentD === targetDriver) return { ...t, driver: sourceDriver };
        }
        return t;
      }));
      toast.success(`Đã hoán đổi toàn bộ lịch giữa xe ${sourceDriver} và xe ${targetDriver}!`);
    } else if (actionType === 'distribute_evenly') {
      // Distribute sourceDriver's trips evenly among active fleet drivers
      const eligibleDrivers = dynamicDrivers.filter(d => d !== sourceDriver && d !== 'Chưa xếp xe' && d !== 'Khách');
      if (eligibleDrivers.length === 0) {
        toast.error('Không tìm thấy tài xế khác để phân chia.');
        return;
      }

      // Sort eligible drivers by their current bag load asc
      const sortedEligible = [...eligibleDrivers].sort((a, b) => {
        const bagsA = (tripsByDriver[a] || []).reduce((sum, t) => sum + (Number(t.bags) || 0), 0);
        const bagsB = (tripsByDriver[b] || []).reduce((sum, t) => sum + (Number(t.bags) || 0), 0);
        return bagsA - bagsB;
      });

      const updatedTrips = [...trips];
      let assignedIndex = 0;

      for (let i = 0; i < updatedTrips.length; i++) {
        const t = updatedTrips[i];
        if (t.date === selectedDate && (t.driver || 'Chưa xếp xe') === sourceDriver) {
          const assignedDriver = sortedEligible[assignedIndex % sortedEligible.length];
          updatedTrips[i] = { ...t, driver: assignedDriver };
          assignedIndex++;
        }
      }

      setTrips(updatedTrips);
      toast.success(`Đã chia đều ${sourceTrips.length} chuyến của ${sourceDriver} cho các xe đang rảnh!`);
    }

    setAbsenceModal(prev => ({ ...prev, isOpen: false }));
  };

  // AI Suggest Replacement for absent driver
  const handleAISuggestReplacement = async (missingDriver: string) => {
    setIsSuggesting(missingDriver);
    try {
      const response = await fetch('/api/ai/suggest-replacement', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          missingDriver,
          dateTrips,
          allDrivers: dynamicDrivers
        })
      });
      const data = await response.json();
      if (data.suggestedDriver) {
        setAiReplaceConfirm({
          missingDriver,
          suggestedDriver: data.suggestedDriver,
          reason: data.reason || 'Phù hợp tải trọng và lịch trình trong ngày.'
        });
      } else {
        toast.error('AI không tìm thấy gợi ý phù hợp.');
      }
    } catch (e) {
      toast.error('Lỗi kết nối AI. Vui lòng thử lại sau.');
    } finally {
      setIsSuggesting(null);
    }
  };

  // Toggle Transfer bo
  const toggleTransfer = (trip: Trip) => {
    const isNowTransfer = !trip.isTransfer;
    setTrips(prev => prev.map(t => t.id === trip.id ? { 
      ...t, 
      isTransfer: isNowTransfer,
      transferDriver: isNowTransfer ? trip.transferDriver : undefined
    } : t));
    toast.success(isNowTransfer ? 'Đã bật chế độ Tăng bo' : 'Đã tắt Tăng bo');
  };

  const handleAssignExternalDispatch = (
    tripId: string,
    info: ExternalDispatchInfo,
    opts?: { printAfterSave?: boolean }
  ) => {
    let updatedTripSnapshot: Trip | null = null;
    setTrips(prev =>
      prev.map(t => {
        if (t.id !== tripId) return t;
        const next: Trip = {
          ...t,
          driver: 'Khách',
          vehicle: info.vehiclePlate || 'Xe Ngoài',
          externalDispatch: info
        };
        updatedTripSnapshot = next;
        return next;
      })
    );

    toast.success(`Đã chốt Xe Ngoài: ${info.providerName}${info.vehiclePlate ? ` (${info.vehiclePlate})` : ''}`);
    setAuditLogs(prev => [
      {
        id: crypto.randomUUID(),
        tripId,
        action: 'UPDATE',
        timestamp: new Date().toISOString(),
        user: 'Người dùng',
        details: `Điều phối Xe Ngoài (${info.providerName}${info.vehiclePlate ? ` - ${info.vehiclePlate}` : ''}${info.costVnd ? ` - ${info.costVnd.toLocaleString('vi-VN')}đ` : ''})`
      },
      ...prev
    ]);

    if (opts?.printAfterSave && updatedTripSnapshot) {
      printDispatchOrders([updatedTripSnapshot], customers, helpers, vehicles || [], { paperSize: 'A5' });
    }
  };

  // Excel fast import
  const handleExcelImport = () => {
    if (!excelData.trim()) {
      toast.error('Vui lòng dán dữ liệu Excel');
      return;
    }
    try {
      const rows = excelData.trim().split('\n').map(r => r.split('\t'));
      const newTrips: Trip[] = rows.map((row, idx) => {
        const potentialDriver = DRIVERS.find(d => row.some(cell => cell.includes(d))) || "Chưa xếp xe";
        const bagsCell = row.find(cell => !isNaN(parseInt(cell)) && parseInt(cell) > 0);
        const bags = bagsCell ? parseInt(bagsCell) : 0;
        let cName = row.find(c => c !== potentialDriver && c !== bagsCell && c.trim().length > 2) || 'Khách Hàng (Tự nhập)';
        
        return {
          id: `trip-excel-${Date.now()}-${idx}`,
          tripNumber: 1,
          date: selectedDate,
          time: '08:00',
          customerId: '',
          customerName: cName,
          driver: potentialDriver,
          bags: bags,
          unitType: 'bao25',
          notes: 'Nhập từ Excel',
          isTransfer: false,
          createdAt: new Date().toISOString()
        };
      });
      
      setTrips(prev => [...prev, ...newTrips]);
      toast.success(`Đã nhập thành công ${newTrips.length} chuyến xe!`);
      setShowExcelModal(false);
      setExcelData('');
    } catch(e) {
      toast.error('Lỗi khi xử lý dữ liệu Excel. Vui lòng kiểm tra lại định dạng.');
    }
  };

  const handleExportTodayExcel = () => {
    try {
      if (dateTrips.length === 0) {
        toast.error(`Không có chuyến xe nào trong ngày ${selectedDate} để xuất Excel.`);
        return;
      }
      exportTripsToExcel(dateTrips, customers, helpers, {
        filename: `Lich_Dieu_Xe_${selectedDate}.xlsx`,
        sheetName: `Dieu_Xe_${selectedDate}`
      });
      toast.success(`Đã xuất ${dateTrips.length} chuyến xe ngày ${selectedDate} ra file Excel (.xlsx)!`);
    } catch (err: any) {
      toast.error(err.message || 'Lỗi khi xuất file Excel');
    }
  };

  const handleExportTodayCSV = () => {
    try {
      if (dateTrips.length === 0) {
        toast.error(`Không có chuyến xe nào trong ngày ${selectedDate} để xuất CSV.`);
        return;
      }
      exportTripsToCSV(dateTrips, customers, helpers, {
        filename: `Lich_Dieu_Xe_${selectedDate}.csv`
      });
      toast.success(`Đã xuất ${dateTrips.length} chuyến xe ngày ${selectedDate} ra file CSV (UTF-8)!`);
    } catch (err: any) {
      toast.error(err.message || 'Lỗi khi xuất file CSV');
    }
  };

  return (
    <div className={isFocusFullscreen 
      ? "fixed inset-0 z-50 bg-slate-100 dark:bg-slate-900 p-2 sm:p-3 overflow-hidden flex flex-col h-screen w-screen space-y-2" 
      : "space-y-3"}>
      {/* Top Controls Bar - Consolidated Sleek Row 1 */}
      <div className="bg-white dark:bg-slate-800 p-2.5 sm:p-3 rounded-xl shadow-xs border border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary-50 dark:bg-primary-950/60 border border-primary-200 dark:border-primary-800 flex items-center justify-center text-primary-600 dark:text-primary-400 shrink-0 shadow-2xs">
              <Move size={16} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xs sm:text-sm font-black uppercase text-slate-800 dark:text-slate-100 tracking-tight leading-none">
                  ĐIỀU PHỐI & XẾP XE
                </h1>
                {isFocusFullscreen && (
                  <span className="px-1.5 py-0.5 rounded text-[9px] font-black bg-primary-100 text-primary-800 dark:bg-primary-900/60 dark:text-primary-300">
                    TOÀN MÀN HÌNH
                  </span>
                )}
              </div>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">
                <b className="text-slate-800 dark:text-slate-200">{dateTrips.length}</b> chuyến • <b className="text-slate-800 dark:text-slate-200">{totalBagsToday.toLocaleString()}</b> bao • <b className="text-slate-800 dark:text-slate-200">{activeDriversCount}</b> xe chạy
              </p>
            </div>
          </div>

          {/* View Mode Switcher */}
          <div className="flex items-center bg-slate-100 dark:bg-slate-700/60 p-0.5 rounded-lg border border-slate-200 dark:border-slate-600 text-xs font-bold">
            <button
              onClick={() => {
                setViewMode('matrix');
                localStorage.setItem('dispatch_view_mode', 'matrix');
              }}
              className={`px-2.5 py-1 rounded-md flex items-center gap-1.5 transition-all text-[11px] cursor-pointer ${
                viewMode === 'matrix'
                  ? 'bg-white dark:bg-slate-800 text-primary-700 dark:text-primary-300 shadow-xs font-black'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
              }`}
              title="Ma trận 1 khung hình: Tối ưu cho Mobile và Tablet"
            >
              <Table size={12} className={viewMode === 'matrix' ? 'text-primary-600' : ''} />
              <span>1 Khung Hình</span>
            </button>
            <button
              onClick={() => {
                setViewMode('fit_screen');
                localStorage.setItem('dispatch_view_mode', 'fit_screen');
              }}
              className={`px-2.5 py-1 rounded-md flex items-center gap-1.5 transition-all text-[11px] cursor-pointer ${
                viewMode === 'fit_screen'
                  ? 'bg-white dark:bg-slate-800 text-primary-700 dark:text-primary-300 shadow-xs font-black'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
              }`}
              title="Lưới thẻ toàn cảnh theo từng tài xế"
            >
              <LayoutGrid size={12} />
              <span className="hidden sm:inline">Lưới Thẻ</span>
            </button>
            <button
              onClick={() => {
                setViewMode('kanban');
                localStorage.setItem('dispatch_view_mode', 'kanban');
              }}
              className={`px-2.5 py-1 rounded-md flex items-center gap-1.5 transition-all text-[11px] cursor-pointer ${
                viewMode === 'kanban'
                  ? 'bg-white dark:bg-slate-800 text-primary-700 dark:text-primary-300 shadow-xs font-black'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
              }`}
              title="Xem theo dạng cột Kanban kéo thả truyền thống"
            >
              <Maximize2 size={12} />
              <span className="hidden sm:inline">Cột Kéo Thả</span>
            </button>
            <button
              onClick={() => setIsFocusFullscreen(prev => !prev)}
              className={`ml-0.5 p-1 rounded-md transition-colors cursor-pointer ${
                isFocusFullscreen 
                  ? 'bg-primary-600 text-white shadow-xs' 
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
              }`}
              title={isFocusFullscreen ? 'Thu nhỏ' : 'Toàn màn hình'}
            >
              {isFocusFullscreen ? <Minimize size={12} /> : <Maximize size={12} />}
            </button>
          </div>
        </div>

        {/* Right: Unified Date Navigator & Tools Dropdown Menu */}
        <div className="flex items-center gap-2 flex-wrap ml-auto">
          {/* Estimated Fuel Liter */}
          {estimatedFuelLiters > 0 && (
            <div className="hidden xl:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-bold">
              <Fuel size={12} className="text-amber-600" />
              <span>~{estimatedFuelLiters}L</span>
            </div>
          )}

          {/* Single Unified Date Navigator */}
          <div className="flex items-center bg-slate-50 dark:bg-slate-700/60 p-0.5 rounded-lg border border-slate-200 dark:border-slate-600 text-xs">
            <button 
              type="button"
              onClick={() => {
                const d = new Date(selectedDate); d.setDate(d.getDate() - 1);
                setSelectedDate(getLocalDateString(d));
              }} 
              className="px-2 py-1 font-bold text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 rounded transition-colors text-[11px] cursor-pointer"
              title="Lùi 1 ngày"
            >
              Hôm qua
            </button>
            <input 
              type="date" 
              value={selectedDate}
              onChange={e => setSelectedDate(e.target.value)}
              className="bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 font-bold border border-slate-200 dark:border-slate-600 outline-none rounded px-2 py-0.5 cursor-pointer text-xs focus:ring-1 focus:ring-primary-500"
            />
            <button 
              type="button"
              onClick={() => {
                const d = new Date(selectedDate); d.setDate(d.getDate() + 1);
                setSelectedDate(getLocalDateString(d));
              }} 
              className="px-2 py-1 font-bold text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 rounded transition-colors text-[11px] cursor-pointer"
              title="Tiến 1 ngày"
            >
              Ngày mai
            </button>
            <button
              type="button"
              onClick={() => setSelectedDate(todayDate)}
              className={`ml-1 px-2 py-1 rounded font-bold text-[11px] transition-all cursor-pointer flex items-center gap-1 ${
                selectedDate === todayDate
                  ? 'bg-primary-600 text-white shadow-2xs'
                  : 'text-primary-700 dark:text-primary-300 hover:bg-primary-50 dark:hover:bg-primary-950/40'
              }`}
              title="Chuyển nhanh về hôm nay"
            >
              {selectedDate === todayDate && <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />}
              <span>Hôm nay</span>
            </button>
          </div>

          {/* Action & Export Tools Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowToolsDropdown(prev => !prev)}
              className="flex items-center gap-1.5 text-xs font-bold text-white bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 px-3 py-1.5 rounded-xl shadow-xs transition-colors cursor-pointer"
              title="Mở menu các chức năng xuất file, Zalo, AI ghép chuyến và kiểm tra xe"
            >
              <Sparkles size={13} className="text-amber-400" />
              <span>Thao Tác & Xuất File</span>
              <ChevronDown size={13} className={`transition-transform duration-200 ${showToolsDropdown ? 'rotate-180' : ''}`} />
            </button>

            {showToolsDropdown && (
              <>
                <div 
                  className="fixed inset-0 z-40" 
                  onClick={() => setShowToolsDropdown(false)} 
                />
                <div className="absolute right-0 mt-1.5 w-64 max-w-[calc(100vw-32px)] bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-200 dark:border-slate-700 py-1.5 z-50 text-xs animate-in fade-in slide-in-from-top-2">
                  {/* Nhóm 1: Xuất File */}
                  <div className="px-3 py-1 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider border-b border-slate-100 dark:border-slate-700/60">
                    Xuất Báo Cáo
                  </div>
                  <button
                    onClick={() => { setShowToolsDropdown(false); handleExportTodayExcel(); }}
                    className="w-full text-left px-3 py-2 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-slate-700 dark:text-slate-200 hover:text-emerald-700 flex items-center gap-2 font-medium cursor-pointer"
                  >
                    <FileSpreadsheet size={14} className="text-emerald-600" />
                    <span>Xuất Excel (.xlsx)</span>
                  </button>
                  <button
                    onClick={() => { setShowToolsDropdown(false); handleExportTodayCSV(); }}
                    className="w-full text-left px-3 py-2 hover:bg-teal-50 dark:hover:bg-teal-950/40 text-slate-700 dark:text-slate-200 hover:text-teal-700 flex items-center gap-2 font-medium cursor-pointer"
                  >
                    <Download size={14} className="text-teal-600" />
                    <span>Xuất CSV (.csv)</span>
                  </button>
                  <button
                    onClick={() => { setShowToolsDropdown(false); setShowPdfModal(true); }}
                    className="w-full text-left px-3 py-2 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-slate-700 dark:text-slate-200 hover:text-rose-700 flex items-center gap-2 font-medium cursor-pointer"
                  >
                    <FileText size={14} className="text-rose-600" />
                    <span>Xuất Báo Cáo PDF (In / Zalo)</span>
                  </button>

                  {/* Nhóm 2: Điều Phối & Zalo */}
                  <div className="px-3 py-1 mt-1 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider border-t border-b border-slate-100 dark:border-slate-700/60">
                    Điều Phối & Zalo
                  </div>
                  <button
                    onClick={() => { setShowToolsDropdown(false); setShowSmartCluster(true); }}
                    className="w-full text-left px-3 py-2 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 text-slate-700 dark:text-slate-200 hover:text-indigo-700 flex items-center gap-2 font-medium cursor-pointer"
                  >
                    <Sparkles size={14} className="text-indigo-600" />
                    <span>Ghép Chuyến Thông Minh (AI)</span>
                  </button>
                  <button
                    onClick={() => { setShowToolsDropdown(false); setZaloTargetDriver('all'); setShowZaloModal(true); }}
                    className="w-full text-left px-3 py-2 hover:bg-blue-50 dark:hover:bg-blue-950/40 text-slate-700 dark:text-slate-200 hover:text-blue-700 flex items-center gap-2 font-medium cursor-pointer"
                  >
                    <MessageSquare size={14} className="text-blue-600" />
                    <span>Xem & Soạn Lệnh Zalo</span>
                  </button>
                  <button
                    onClick={() => { setShowToolsDropdown(false); handleQuickZaloWebhook('all'); }}
                    disabled={isSendingQuickZalo}
                    className="w-full text-left px-3 py-2 hover:bg-blue-50 dark:hover:bg-blue-950/40 text-slate-700 dark:text-slate-200 hover:text-blue-700 flex items-center gap-2 font-medium cursor-pointer disabled:opacity-50"
                  >
                    {isSendingQuickZalo ? <Loader2 size={14} className="animate-spin text-blue-600" /> : <Webhook size={14} className="text-blue-600" />}
                    <span>{isSendingQuickZalo ? 'Đang gửi...' : 'Bắn Zalo Webhook Ngay'}</span>
                  </button>

                  {/* Nhóm 3: Công Cụ Khác */}
                  <div className="px-3 py-1 mt-1 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider border-t border-b border-slate-100 dark:border-slate-700/60">
                    Công Cụ Khác
                  </div>
                  <button
                    onClick={() => { setShowToolsDropdown(false); setShowExcelModal(true); }}
                    className="w-full text-left px-3 py-2 hover:bg-slate-100 dark:hover:bg-slate-700/60 text-slate-700 dark:text-slate-200 flex items-center gap-2 font-medium cursor-pointer"
                  >
                    <ClipboardPaste size={14} className="text-emerald-600" />
                    <span>Dán Dữ Liệu Excel</span>
                  </button>
                  <button
                    onClick={() => {
                      setShowToolsDropdown(false);
                      setInspectionTargetPlate(vehicles[0]?.plate);
                      setIsInspectionModalOpen(true);
                    }}
                    className="w-full text-left px-3 py-2 hover:bg-slate-100 dark:hover:bg-slate-700/60 text-slate-700 dark:text-slate-200 flex items-center justify-between font-medium cursor-pointer"
                  >
                    <div className="flex items-center gap-2">
                      <ClipboardCheck size={14} className="text-primary-600" />
                      <span>Kiểm Tra Kỹ Thuật Xe</span>
                    </div>
                    {activeInspectionDefects.length > 0 && (
                      <span className="px-1.5 py-0.2 rounded-full text-[9px] font-black bg-rose-600 text-white animate-pulse">
                        {activeInspectionDefects.length} hỏng
                      </span>
                    )}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* ACTIVE DAILY INSPECTION DEFECT BANNER */}
      {activeInspectionDefects.length > 0 && (
        <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 rounded-lg p-3 text-xs shadow-xs animate-fade-in flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-rose-600 text-white shrink-0">
              <AlertTriangle size={15} />
            </div>
            <div>
              <span className="font-extrabold text-rose-800 dark:text-rose-200 uppercase">
                Cảnh Báo Kỹ Thuật Xe ({activeInspectionDefects.length} xe có báo hỏng):
              </span>
              <span className="text-rose-700 dark:text-rose-300 ml-1.5 font-medium">
                {activeInspectionDefects.map(i => `Xe ${i.vehiclePlate} (${i.driverName || 'Tài xế'}): ${i.defectsSummary || 'Có hạng mục hỏng'}`).join(' • ')}
              </span>
            </div>
          </div>
          <button
            onClick={() => {
              setInspectionTargetPlate(activeInspectionDefects[0].vehiclePlate);
              setIsInspectionModalOpen(true);
            }}
            className="text-[11px] font-bold text-white bg-rose-600 hover:bg-rose-700 px-3 py-1.5 rounded-lg shadow-2xs transition-colors shrink-0 cursor-pointer"
          >
            Mở Biên Bản Kiểm Tra
          </button>
        </div>
      )}

      {/* AI WEEKLY STRATEGY BANNER (REQUEST 6) */}
      {activeWeeklyPlan && activeWeeklyPlan.plan && activeWeeklyPlan.plan.length > 0 && (
        <div className="bg-gradient-to-r from-primary-50 via-indigo-50 to-white border border-primary-200 rounded-lg p-3 text-xs shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles size={16} className="text-primary-600 shrink-0" />
              <div>
                <span className="font-bold text-slate-800 uppercase">
                  Gợi Ý Điều Phối Cân Bằng Của AI ({activeWeeklyPlan.periodLabel}):
                </span>
                <span className="text-[11px] text-slate-600 ml-1.5 hidden md:inline">
                  Đã tự động tính toán khối lượng để cân bằng giữa các tài xế và lơ xe.
                </span>
              </div>
            </div>
            <button
              onClick={() => setShowPlanBanner(prev => !prev)}
              className="text-[10px] font-bold text-primary-700 hover:bg-white px-2 py-1 rounded border border-primary-200 transition-colors"
            >
              {showPlanBanner ? 'Thu gọn' : 'Xem chi tiết'}
            </button>
          </div>

          {showPlanBanner && (
            <div className="mt-2.5 pt-2 border-t border-primary-200/50 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2">
              {activeWeeklyPlan.plan.map((item, idx) => (
                <div key={idx} className="bg-white/80 border border-slate-200 rounded p-2 text-[11px]">
                  <div className="flex items-center justify-between font-bold text-slate-800 mb-0.5">
                    <span>Xe {item.driver}</span>
                    <span className={`text-[9px] px-1.5 py-0.2 rounded font-bold ${
                      item.loadAdjustment.includes('Giảm') ? 'bg-amber-100 text-amber-800' :
                      item.loadAdjustment.includes('Tăng') ? 'bg-blue-100 text-blue-800' :
                      'bg-emerald-100 text-emerald-800'
                    }`}>
                      {item.loadAdjustment}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-500 truncate" title={item.strategyNote}>
                    {item.strategyNote}
                  </div>
                  {item.recommendedHelpers && item.recommendedHelpers.length > 0 && (
                    <div className="text-[9px] text-primary-600 font-semibold mt-1">
                      Ưu tiên ghép lơ: {item.recommendedHelpers.join(', ')}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* QUICK FILTER BAR - Consolidated Sleek Row 2 (Status & Drivers) */}
      <div className="bg-white dark:bg-slate-800 p-2 sm:p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-2xs flex flex-wrap items-center justify-between gap-2.5">
        {/* Left Side: Status Chips + Driver Chips in Single Unified Flow */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar flex-1 min-w-0 py-0.5">
          {/* Status Filter Section */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setFilterStatus('all')}
              className={`px-2 py-0.5 rounded-lg text-xs font-bold shrink-0 transition-all flex items-center gap-1 cursor-pointer ${
                filterStatus === 'all'
                  ? 'bg-slate-800 text-white dark:bg-slate-100 dark:text-slate-900 shadow-xs'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
              }`}
            >
              <span>Tất cả</span>
              <span className={`text-[10px] px-1 py-0.2 rounded font-mono ${
                filterStatus === 'all' ? 'bg-slate-700 text-slate-200 dark:bg-slate-300 dark:text-slate-800' : 'bg-slate-200 dark:bg-slate-600 text-slate-600 dark:text-slate-300'
              }`}>
                {dateTrips.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setFilterStatus(filterStatus === 'Đang chờ' ? 'all' : 'Đang chờ')}
              className={`px-2 py-0.5 rounded-lg text-xs font-bold shrink-0 transition-all flex items-center gap-1 border cursor-pointer ${
                filterStatus === 'Đang chờ'
                  ? 'bg-amber-500 text-white border-amber-600 shadow-xs ring-2 ring-amber-400/20'
                  : 'bg-amber-50/70 text-amber-800 border-amber-300 hover:bg-amber-100 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800'
              }`}
              title="Lọc các chuyến đang chờ bốc hàng"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
              <span>Chờ</span>
              <span className="text-[10px] font-mono font-bold">
                {statusCounts['Đang chờ']}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setFilterStatus(filterStatus === 'Đang vận chuyển' ? 'all' : 'Đang vận chuyển')}
              className={`px-2 py-0.5 rounded-lg text-xs font-bold shrink-0 transition-all flex items-center gap-1 border cursor-pointer ${
                filterStatus === 'Đang vận chuyển'
                  ? 'bg-blue-600 text-white border-blue-700 shadow-xs ring-2 ring-blue-400/20'
                  : 'bg-blue-50/70 text-blue-800 border-blue-300 hover:bg-blue-100 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800'
              }`}
              title="Lọc các chuyến đang chạy trên đường"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />
              <span>Chạy</span>
              <span className="text-[10px] font-mono font-bold">
                {statusCounts['Đang vận chuyển']}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setFilterStatus(filterStatus === 'Đã hoàn thành' ? 'all' : 'Đã hoàn thành')}
              className={`px-2 py-0.5 rounded-lg text-xs font-bold shrink-0 transition-all flex items-center gap-1 border cursor-pointer ${
                filterStatus === 'Đã hoàn thành'
                  ? 'bg-emerald-600 text-white border-emerald-700 shadow-xs ring-2 ring-emerald-400/20'
                  : 'bg-emerald-50/70 text-emerald-800 border-emerald-300 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
              }`}
              title="Lọc các chuyến đã giao xong"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              <span>Xong</span>
              <span className="text-[10px] font-mono font-bold">
                {statusCounts['Đã hoàn thành']}
              </span>
            </button>
          </div>

          {/* Divider */}
          <div className="h-4 w-px bg-slate-200 dark:bg-slate-700 shrink-0 mx-0.5" />

          {/* Driver Filters (Horizontal scroll) */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setFilterDriver('all')}
              className={`px-2 py-0.5 rounded-lg text-xs font-bold shrink-0 transition-all flex items-center gap-1 cursor-pointer ${
                filterDriver === 'all'
                  ? 'bg-slate-800 text-white dark:bg-slate-100 dark:text-slate-900 shadow-xs'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300'
              }`}
            >
              <Truck size={12} className="text-primary-500" />
              <span>Tất cả xe</span>
              <span className={`text-[10px] px-1 py-0.2 rounded font-mono ${
                filterDriver === 'all' 
                  ? 'bg-slate-700 text-slate-200 dark:bg-slate-300 dark:text-slate-800' 
                  : 'bg-slate-200 dark:bg-slate-600 text-slate-600 dark:text-slate-300'
              }`}>
                {filteredDateTrips.length}c
              </span>
            </button>

            {dynamicDrivers.map(d => {
              const tripsCount = (tripsByDriver[d] || []).length;
              const bagsCount = (tripsByDriver[d] || []).reduce((s, t) => s + (Number(t.bags) || 0), 0);
              const isSelected = filterDriver === d;
              const isUnassigned = d === 'Chưa xếp xe';

              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => setFilterDriver(isSelected ? 'all' : d)}
                  className={`px-2 py-0.5 rounded-lg text-xs font-bold shrink-0 transition-all flex items-center gap-1 border cursor-pointer ${
                    isSelected
                      ? 'bg-primary-600 text-white border-primary-600 shadow-xs ring-2 ring-primary-500/20'
                      : isUnassigned
                      ? 'bg-orange-50 text-orange-800 border-orange-200 hover:bg-orange-100 dark:bg-orange-950/30 dark:border-orange-900 dark:text-orange-300'
                      : tripsCount > 0
                      ? 'bg-white border-slate-200 text-slate-800 hover:border-primary-300 hover:bg-primary-50/30 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-200'
                      : 'bg-slate-50 border-slate-200 text-slate-400 hover:bg-slate-100 dark:bg-slate-800/40 dark:border-slate-700 dark:text-slate-500'
                  }`}
                  title={`Lọc xem xe/tài xế ${d} (${tripsCount} chuyến, ${bagsCount} bao)`}
                >
                  <span>{d}</span>
                  <span className={`text-[10px] px-1 py-0.2 rounded font-mono ${
                    isSelected
                      ? 'bg-primary-700 text-white'
                      : tripsCount > 0
                      ? 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold'
                      : 'bg-slate-100 dark:bg-slate-700 text-slate-400'
                  }`}>
                    {tripsCount}c{bagsCount > 0 ? ` • ${bagsCount}b` : ''}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Side: Reset Filters (Visible when active) */}
        {(filterDriver !== 'all' || filterStatus !== 'all') && (
          <button
            type="button"
            onClick={() => {
              setFilterDriver('all');
              setFilterStatus('all');
            }}
            className="text-[11px] font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 px-2 py-1 rounded-lg border border-rose-200 dark:border-rose-900/60 flex items-center gap-1 transition-colors cursor-pointer shrink-0 ml-auto"
            title="Bỏ lọc tài xế và trạng thái"
          >
            <RotateCcw size={11} />
            <span>Bỏ lọc</span>
          </button>
        )}
      </div>

      {/* VIEW MODE 1: MATRIX VIEW (1 KHUNG HÌNH TOÀN CẢNH CHO MOBILE & TABLET - THẤY HẾT XE VÀ CHUYẾN TRONG 1 MÀN HÌNH) */}
      {viewMode === 'matrix' ? (
        <div className="flex-1 min-h-0 flex flex-col space-y-2">
          {/* Quick status bar */}
          <div className="flex items-center justify-between px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800/80 rounded-lg border border-slate-200 dark:border-slate-700 text-xs">
            <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200 font-medium text-[11px]">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span className="font-bold">Ma Trận 1 Khung Hình Toàn Cảnh:</span>
              <span className="text-slate-500 dark:text-slate-400">
                {displayedDrivers.length} xe ({activeDriversCount} có lịch, {dateTrips.length} chuyến)
              </span>
            </div>
            <div className="flex items-center gap-2">
              <label className="flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-400 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={showEmptyOnly}
                  onChange={(e) => setShowEmptyOnly(e.target.checked)}
                  className="rounded text-primary-600 w-3.5 h-3.5"
                />
                <span>Chỉ hiện xe trống</span>
              </label>
            </div>
          </div>

          {/* MOBILE MATRIX LAYOUT: ULTRA-COMPACT 1-FRAME STRIP (Dưới 640px) */}
          <div className="block sm:hidden flex-1 overflow-y-auto space-y-1.5 pr-0.5">
            {displayedDrivers.map(driver => {
              const driverTrips = tripsByDriver[driver] || [];
              const driverTotalBags = driverTrips.reduce((s, t) => s + (Number(t.bags) || 0), 0);
              const isUnassigned = driver === 'Chưa xếp xe';
              const isDragTarget = dragOverDriver === driver;

              return (
                <div
                  key={driver}
                  onDragOver={(e) => handleDragOver(e, driver)}
                  onDrop={(e) => handleDrop(e, driver)}
                  className={`rounded-lg border p-1.5 flex items-center justify-between gap-1.5 transition-all bg-white dark:bg-slate-800 shadow-2xs ${
                    isDragTarget
                      ? 'border-primary-500 ring-2 ring-primary-500/20 bg-primary-50/30'
                      : isUnassigned
                      ? 'border-orange-200 bg-orange-50/40 dark:bg-orange-950/20 dark:border-orange-900/50'
                      : 'border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {/* Left: Driver Tag & Bags */}
                  <div 
                    onClick={() => !isUnassigned && openAbsenceModal(driver)}
                    className="flex items-center gap-1 shrink-0 cursor-pointer"
                    title={isUnassigned ? 'Chưa xếp xe' : `Bấm để đổi ca xe ${driver}`}
                  >
                    <Truck size={13} className={isUnassigned ? 'text-orange-500' : 'text-primary-600'} />
                    <span className={`text-[11px] font-bold truncate max-w-[62px] ${
                      isUnassigned ? 'text-orange-700 dark:text-orange-400' : 'text-slate-800 dark:text-slate-200'
                    }`}>
                      {driver}
                    </span>
                    <span className={`text-[9px] font-mono font-bold px-1 py-0.2 rounded border ${
                      driverTotalBags > 0
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                        : 'bg-slate-100 text-slate-500 border-slate-200 dark:bg-slate-700 dark:text-slate-400 dark:border-slate-600'
                    }`}>
                      {driverTotalBags}b
                    </span>
                  </div>

                  {/* Right: Touch-friendly Trip Pills */}
                  <div className="flex-1 flex items-center gap-1 overflow-x-auto no-scrollbar justify-end">
                    {driverTrips.length > 0 ? (
                      driverTrips.map(trip => {
                        let pressTimer: NodeJS.Timeout | null = null;
                        let isPressLong = false;
                        const tripStatus = getTripStatus(trip);

                        return (
                          <div key={trip.id} className="inline-flex items-center shrink-0">
                            <button
                              onClick={() => {
                                if (isPressLong) return;
                                setSelectedTripForAction(trip);
                              }}
                              onTouchStart={() => {
                                isPressLong = false;
                                pressTimer = setTimeout(() => {
                                  isPressLong = true;
                                  try { if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(40); } catch {}
                                  setDetailPopoverTrip(trip);
                                }, 450);
                              }}
                              onTouchEnd={() => { if (pressTimer) clearTimeout(pressTimer); }}
                              onTouchMove={() => { if (pressTimer) clearTimeout(pressTimer); }}
                              onMouseDown={() => {
                                isPressLong = false;
                                pressTimer = setTimeout(() => {
                                  isPressLong = true;
                                  setDetailPopoverTrip(trip);
                                }, 450);
                              }}
                              onMouseUp={() => { if (pressTimer) clearTimeout(pressTimer); }}
                              onMouseLeave={() => { if (pressTimer) clearTimeout(pressTimer); }}
                              className={`px-1.5 py-1 rounded-l-md text-[10px] font-bold border-y border-l flex items-center gap-1 shadow-2xs active:scale-95 transition-transform select-none ${
                                trip.tripNumber === 1
                                  ? 'bg-blue-50 text-blue-900 border-blue-200 dark:bg-blue-950/60 dark:text-blue-200 dark:border-blue-800'
                                  : trip.tripNumber === 2
                                  ? 'bg-emerald-50 text-emerald-900 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-800'
                                  : trip.tripNumber === 3
                                  ? 'bg-amber-50 text-amber-900 border-amber-200 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-800'
                                  : 'bg-purple-50 text-purple-900 border-purple-200 dark:bg-purple-950/60 dark:text-purple-200 dark:border-purple-800'
                              }`}
                              title={`C${trip.tripNumber}: ${trip.customerName || 'KH'} • ${tripStatus} (${trip.bags} bao)`}
                            >
                              {/* Visual Status Indicator: Dot that can be tapped to toggle status */}
                              <span
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleToggleTripStatus(trip.id, e);
                                }}
                                className={`w-2 h-2 rounded-full shrink-0 mr-0.5 cursor-pointer ${
                                  tripStatus === 'Đang chờ'
                                    ? 'bg-amber-400 border border-amber-500 shadow-2xs'
                                    : tripStatus === 'Đang vận chuyển'
                                    ? 'bg-blue-500 animate-pulse ring-2 ring-blue-400/40 shadow-2xs'
                                    : 'bg-emerald-500 border border-emerald-600 shadow-2xs'
                                }`}
                                title={`Trạng thái: ${tripStatus} (Chạm để đổi)`}
                              />
                              <span className="font-black text-[9px] opacity-80">C{trip.tripNumber}</span>
                              <span>{trip.bags}b</span>
                              <span className="max-w-[62px] truncate">{trip.customerName || 'KH'}</span>
                              {trip.warehouse && (
                                <span className="text-[8px] px-0.5 rounded bg-white/70 dark:bg-black/30 font-mono">
                                  {getWarehouseDisplayLabel(trip.warehouse).replace('Kho ', 'K')}
                                </span>
                              )}
                              {trip.note && (
                                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" title={`Ghi chú: ${trip.note}`} />
                              )}
                              {trip.isTransfer && <span className="text-orange-500 font-black">⚡</span>}
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setDetailPopoverTrip(trip);
                              }}
                              className={`p-1 rounded-r-md border text-[10px] transition-colors cursor-pointer ${
                                trip.tripNumber === 1
                                  ? 'bg-blue-100/70 text-blue-700 border-blue-200 dark:bg-blue-900/60 dark:text-blue-300 dark:border-blue-800'
                                  : trip.tripNumber === 2
                                  ? 'bg-emerald-100/70 text-emerald-700 border-emerald-200 dark:bg-emerald-900/60 dark:text-emerald-300 dark:border-emerald-800'
                                  : trip.tripNumber === 3
                                  ? 'bg-amber-100/70 text-amber-700 border-amber-200 dark:bg-amber-900/60 dark:text-amber-300 dark:border-amber-800'
                                  : 'bg-purple-100/70 text-purple-700 border-purple-200 dark:bg-purple-900/60 dark:text-purple-300 dark:border-purple-800'
                              }`}
                              title="Xem chi tiết loại hàng & ghi chú"
                            >
                              <Info size={10} />
                            </button>
                          </div>
                        );
                      })
                    ) : (
                      <span className="text-[10px] text-slate-400 dark:text-slate-500 italic pr-2">
                        Xe trống
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* TABLET & DESKTOP MATRIX TABLE LAYOUT (640px trở lên) */}
          <div className="hidden sm:flex flex-col flex-1 min-h-0 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs overflow-hidden">
            <div className="overflow-x-auto flex-1 min-h-0">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/90 border-b border-slate-200 dark:border-slate-700 text-[11px] text-slate-600 dark:text-slate-300 font-bold uppercase tracking-wider sticky top-0 z-10">
                    <th className="py-2 px-3 w-40">Tài Xế / Xe</th>
                    <th className="py-2 px-2">Chuyến 1 (C1)</th>
                    <th className="py-2 px-2">Chuyến 2 (C2)</th>
                    <th className="py-2 px-2">Chuyến 3 (C3)</th>
                    <th className="py-2 px-2">Chuyến 4+</th>
                    <th className="py-2 px-3 w-36 text-right">Tổng Tải & Thao Tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
                  {displayedDrivers.map(driver => {
                    const driverTrips = tripsByDriver[driver] || [];
                    const driverTotalBags = driverTrips.reduce((s, t) => s + (Number(t.bags) || 0), 0);
                    const isUnassigned = driver === 'Chưa xếp xe';
                    const isDragTarget = dragOverDriver === driver;

                    // Slot trips into C1, C2, C3, and C4+
                    const c1Trip = driverTrips.find(t => t.tripNumber === 1);
                    const c2Trip = driverTrips.find(t => t.tripNumber === 2);
                    const c3Trip = driverTrips.find(t => t.tripNumber === 3);
                    const c4PlusTrips = driverTrips.filter(t => t.tripNumber >= 4);

                    return (
                      <tr
                        key={driver}
                        onDragOver={(e) => handleDragOver(e, driver)}
                        onDrop={(e) => handleDrop(e, driver)}
                        className={`transition-colors ${
                          isDragTarget
                            ? 'bg-primary-50/50 dark:bg-primary-950/40 ring-1 ring-inset ring-primary-500'
                            : isUnassigned
                            ? 'bg-orange-50/30 dark:bg-orange-950/10 hover:bg-orange-50/60'
                            : 'hover:bg-slate-50/80 dark:hover:bg-slate-700/30'
                        }`}
                      >
                        {/* Driver Cell */}
                        <td className="py-1.5 px-3 align-middle font-bold">
                          <div className="flex items-center justify-between gap-1.5">
                            <div className="flex flex-col min-w-0">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <Truck size={14} className={isUnassigned ? 'text-orange-500' : 'text-primary-600'} />
                                <span className={`truncate ${isUnassigned ? 'text-orange-800 dark:text-orange-300' : 'text-slate-800 dark:text-slate-200'}`}>
                                  {driver}
                                </span>
                              </div>
                              {DRIVER_VEHICLES_MAP[driver] && (
                                <div className="flex items-center gap-1 text-[9px] font-normal mt-0.5">
                                  <span className="font-mono text-primary-700 dark:text-primary-300 font-bold bg-primary-50 dark:bg-primary-950/60 px-1 py-0.2 rounded border border-primary-200 dark:border-primary-800" title={`Xe chính: ${DRIVER_VEHICLES_MAP[driver][0].plate}`}>
                                    {DRIVER_VEHICLES_MAP[driver][0].plate} ({DRIVER_VEHICLES_MAP[driver][0].tonnage}T)
                                  </span>
                                  <span>•</span>
                                  <span className="font-mono text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-700/60 px-1 py-0.2 rounded" title={`Xe phụ: ${DRIVER_VEHICLES_MAP[driver][1].plate}`}>
                                    {DRIVER_VEHICLES_MAP[driver][1].plate} ({DRIVER_VEHICLES_MAP[driver][1].tonnage}T)
                                  </span>
                                </div>
                              )}
                            </div>
                            {!isUnassigned && (
                              <button
                                onClick={() => openAbsenceModal(driver)}
                                className="text-[10px] text-slate-400 hover:text-primary-600 p-0.5 rounded transition-colors shrink-0"
                                title={`Đổi ca / Báo nghỉ cho xe ${driver}`}
                              >
                                <ArrowLeftRight size={12} />
                              </button>
                            )}
                          </div>
                        </td>

                        {/* Trip 1 Cell */}
                        <td className="py-1 px-2 align-middle">
                          {c1Trip ? (
                            <MatrixTripItem
                              trip={c1Trip}
                              customers={customers}
                              helpers={helpers}
                              onDragStart={handleDragStart}
                              onSelectAction={setSelectedTripForAction}
                              onDriverChange={handleDirectDriverChange}
                              onOpenDetail={setDetailPopoverTrip}
                              onToggleStatus={handleToggleTripStatus}
                              drivers={DRIVERS}
                            />
                          ) : (
                            <div className="h-8 rounded border border-dashed border-slate-200 dark:border-slate-700 flex items-center justify-center text-[10px] text-slate-300 dark:text-slate-600">
                              -
                            </div>
                          )}
                        </td>

                        {/* Trip 2 Cell */}
                        <td className="py-1 px-2 align-middle">
                          {c2Trip ? (
                            <MatrixTripItem
                              trip={c2Trip}
                              customers={customers}
                              helpers={helpers}
                              onDragStart={handleDragStart}
                              onSelectAction={setSelectedTripForAction}
                              onDriverChange={handleDirectDriverChange}
                              onOpenDetail={setDetailPopoverTrip}
                              onToggleStatus={handleToggleTripStatus}
                              drivers={DRIVERS}
                            />
                          ) : (
                            <div className="h-8 rounded border border-dashed border-slate-200 dark:border-slate-700 flex items-center justify-center text-[10px] text-slate-300 dark:text-slate-600">
                              -
                            </div>
                          )}
                        </td>

                        {/* Trip 3 Cell */}
                        <td className="py-1 px-2 align-middle">
                          {c3Trip ? (
                            <MatrixTripItem
                              trip={c3Trip}
                              customers={customers}
                              helpers={helpers}
                              onDragStart={handleDragStart}
                              onSelectAction={setSelectedTripForAction}
                              onDriverChange={handleDirectDriverChange}
                              onOpenDetail={setDetailPopoverTrip}
                              onToggleStatus={handleToggleTripStatus}
                              drivers={DRIVERS}
                            />
                          ) : (
                            <div className="h-8 rounded border border-dashed border-slate-200 dark:border-slate-700 flex items-center justify-center text-[10px] text-slate-300 dark:text-slate-600">
                              -
                            </div>
                          )}
                        </td>

                        {/* Trip 4+ Cell */}
                        <td className="py-1 px-2 align-middle">
                          {c4PlusTrips.length > 0 ? (
                            <div className="space-y-1">
                              {c4PlusTrips.map(trip => (
                                <MatrixTripItem
                                  key={trip.id}
                                  trip={trip}
                                  customers={customers}
                                  helpers={helpers}
                                  onDragStart={handleDragStart}
                                  onSelectAction={setSelectedTripForAction}
                                  onDriverChange={handleDirectDriverChange}
                                  onOpenDetail={setDetailPopoverTrip}
                                  onToggleStatus={handleToggleTripStatus}
                                  drivers={DRIVERS}
                                />
                              ))}
                            </div>
                          ) : (
                            <div className="h-8 rounded border border-dashed border-slate-200 dark:border-slate-700 flex items-center justify-center text-[10px] text-slate-300 dark:text-slate-600">
                              -
                            </div>
                          )}
                        </td>

                        {/* Summary & Fast Actions Cell */}
                        <td className="py-1.5 px-3 align-middle text-right">
                          <div className="flex items-center justify-end gap-2">
                            <div className="text-right">
                              <span className="font-mono font-bold text-xs text-slate-800 dark:text-slate-200">
                                {driverTotalBags} bao
                              </span>
                              <span className="text-[10px] text-slate-400 block font-normal">
                                {driverTrips.length} chuyến
                              </span>
                            </div>
                            {!isUnassigned && (
                              <div className="flex items-center gap-1">
                                <button
                                  onClick={() => {
                                    setZaloTargetDriver(driver);
                                    setShowZaloModal(true);
                                  }}
                                  className="p-1 rounded bg-blue-50 hover:bg-blue-100 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300 border border-blue-200 dark:border-blue-800 cursor-pointer"
                                  title={`Xuất lệnh Zalo xe ${driver}`}
                                >
                                  <MessageSquare size={12} />
                                </button>
                                <button
                                  onClick={() => {
                                    if (driverTrips.length === 0) {
                                      toast.error(`Xe ${driver} chưa có chuyến nào hôm nay!`);
                                      return;
                                    }
                                    printDispatchOrders(driverTrips, customers, helpers, vehicles || [], { paperSize: 'A5' });
                                  }}
                                  className="p-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 cursor-pointer"
                                  title={`In Lệnh điều xe & Phiếu giao hàng A5/A4 cho xe ${driver} (${driverTrips.length} chuyến)`}
                                >
                                  <Printer size={12} />
                                </button>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : viewMode === 'fit_screen' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
          {displayedDrivers.map(driver => {
            const driverTrips = tripsByDriver[driver] || [];
            const driverTotalBags = driverTrips.reduce((s, t) => s + (Number(t.bags) || 0), 0);
            const isUnassigned = driver === 'Chưa xếp xe';
            const isDragTarget = dragOverDriver === driver;

            return (
              <div
                key={driver}
                onDragOver={(e) => handleDragOver(e, driver)}
                onDrop={(e) => handleDrop(e, driver)}
                className={`flex flex-col rounded-xl border transition-all duration-150 bg-white dark:bg-slate-800 shadow-xs overflow-hidden ${
                  isDragTarget
                    ? 'border-primary-500 ring-2 ring-primary-500/20 bg-primary-50/20 dark:bg-primary-900/20'
                    : isUnassigned
                    ? 'border-orange-200 dark:border-orange-800 bg-orange-50/30 dark:bg-orange-950/20'
                    : 'border-slate-200 dark:border-slate-700'
                }`}
              >
                {/* Driver Tile Header */}
                <div className={`p-2.5 border-b flex items-center justify-between ${
                  isUnassigned ? 'bg-orange-50 dark:bg-orange-950/40 border-orange-200 dark:border-orange-800' : 'bg-slate-50 dark:bg-slate-900/60 border-slate-200 dark:border-slate-700'
                }`}>
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Truck size={15} className={isUnassigned ? 'text-orange-500' : 'text-primary-600 dark:text-primary-400'} />
                    <span className={`font-bold text-xs truncate ${isUnassigned ? 'text-orange-800 dark:text-orange-300' : 'text-slate-800 dark:text-white'}`}>
                      {driver}
                    </span>
                    <span className="text-[10px] font-mono text-slate-500 dark:text-slate-300 bg-white dark:bg-slate-800 px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700 tabular-nums">
                      {driverTrips.length}c / {driverTotalBags}b
                    </span>
                  </div>

                  {/* Actions on Driver Header */}
                  <div className="flex items-center gap-1">
                    {!isUnassigned && (
                      <>
                        <button
                          onClick={() => {
                            setZaloTargetDriver(driver);
                            setShowZaloModal(true);
                          }}
                          className="p-1.5 rounded-lg text-blue-600 dark:text-blue-400 hover:bg-white dark:hover:bg-slate-800 border border-transparent hover:border-blue-200 dark:hover:border-blue-800 text-[10px] font-bold flex items-center gap-0.5 transition-colors"
                          title={`Xuất lệnh Zalo riêng cho tài xế ${driver}`}
                        >
                          <MessageSquare size={12} />
                          <span className="hidden xl:inline">Zalo</span>
                        </button>
                        <button
                          onClick={() => openAbsenceModal(driver)}
                          className="p-1.5 rounded-lg text-slate-500 dark:text-slate-300 hover:text-primary-700 dark:hover:text-primary-400 hover:bg-white dark:hover:bg-slate-800 border border-transparent hover:border-slate-200 dark:hover:border-slate-700 text-[10px] font-bold flex items-center gap-0.5 transition-colors"
                          title="Báo nghỉ đột xuất, đổi ca hoặc chuyển toàn bộ chuyến sang tài xế khác"
                        >
                          <ArrowLeftRight size={12} className="text-primary-600 dark:text-primary-400" />
                          <span className="hidden xl:inline">Đổi ca</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Driver Trip Items */}
                <div className="p-2 space-y-2 flex-1 min-h-[100px] max-h-[280px] overflow-y-auto">
                  {driverTrips.length > 0 ? (
                    driverTrips.map(trip => {
                      const tripHelpers = (trip.helperIds || []).map(id => {
                        const h = helpers.find(x => x.id === id);
                        return h ? h.name : '';
                      }).filter(Boolean);

                      return (
                        <div
                          key={trip.id}
                          draggable
                          onDragStart={(e) => handleDragStart(e, trip.id)}
                          onDragEnd={() => { setDraggedTripId(null); setDragOverDriver(null); }}
                          onTouchStart={() => {
                            const timer = setTimeout(() => {
                              try { if (navigator.vibrate) navigator.vibrate(40); } catch {}
                              setDetailPopoverTrip(trip);
                            }, 450);
                            const cancel = () => clearTimeout(timer);
                            window.addEventListener('touchend', cancel, { once: true });
                            window.addEventListener('touchmove', cancel, { once: true });
                          }}
                          className={`p-2.5 rounded-lg border text-xs bg-white dark:bg-slate-900/70 shadow-xs hover:border-primary-400 dark:hover:border-primary-500 cursor-grab active:cursor-grabbing transition-all select-none ${
                            draggedTripId === trip.id ? 'opacity-40 border-dashed border-primary-500' : 'border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-1">
                            <div className="flex items-center gap-1">
                              <span className={`px-1.5 py-0.5 rounded text-[10px] font-black border ${
                                trip.tripNumber === 1 ? 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800' :
                                trip.tripNumber === 2 ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800' :
                                trip.tripNumber === 3 ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800' :
                                'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800'
                              }`}>
                                C{trip.tripNumber}
                              </span>

                              <TripStatusIndicator
                                status={getTripStatus(trip)}
                                onClick={(e) => handleToggleTripStatus(trip.id, e)}
                              />

                              {trip.warehouse && (
                                <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold border ${getWarehouseBadgeColor(trip.warehouse)}`}>
                                  {getWarehouseDisplayLabel(trip.warehouse)}
                                </span>
                              )}

                              {trip.note && (
                                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" title={`Ghi chú: ${trip.note}`} />
                              )}
                            </div>

                            <div className="flex items-center gap-1">
                              <span className="font-mono font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-1.5 py-0.5 rounded text-[10px] tabular-nums">
                                {trip.bags} bao
                              </span>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setDetailPopoverTrip(trip);
                                }}
                                className="p-1.5 -m-0.5 rounded-md text-slate-400 hover:text-primary-600 dark:hover:text-primary-400 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                                title="Xem chi tiết loại hàng & ghi chú (hoặc nhấn giữ thẻ)"
                              >
                                <Info size={13} />
                              </button>
                            </div>
                          </div>

                          <div className="font-bold text-slate-800 dark:text-slate-100 truncate mb-1" title={trip.customerName}>
                            {trip.customerName || 'Chưa chọn KH'}
                          </div>

                          {tripHelpers.length > 0 && (
                            <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate mb-1.5 flex items-center gap-1">
                              <Users size={10} className="text-slate-400 shrink-0" />
                              <span>Lơ: <strong className="text-slate-700 dark:text-slate-300">{tripHelpers.join(', ')}</strong></span>
                            </div>
                          )}

                          <div className="pt-1.5 border-t border-slate-100 dark:border-slate-700/70 flex items-center justify-between gap-1">
                            <select
                              value={trip.driver || 'Chưa xếp xe'}
                              onChange={(e) => handleDirectDriverChange(trip.id, e.target.value)}
                              className="min-h-[30px] text-[11px] font-bold border border-slate-200 dark:border-slate-700 rounded-md px-2 py-1 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 outline-none focus:border-primary-500 w-full"
                              title="Bấm để đổi tài xế ngay lập tức"
                            >
                              {DRIVERS.map(d => (
                                <option key={d} value={d}>Xe {d}</option>
                              ))}
                            </select>
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="h-20 flex items-center justify-center border border-dashed border-slate-200 dark:border-slate-700 rounded-md text-[11px] text-slate-400 dark:text-slate-500">
                      Thả chuyến vào đây
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* VIEW MODE 2: KANBAN HORIZONTAL COLUMNS */
        <div className="overflow-x-auto pb-4">
          <div className="flex gap-3 min-w-max items-start">
            {displayedDrivers.map(driver => {
              const driverTrips = tripsByDriver[driver] || [];
              const driverTotalBags = driverTrips.reduce((s, t) => s + (Number(t.bags) || 0), 0);
              const isUnassigned = driver === 'Chưa xếp xe';
              const isDragTarget = dragOverDriver === driver;

              return (
                <div
                  key={driver}
                  onDragOver={(e) => handleDragOver(e, driver)}
                  onDrop={(e) => handleDrop(e, driver)}
                  className={`w-72 flex flex-col rounded-xl border transition-all duration-150 bg-white dark:bg-slate-800 shadow-xs ${
                    isDragTarget ? 'border-primary-500 ring-2 ring-primary-500/20 bg-primary-50/20 dark:bg-primary-900/20' : 'border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {/* Column Header */}
                  <div className={`p-3 border-b flex items-center justify-between sticky top-0 rounded-t-xl z-10 ${
                    isUnassigned ? 'border-orange-200 dark:border-orange-800 bg-orange-50/95 dark:bg-orange-950/80' : 'border-slate-200 dark:border-slate-700 bg-slate-50/95 dark:bg-slate-900/90'
                  }`}>
                    <div className="flex items-center gap-1.5">
                      <Truck size={16} className={isUnassigned ? 'text-orange-500' : 'text-primary-600 dark:text-primary-400'} />
                      <span className="font-bold text-xs text-slate-800 dark:text-white">{driver}</span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-mono font-bold bg-white dark:bg-slate-800 px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 tabular-nums">
                        {driverTrips.length}c ({driverTotalBags}b)
                      </span>
                      {!isUnassigned && (
                        <>
                          <button
                            onClick={() => {
                              setZaloTargetDriver(driver);
                              setShowZaloModal(true);
                            }}
                            className="text-[10px] font-bold text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50 px-1.5 py-0.5 rounded border border-blue-200 dark:border-blue-800"
                            title={`Xuất lệnh Zalo cho tài xế ${driver}`}
                          >
                            Zalo
                          </button>
                          <button
                            onClick={() => openAbsenceModal(driver)}
                            className="text-[10px] font-bold text-primary-600 dark:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-950/50 px-1.5 py-0.5 rounded border border-primary-200 dark:border-primary-800"
                          >
                            Đổi ca
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Column Trip Items */}
                  <div className="p-2 space-y-2 min-h-[140px]">
                    {driverTrips.map(trip => (
                      <div
                        key={trip.id}
                        draggable
                        onDragStart={(e) => handleDragStart(e, trip.id)}
                        onDragEnd={() => { setDraggedTripId(null); setDragOverDriver(null); }}
                        onTouchStart={() => {
                          const timer = setTimeout(() => {
                            try { if (navigator.vibrate) navigator.vibrate(40); } catch {}
                            setDetailPopoverTrip(trip);
                          }, 450);
                          const cancel = () => clearTimeout(timer);
                          window.addEventListener('touchend', cancel, { once: true });
                          window.addEventListener('touchmove', cancel, { once: true });
                        }}
                        className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/70 shadow-xs hover:border-primary-400 dark:hover:border-primary-500 cursor-grab active:cursor-grabbing text-xs space-y-1.5 select-none"
                      >
                        <div className="flex justify-between items-center">
                          <div className="flex items-center gap-1">
                            <span className="font-black text-[10px] bg-primary-50 dark:bg-primary-950/60 text-primary-700 dark:text-primary-300 px-1.5 py-0.5 rounded border border-primary-200 dark:border-primary-800">
                              C{trip.tripNumber}
                            </span>
                            <TripStatusIndicator
                              status={getTripStatus(trip)}
                              onClick={(e) => handleToggleTripStatus(trip.id, e)}
                            />
                            {trip.note && (
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" title={`Ghi chú: ${trip.note}`} />
                            )}
                          </div>
                          <div className="flex items-center gap-1">
                            <span className="font-mono font-bold text-emerald-700 dark:text-emerald-300 text-[10px] bg-emerald-50 dark:bg-emerald-950/60 px-1.5 py-0.5 rounded border border-emerald-200 dark:border-emerald-800 tabular-nums">
                              {trip.bags} bao
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setDetailPopoverTrip(trip);
                              }}
                              className="p-1.5 -m-0.5 rounded-md text-slate-400 hover:text-primary-600 dark:hover:text-primary-400 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                              title="Xem chi tiết loại hàng & ghi chú (hoặc nhấn giữ)"
                            >
                              <Info size={13} />
                            </button>
                          </div>
                        </div>
                        <div className="font-bold text-slate-800 dark:text-slate-100 truncate" title={trip.customerName}>
                          {trip.customerName || 'Chưa chọn KH'}
                        </div>
                        <div className="flex justify-between items-center text-[10px] text-slate-500 dark:text-slate-400">
                          <span>Kho: <strong className="text-slate-700 dark:text-slate-200">{trip.warehouse || 'Kho A'}</strong></span>
                          <select
                            value={trip.driver || 'Chưa xếp xe'}
                            onChange={(e) => handleDirectDriverChange(trip.id, e.target.value)}
                            className="font-bold border border-slate-200 dark:border-slate-700 rounded px-1.5 py-0.5 text-[10px] bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 outline-none"
                          >
                            {DRIVERS.map(d => <option key={d} value={d}>{d}</option>)}
                          </select>
                        </div>
                      </div>
                    ))}
                    {driverTrips.length === 0 && (
                      <div className="h-24 flex items-center justify-center border border-dashed border-slate-200 dark:border-slate-700 rounded-md text-slate-400 dark:text-slate-500 text-xs">
                        Kéo thả chuyến vào đây
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* DRIVER ABSENCE & QUICK REASSIGN MODAL */}
      {absenceModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl w-full max-w-md overflow-hidden border border-slate-200 dark:border-slate-700">
            <div className="p-3.5 bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ArrowLeftRight size={16} className="text-primary-600 dark:text-primary-400" />
                <h3 className="text-xs font-bold text-slate-800 dark:text-white uppercase">
                  BÁO NGHỈ / ĐỔI TÀI XẾ CHO: XE {absenceModal.sourceDriver}
                </h3>
              </div>
              <button
                onClick={() => setAbsenceModal(prev => ({ ...prev, isOpen: false }))}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-4 space-y-4">
              <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl text-xs text-amber-800 dark:text-amber-300">
                Xe <strong>{absenceModal.sourceDriver}</strong> hiện đang có{' '}
                <strong className="tabular-nums">{tripsByDriver[absenceModal.sourceDriver]?.length || 0} chuyến</strong> (
                <span className="tabular-nums">{tripsByDriver[absenceModal.sourceDriver]?.reduce((s, t) => s + (Number(t.bags) || 0), 0) || 0}</span> bao) trong ngày{' '}
                {selectedDate}.
              </div>

              <div className="space-y-2">
                <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase">Chọn hình thức xử lý:</label>

                <div
                  onClick={() => setAbsenceModal(prev => ({ ...prev, actionType: 'transfer_all' }))}
                  className={`p-3 rounded-xl border cursor-pointer text-xs flex items-center gap-2.5 transition-colors ${
                    absenceModal.actionType === 'transfer_all'
                      ? 'border-primary-500 bg-primary-50/50 dark:bg-primary-900/30 text-primary-900 dark:text-primary-100 font-bold'
                      : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <Truck size={14} className="text-primary-600 dark:text-primary-400 shrink-0" />
                  <div>
                    <div>1. Chuyển TẤT CẢ chuyến sang một tài xế khác</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 font-normal">Chuyển toàn bộ chuyến xe hôm nay của {absenceModal.sourceDriver} cho tài xế thay thế.</div>
                  </div>
                </div>

                <div
                  onClick={() => setAbsenceModal(prev => ({ ...prev, actionType: 'swap' }))}
                  className={`p-3 rounded-xl border cursor-pointer text-xs flex items-center gap-2.5 transition-colors ${
                    absenceModal.actionType === 'swap'
                      ? 'border-primary-500 bg-primary-50/50 dark:bg-primary-900/30 text-primary-900 dark:text-primary-100 font-bold'
                      : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <ArrowLeftRight size={14} className="text-indigo-600 dark:text-indigo-400 shrink-0" />
                  <div>
                    <div>2. Hoán đổi lịch xe (Swap ca trực)</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 font-normal">Đổi chéo toàn bộ chuyến giữa xe {absenceModal.sourceDriver} và xe khác.</div>
                  </div>
                </div>

                <div
                  onClick={() => setAbsenceModal(prev => ({ ...prev, actionType: 'distribute_evenly' }))}
                  className={`p-3 rounded-xl border cursor-pointer text-xs flex items-center gap-2.5 transition-colors ${
                    absenceModal.actionType === 'distribute_evenly'
                      ? 'border-primary-500 bg-primary-50/50 dark:bg-primary-900/30 text-primary-900 dark:text-primary-100 font-bold'
                      : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <Shuffle size={14} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <div>
                    <div>3. Chia đều các chuyến cho các xe đang rảnh</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 font-normal">Tự động phân bổ đều các chuyến cho các tài xế có ít chuyến nhất.</div>
                  </div>
                </div>
              </div>

              {(absenceModal.actionType === 'transfer_all' || absenceModal.actionType === 'swap') && (
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">
                    Chọn tài xế {absenceModal.actionType === 'swap' ? 'hoán đổi' : 'thay thế'}:
                  </label>
                  <select
                    value={absenceModal.targetDriver}
                    onChange={(e) => setAbsenceModal(prev => ({ ...prev, targetDriver: e.target.value }))}
                    className="w-full border border-slate-300 dark:border-slate-600 rounded-lg p-2.5 text-xs font-bold outline-none focus:border-primary-500 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100"
                  >
                    {dynamicDrivers
                      .filter(d => d !== absenceModal.sourceDriver && d !== 'Chưa xếp xe')
                      .map(d => (
                        <option key={d} value={d}>
                          Xe {d} (Hiện có {tripsByDriver[d]?.length || 0} chuyến)
                        </option>
                      ))}
                  </select>
                </div>
              )}
            </div>

            <div className="p-3 bg-slate-50 dark:bg-slate-900/60 border-t border-slate-200 dark:border-slate-700 flex justify-end gap-2">
              <button
                onClick={() => setAbsenceModal(prev => ({ ...prev, isOpen: false }))}
                className="min-h-[36px] px-3 py-1.5 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg"
              >
                Hủy
              </button>
              <button
                onClick={handleExecuteAbsenceAction}
                className="min-h-[36px] px-4 py-1.5 text-xs font-bold text-white bg-primary-600 hover:bg-primary-700 rounded-lg shadow-xs flex items-center gap-1.5"
              >
                <CheckCircle size={14} />
                <span>Xác Nhận Thực Hiện</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Excel Quick Paste Modal */}
      {showExcelModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl w-full max-w-md overflow-hidden border border-slate-200 dark:border-slate-700">
            <div className="p-3.5 bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-800 dark:text-white uppercase flex items-center gap-1.5">
                <ClipboardPaste size={14} className="text-emerald-600 dark:text-emerald-400" />
                Dán Dữ Liệu Chuyến Từ Excel
              </h3>
              <button onClick={() => setShowExcelModal(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1">
                <X size={16} />
              </button>
            </div>
            <div className="p-3.5">
              <textarea
                value={excelData}
                onChange={e => setExcelData(e.target.value)}
                placeholder={'VD: CTY ABC    Sương    120\nCTY XYZ    Thắng    80'}
                className="w-full h-36 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 rounded-xl p-3 text-xs outline-none focus:border-emerald-500 font-mono"
              />
            </div>
            <div className="p-3 bg-slate-50 dark:bg-slate-900/60 border-t border-slate-200 dark:border-slate-700 flex justify-end gap-2">
              <button onClick={() => setShowExcelModal(false)} className="min-h-[36px] px-3 py-1.5 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg">Hủy</button>
              <button onClick={handleExcelImport} className="min-h-[36px] px-4 py-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg">Nhập Chuyến</button>
            </div>
          </div>
        </div>
      )}

      {/* QUICK TRIP ACTION BOTTOM SHEET / MODAL (TỐI ƯU 1-CHẠM TRÊN MOBILE VÀ TABLET) */}
      {selectedTripForAction && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-0 sm:p-4">
          <div className="bg-white dark:bg-slate-800 rounded-t-2xl sm:rounded-2xl shadow-xl w-full max-w-md overflow-hidden border border-slate-200 dark:border-slate-700 animate-in fade-in slide-in-from-bottom duration-200">
            <div className="p-3.5 bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className={`px-2 py-0.5 rounded text-xs font-black border ${
                  selectedTripForAction.tripNumber === 1 ? 'bg-blue-50 text-blue-700 border-blue-200' :
                  selectedTripForAction.tripNumber === 2 ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                  selectedTripForAction.tripNumber === 3 ? 'bg-amber-50 text-amber-700 border-amber-200' :
                  'bg-purple-50 text-purple-700 border-purple-200'
                }`}>
                  Chuyến C{selectedTripForAction.tripNumber}
                </span>
                <span className="font-bold text-sm text-slate-800 dark:text-slate-100">
                  {selectedTripForAction.bags} bao
                </span>
              </div>
              <button
                onClick={() => setSelectedTripForAction(null)}
                className="p-1 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-4 space-y-3.5 text-xs">
              {/* Trip summary details */}
              <div className="bg-slate-50 dark:bg-slate-700/40 p-3 rounded-xl border border-slate-200/80 dark:border-slate-700 space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Khách hàng:</span>
                  <span className="font-bold text-slate-800 dark:text-slate-100 text-right">
                    {selectedTripForAction.customerName || 'Chưa chọn'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Xe hiện tại:</span>
                  <span className="font-bold text-primary-700 dark:text-primary-400">
                    Xe {selectedTripForAction.driver || 'Chưa xếp xe'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Kho lấy hàng:</span>
                  <span className="font-bold text-slate-700 dark:text-slate-200">
                    {getWarehouseDisplayLabel(selectedTripForAction.warehouse)}
                  </span>
                </div>
                {selectedTripForAction.note && (
                  <div className="flex justify-between">
                    <span className="text-slate-500 dark:text-slate-400">Ghi chú:</span>
                    <span className="italic text-slate-600 dark:text-slate-300">
                      {selectedTripForAction.note}
                    </span>
                  </div>
                )}
              </div>

              {/* Status Selector */}
              <div>
                <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5 flex items-center justify-between">
                  <span>Trạng thái chuyến:</span>
                  <TripStatusIndicator status={getTripStatus(selectedTripForAction)} />
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['Đang chờ', 'Đang vận chuyển', 'Đã hoàn thành'] as TripStatus[]).map(st => {
                    const isCur = getTripStatus(selectedTripForAction) === st;
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() => {
                          handleSetTripStatus(selectedTripForAction.id, st);
                          setSelectedTripForAction(prev => prev ? { ...prev, status: st } : null);
                        }}
                        className={`p-1.5 rounded-lg text-xs font-bold border flex items-center justify-center gap-1 transition-all cursor-pointer ${
                          isCur
                            ? st === 'Đang chờ'
                              ? 'bg-amber-500 text-white border-amber-600 shadow-xs ring-2 ring-amber-400/20'
                              : st === 'Đang vận chuyển'
                              ? 'bg-blue-600 text-white border-blue-700 shadow-xs ring-2 ring-blue-400/20'
                              : 'bg-emerald-600 text-white border-emerald-700 shadow-xs ring-2 ring-emerald-400/20'
                            : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${
                          st === 'Đang chờ' ? 'bg-amber-400' : st === 'Đang vận chuyển' ? 'bg-blue-400 animate-pulse' : 'bg-emerald-400'
                        }`} />
                        <span>{st === 'Đang chờ' ? 'Đang chờ' : st === 'Đang vận chuyển' ? 'Đang chạy' : 'Đã xong'}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 1-Tap Driver Reassignment */}
              <div>
                <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                  Đổi sang xe khác ngay (1 Chạm):
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {DRIVERS.map(driverName => {
                    const isCurrent = (selectedTripForAction.driver || 'Chưa xếp xe') === driverName;
                    const driverTripCount = (tripsByDriver[driverName] || []).length;
                    return (
                      <button
                        key={driverName}
                        onClick={() => {
                          handleDirectDriverChange(selectedTripForAction.id, driverName);
                          setSelectedTripForAction(null);
                        }}
                        className={`p-2 rounded-lg border text-xs font-bold flex flex-col items-center justify-center gap-0.5 transition-all ${
                          isCurrent
                            ? 'bg-primary-600 text-white border-primary-600 ring-2 ring-primary-500/30'
                            : 'bg-white dark:bg-slate-800 hover:bg-primary-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-primary-400'
                        }`}
                      >
                        <span>{driverName}</span>
                        <span className={`text-[9px] font-normal ${isCurrent ? 'text-primary-100' : 'text-slate-400'}`}>
                          {isCurrent ? '(Đang chọn)' : `${driverTripCount} chuyến`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Transfer Mode Toggle */}
              <div className="pt-2 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between">
                <div>
                  <div className="font-bold text-slate-800 dark:text-slate-200">Chế độ Tăng bo</div>
                  <div className="text-[10px] text-slate-500">Chuyển tiếp hàng hoặc cần xe tăng bo</div>
                </div>
                <button
                  onClick={() => {
                    toggleTransfer(selectedTripForAction);
                    setSelectedTripForAction(prev => prev ? { ...prev, isTransfer: !prev.isTransfer } : null);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                    selectedTripForAction.isTransfer
                      ? 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/60 dark:text-amber-200'
                      : 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-700 dark:text-slate-300'
                  }`}
                >
                  {selectedTripForAction.isTransfer ? '⚡ Đang bật Tăng bo' : 'Tắt Tăng bo'}
                </button>
              </div>
            </div>

            <div className="p-3 bg-slate-50 dark:bg-slate-800/80 border-t border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    const currentTrip = selectedTripForAction;
                    setSelectedTripForAction(null);
                    setExternalModalTrip(currentTrip);
                  }}
                  className="px-3 py-2 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white flex items-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <Truck size={13} />
                  <span>Thuê Xe Ngoài</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    printDispatchOrders([selectedTripForAction], customers, helpers, vehicles || [], { paperSize: 'A5' });
                  }}
                  className="px-3 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <Printer size={13} />
                  <span>In Lệnh (A5)</span>
                </button>
              </div>

              <button
                onClick={() => setSelectedTripForAction(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-300 cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* POPOVER THÔNG TIN CHI TIẾT CHUYẾN XE (LOẠI HÀNG, GHI CHÚ, QUY CÁCH BAO) */}
      {detailPopoverTrip && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-3 sm:p-4"
          onClick={() => setDetailPopoverTrip(null)}
        >
          <div 
            className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-200 dark:border-slate-700 animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Popover Header */}
            <div className="p-3.5 bg-gradient-to-r from-slate-50 to-primary-50/40 dark:from-slate-800 dark:to-slate-800/80 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className={`px-2 py-0.5 rounded text-xs font-black border ${
                  detailPopoverTrip.tripNumber === 1 ? 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950 dark:text-blue-300 dark:border-blue-800' :
                  detailPopoverTrip.tripNumber === 2 ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-800' :
                  detailPopoverTrip.tripNumber === 3 ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-800' :
                  'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950 dark:text-purple-300 dark:border-purple-800'
                }`}>
                  Chuyến C{detailPopoverTrip.tripNumber}
                </span>
                <span className="font-bold text-sm text-slate-800 dark:text-slate-100">
                  Thông Tin Chi Tiết Chuyến Xe
                </span>
              </div>
              <button
                type="button"
                onClick={() => setDetailPopoverTrip(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                title="Đóng chi tiết"
              >
                <X size={18} />
              </button>
            </div>

            {/* Popover Body Content */}
            <div className="p-4 space-y-3 text-xs max-h-[75vh] overflow-y-auto">
              {/* Customer Info */}
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-700/40 border border-slate-200/80 dark:border-slate-700 space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Khách hàng:</span>
                    <span className="font-black text-sm text-slate-800 dark:text-slate-100">
                      {(() => {
                        const cust = customers.find(c => c.id === detailPopoverTrip.customerId);
                        return cust ? cust.name : (detailPopoverTrip.customerName || 'Chưa chọn khách');
                      })()}
                    </span>
                  </div>
                  {detailPopoverTrip.isTransfer && (
                    <span className="text-[10px] font-black px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300 dark:bg-amber-950/60 dark:text-amber-200 shrink-0">
                      ⚡ Đang Tăng Bo
                    </span>
                  )}
                </div>

                {/* Address & Distance */}
                {(() => {
                  const cust = customers.find(c => c.id === detailPopoverTrip.customerId);
                  if (!cust) return null;
                  return (
                    <div className="pt-1.5 border-t border-slate-200/60 dark:border-slate-600/60 flex items-start gap-1.5 text-slate-600 dark:text-slate-300 text-[11px]">
                      <MapPin size={13} className="text-rose-500 shrink-0 mt-0.5" />
                      <span>{cust.address} {cust.distanceKm ? `(~${cust.distanceKm} km)` : ''}</span>
                    </div>
                  );
                })()}
              </div>

              {/* Trạng Thái Vận Chuyển */}
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-700/40 border border-slate-200/80 dark:border-slate-700 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300 font-bold">
                    <CheckCircle2 size={14} className="text-primary-600" />
                    <span className="text-[11px] uppercase tracking-wide">Trạng Thái Vận Chuyển:</span>
                  </div>
                  <TripStatusIndicator status={getTripStatus(detailPopoverTrip)} />
                </div>
                <div className="grid grid-cols-3 gap-1.5 pt-0.5">
                  {(['Đang chờ', 'Đang vận chuyển', 'Đã hoàn thành'] as TripStatus[]).map(st => {
                    const isCur = getTripStatus(detailPopoverTrip) === st;
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() => handleSetTripStatus(detailPopoverTrip.id, st)}
                        className={`p-2 rounded-lg text-xs font-bold border flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                          isCur
                            ? st === 'Đang chờ'
                              ? 'bg-amber-500 text-white border-amber-600 shadow-xs ring-2 ring-amber-400/20'
                              : st === 'Đang vận chuyển'
                              ? 'bg-blue-600 text-white border-blue-700 shadow-xs ring-2 ring-blue-400/20'
                              : 'bg-emerald-600 text-white border-emerald-700 shadow-xs ring-2 ring-emerald-400/20'
                            : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <span className={`w-2 h-2 rounded-full ${
                          st === 'Đang chờ' ? 'bg-amber-400' : st === 'Đang vận chuyển' ? 'bg-blue-400 animate-pulse' : 'bg-emerald-400'
                        }`} />
                        <span className="text-[11px]">{st === 'Đang chờ' ? 'Đang chờ' : st === 'Đang vận chuyển' ? 'Đang chạy' : 'Đã xong'}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Loại Hàng & Quy Cách Bao (Prominent) */}
              <div className="p-3 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/50 space-y-2">
                <div className="flex items-center gap-1.5 text-blue-800 dark:text-blue-300 font-bold">
                  <Package size={14} className="text-blue-600 dark:text-blue-400" />
                  <span className="text-[11px] uppercase tracking-wide">Loại Hàng & Khối Lượng:</span>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-0.5">
                  <div className="bg-white dark:bg-slate-800 p-2.5 rounded-lg border border-blue-100 dark:border-blue-900/40">
                    <span className="text-[10px] text-slate-400 block font-medium">Quy cách bao / Loại hàng:</span>
                    <span className="font-bold text-xs text-blue-900 dark:text-blue-200">
                      {formatUnitTypeVi(detailPopoverTrip.unitType)}
                      {detailPopoverTrip.unitType === 'tui' && detailPopoverTrip.customKg ? ` (${detailPopoverTrip.customKg} kg)` : ''}
                    </span>
                  </div>
                  <div className="bg-white dark:bg-slate-800 p-2.5 rounded-lg border border-blue-100 dark:border-blue-900/40">
                    <span className="text-[10px] text-slate-400 block font-medium">Số lượng bao:</span>
                    <span className="font-black text-xs text-emerald-700 dark:text-emerald-400 font-mono">
                      {detailPopoverTrip.bags} bao
                    </span>
                  </div>
                </div>

                {/* Total Kg calculation */}
                <div className="text-[11px] text-slate-600 dark:text-slate-300 flex items-center justify-between px-1">
                  <span>Tổng khối lượng ước tính:</span>
                  <span className="font-mono font-bold text-slate-800 dark:text-slate-100">
                    {detailPopoverTrip.unitType === 'tui' && detailPopoverTrip.customKg 
                      ? `${detailPopoverTrip.customKg.toLocaleString()} kg` 
                      : `${((Number(detailPopoverTrip.bags) || 0) * (detailPopoverTrip.unitType === 'bao20' ? 20 : 25)).toLocaleString()} kg`}
                  </span>
                </div>
              </div>

              {/* Ghi Chú Chuyến Xe (Prominent) */}
              <div className={`p-3 rounded-xl border space-y-1.5 ${
                detailPopoverTrip.note 
                  ? 'bg-amber-50/90 dark:bg-amber-950/40 border-amber-200 dark:border-amber-900/60' 
                  : 'bg-slate-50 dark:bg-slate-700/30 border-slate-200 dark:border-slate-700'
              }`}>
                <div className="flex items-center gap-1.5 font-bold">
                  <FileText size={14} className={detailPopoverTrip.note ? 'text-amber-600 dark:text-amber-400' : 'text-slate-400'} />
                  <span className={`text-[11px] uppercase tracking-wide ${
                    detailPopoverTrip.note ? 'text-amber-900 dark:text-amber-200 font-black' : 'text-slate-500'
                  }`}>
                    Ghi Chú Chuyến Xe:
                  </span>
                </div>
                {detailPopoverTrip.note ? (
                  <div className="p-2.5 rounded-lg bg-white dark:bg-slate-800 border border-amber-200/80 dark:border-amber-900/50 text-amber-950 dark:text-amber-100 font-medium text-xs leading-relaxed shadow-2xs">
                    {detailPopoverTrip.note}
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-400 dark:text-slate-500 italic pl-1">
                    Chuyến này không có ghi chú đặc biệt.
                  </p>
                )}
              </div>

              {/* Warehouse & Driver Details */}
              <div className="grid grid-cols-2 gap-2">
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-700/40 border border-slate-200/80 dark:border-slate-700">
                  <span className="text-[10px] text-slate-400 font-bold uppercase block mb-0.5">Kho Xuất:</span>
                  <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold border inline-block ${getWarehouseBadgeColor(detailPopoverTrip.warehouse)}`}>
                    {getWarehouseDisplayLabel(detailPopoverTrip.warehouse)}
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-700/40 border border-slate-200/80 dark:border-slate-700">
                  <span className="text-[10px] text-slate-400 font-bold uppercase block mb-0.5">Xe Phụ Trách:</span>
                  <span className="font-bold text-xs text-primary-700 dark:text-primary-400">
                    Xe {detailPopoverTrip.driver || 'Chưa xếp xe'}
                  </span>
                </div>
              </div>

              {/* Helpers */}
              {(() => {
                const tripHelpers = (detailPopoverTrip.helperIds || []).map(id => {
                  const h = helpers.find(x => x.id === id);
                  return h ? h.name : '';
                }).filter(Boolean);
                return (
                  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-700/40 border border-slate-200/80 dark:border-slate-700 flex items-center justify-between">
                    <span className="text-[10px] text-slate-400 font-bold uppercase">Lơ Xe Phụ Xe:</span>
                    <span className="font-bold text-slate-700 dark:text-slate-200">
                      {tripHelpers.length > 0 ? tripHelpers.join(', ') : 'Chưa ghép lơ'}
                    </span>
                  </div>
                );
              })()}
              {detailPopoverTrip.externalDispatch && (
                <div className="p-2.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 space-y-1 text-xs">
                  <div className="font-bold text-amber-900 dark:text-amber-200">
                    Thông Tin Xe Ngoài: {detailPopoverTrip.externalDispatch.providerName}
                  </div>
                  <div className="text-[11px] text-amber-800 dark:text-amber-300 tabular-nums">
                    {detailPopoverTrip.externalDispatch.vehiclePlate ? `Biển số: ${detailPopoverTrip.externalDispatch.vehiclePlate} · ` : ''}
                    {detailPopoverTrip.externalDispatch.driverName ? `Tài xế: ${detailPopoverTrip.externalDispatch.driverName} ` : ''}
                    {detailPopoverTrip.externalDispatch.driverPhone ? `(${detailPopoverTrip.externalDispatch.driverPhone}) · ` : ''}
                    {detailPopoverTrip.externalDispatch.costVnd ? `Cước: ${detailPopoverTrip.externalDispatch.costVnd.toLocaleString('vi-VN')}đ` : ''}
                  </div>
                </div>
              )}
            </div>

            {/* Popover Footer Actions */}
            <div className="p-3 bg-slate-50 dark:bg-slate-800/90 border-t border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const currentTrip = detailPopoverTrip;
                    setDetailPopoverTrip(null);
                    setSelectedTripForAction(currentTrip);
                  }}
                  className="px-3 py-1.5 rounded-xl text-xs font-bold bg-primary-50 dark:bg-primary-950/60 text-primary-700 dark:text-primary-300 border border-primary-200 dark:border-primary-800 hover:bg-primary-100 transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeftRight size={13} />
                  <span>Đổi Xe Nhanh</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const currentTrip = detailPopoverTrip;
                    setDetailPopoverTrip(null);
                    setExternalModalTrip(currentTrip);
                  }}
                  className="px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white flex items-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <Truck size={13} />
                  <span>Thuê Xe Ngoài</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    printDispatchOrders([detailPopoverTrip], customers, helpers, vehicles || [], { paperSize: 'A5' });
                  }}
                  className="px-3 py-1.5 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-1.5 shadow-xs cursor-pointer"
                  title="In Lệnh điều xe & Phiếu giao hàng khổ A5/A4"
                >
                  <Printer size={13} />
                  <span>In Lệnh (A5)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    toggleTransfer(detailPopoverTrip);
                    setDetailPopoverTrip(prev => prev ? { ...prev, isTransfer: !prev.isTransfer } : null);
                  }}
                  className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                    detailPopoverTrip.isTransfer
                      ? 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950 dark:text-amber-200'
                      : 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-700 dark:text-slate-300'
                  }`}
                  title="Bật hoặc tắt chế độ Tăng bo"
                >
                  {detailPopoverTrip.isTransfer ? '⚡ Đang Bật Bo' : 'Bật Tăng Bo'}
                </button>
              </div>

              <button
                type="button"
                onClick={() => setDetailPopoverTrip(null)}
                className="px-4 py-1.5 rounded-xl text-xs font-bold bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Smart Multi-drop Clustering Modal */}
      <SmartClusterModal
        isOpen={showSmartCluster}
        onClose={() => setShowSmartCluster(false)}
        trips={trips}
        setTrips={setTrips}
        customers={customers}
        setAuditLogs={setAuditLogs}
      />

      {/* Zalo Dispatch Modal */}
      <ZaloDispatchModal
        isOpen={showZaloModal}
        onClose={() => setShowZaloModal(false)}
        trips={trips}
        customers={customers}
        helpers={helpers}
        initialDate={selectedDate}
        initialDriver={zaloTargetDriver}
        settings={activeSettings}
        onNavigateToSettings={() => onNavigateTab && onNavigateTab('settings')}
      />

      {/* Professional Transportation PDF Export Modal (In Ấn / Gửi Zalo) */}
      <DispatchPdfModal
        isOpen={showPdfModal}
        onClose={() => setShowPdfModal(false)}
        trips={trips}
        customers={customers}
        helpers={helpers}
        selectedDate={selectedDate}
        defaultDriver={filterDriver === 'all' ? undefined : filterDriver}
        driversList={dynamicDrivers.filter(d => d !== 'Chưa xếp xe')}
      />

      {/* Daily Driver Technical & Safety Inspection Checklist Modal */}
      <DailyVehicleChecklistModal
        isOpen={isInspectionModalOpen}
        onClose={() => setIsInspectionModalOpen(false)}
        vehicles={vehicles}
        drivers={drivers}
        inspections={inspections}
        setInspections={setInspections}
        defaultVehiclePlate={inspectionTargetPlate}
      />

      <ExternalDispatchModal
        isOpen={!!externalModalTrip}
        onClose={() => setExternalModalTrip(null)}
        trip={externalModalTrip}
        customers={customers}
        externalCarriers={externalCarriers}
        setExternalCarriers={setExternalCarriers}
        onAssignExternalDispatch={handleAssignExternalDispatch}
        onOpenCarrierDirectory={onNavigateTab ? () => onNavigateTab('fleet-drivers') : undefined}
      />

      <ConfirmDialog
        open={!!aiReplaceConfirm}
        title={`Đề xuất thay bằng xe ${aiReplaceConfirm?.suggestedDriver || ''}`}
        message={`Lý do: ${aiReplaceConfirm?.reason || ''}\n\nBạn có muốn chuyển toàn bộ chuyến của ${aiReplaceConfirm?.missingDriver || ''} sang xe ${aiReplaceConfirm?.suggestedDriver || ''} ngay không?`}
        confirmLabel="Chuyển chuyến ngay"
        variant="info"
        onCancel={() => setAiReplaceConfirm(null)}
        onConfirm={() => {
          if (aiReplaceConfirm) {
            setTrips(prev => prev.map(t => {
              if (t.date === selectedDate && (t.driver || 'Chưa xếp xe') === aiReplaceConfirm.missingDriver) {
                return { ...t, driver: aiReplaceConfirm.suggestedDriver };
              }
              return t;
            }));
            toast.success(`Đã chuyển toàn bộ chuyến của ${aiReplaceConfirm.missingDriver} sang xe ${aiReplaceConfirm.suggestedDriver}`);
            setAiReplaceConfirm(null);
          }
        }}
      />
    </div>
  );
}
