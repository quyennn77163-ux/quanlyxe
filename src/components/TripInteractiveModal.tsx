import React, { useState, useEffect, useMemo } from 'react';
import { Trip, Customer, Helper, Driver, Vehicle } from '../types';
import { 
  X, Check, Truck, Users, Calendar, MapPin, Package, 
  Warehouse, Sparkles, Mic, MicOff, AlertCircle, Save, Plus, ArrowRight,
  ShieldCheck, CheckCircle2
} from 'lucide-react';
import Select from 'react-select';
import CreatableSelect from 'react-select/creatable';
import toast from 'react-hot-toast';
import { autoSuggestHelpers } from '../utils/helperLogic';
import { 
  parseWarehouseString, 
  formatWarehouseString, 
  getWarehouseDisplayLabel, 
  getWarehouseBadgeColor 
} from '../utils/warehouse';
import CustomerDispatchSuggestionCard from './CustomerDispatchSuggestionCard';
import { getLocalDateString } from '../utils/date';
import { getRecommendedExternalTiers } from '../utils/externalCarrierUtils';
import { getTripKg } from '../utils/calculations';

interface SaveTripOptions {
  andContinue?: boolean;
  openExternalDispatch?: boolean;
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSave: (tripData: Partial<Trip>, options?: boolean | SaveTripOptions) => void;
  initialTrip?: Partial<Trip>;
  isEdit?: boolean;
  customers: Customer[];
  setCustomers?: React.Dispatch<React.SetStateAction<Customer[]>>;
  helpers: Helper[];
  allTrips: Trip[];
  driverDailyStats?: Record<string, { trips: number; bags: number }>;
  defaultDate?: string;
  onDelete?: (tripId: string) => void;
  drivers?: Driver[];
  vehicles?: Vehicle[];
  onOpenExternalDispatchModal?: (trip: Partial<Trip>) => void;
}

const FALLBACK_DRIVERS = [
  { name: 'Thắng', desc: 'Xe 8T Isuzu' },
  { name: 'Sương', desc: 'Xe 5T Hino' },
  { name: 'Thuận', desc: 'Xe 8T Hyundai' },
  { name: 'Tình', desc: 'Xe 5T Isuzu' },
  { name: 'Hưng', desc: 'Xe 15T 3 chân' },
  { name: 'Tường', desc: 'Xe 5T Thaco' },
  { name: 'Thu', desc: 'Xe 8T Hino' },
  { name: 'Khách', desc: 'Xe ngoài / Tự chở' },
  { name: 'Chưa xếp xe', desc: 'Lên lịch trước' },
];

const WAREHOUSE_OPTIONS = [
  'Kho A', 'Kho B', 'Kho C', 'Kho A C', 'Kho A B C', 'Kho Ngoài'
];

const COMMON_BAGS = [80, 100, 120, 200, 272, 308, 400];

export default function TripInteractiveModal({
  isOpen,
  onClose,
  onSave,
  initialTrip,
  isEdit = false,
  customers,
  setCustomers,
  helpers,
  allTrips,
  driverDailyStats = {},
  defaultDate,
  onDelete,
  drivers = [],
  vehicles = [],
  onOpenExternalDispatchModal
}: Props) {
  const todayStr = defaultDate || getLocalDateString();

  const [trip, setTrip] = useState<Partial<Trip>>({
    date: todayStr,
    driver: '',
    vehicle: '',
    tripNumber: 1,
    bags: 100,
    unitType: 'bao25',
    customKg: 0,
    customerId: '',
    warehouse: 'Kho A',
    helperIds: [],
    note: '',
    isTransfer: false,
    transferDriver: ''
  });

  const [formError, setFormError] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isExternalHireSelected, setIsExternalHireSelected] = useState(false);

  // Sync state when modal opens or initialTrip changes
  useEffect(() => {
    if (isOpen) {
      if (initialTrip) {
        setTrip({
          ...initialTrip,
          date: initialTrip.date || todayStr,
          vehicle: initialTrip.vehicle || '',
          tripNumber: initialTrip.tripNumber || 1,
          bags: initialTrip.bags !== undefined ? initialTrip.bags : 100,
          unitType: initialTrip.unitType || 'bao25',
          helperIds: initialTrip.helperIds || (initialTrip.helperId ? [initialTrip.helperId] : [])
        });
        setIsExternalHireSelected(
          Boolean(initialTrip.externalDispatch) || initialTrip.vehicle === 'Xe Ngoài'
        );
      } else {
        const firstActiveDriver = (drivers || []).find(d => d.status === 'active');
        const defaultDriverName = firstActiveDriver ? firstActiveDriver.name : 'Thắng';
        const defaultPlate = firstActiveDriver?.defaultVehiclePlate || '';
        setTrip({
          date: todayStr,
          driver: defaultDriverName,
          vehicle: defaultPlate,
          tripNumber: 1,
          bags: 100,
          unitType: 'bao25',
          customKg: 0,
          customerId: customers[0]?.id || '',
          warehouse: 'Kho A',
          helperIds: [],
          note: '',
          isTransfer: false,
          transferDriver: ''
        });
        setIsExternalHireSelected(false);
      }
      setFormError('');
    }
  }, [isOpen, initialTrip, todayStr, customers, drivers]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Selected customer info
  const resolvedCustomer = useMemo(() => {
    if (trip.customerId) {
      return customers.find(c => c.id === trip.customerId);
    }
    if (trip.customerName) {
      return customers.find(c => c.name.toLowerCase() === trip.customerName?.toLowerCase());
    }
    return undefined;
  }, [customers, trip.customerId, trip.customerName]);
  const selectedCustomer = resolvedCustomer;

  const handleApplyCustomerSuggestion = (suggestion: {
    driverName?: string;
    vehiclePlate?: string;
    helperCount?: number;
  }) => {
    setTrip(prev => {
      const updated = { ...prev };
      if (suggestion.driverName) {
        updated.driver = suggestion.driverName;
        const matched = (drivers || []).find(d => d.name === suggestion.driverName);
        if (matched?.defaultVehiclePlate) {
          updated.vehicle = matched.defaultVehiclePlate;
        }
      }
      if (suggestion.vehiclePlate) {
        updated.vehicle = suggestion.vehiclePlate;
      }
      if (typeof suggestion.helperCount === 'number') {
        if (suggestion.helperCount === 0) {
          updated.helperIds = [];
        } else if (helpers && helpers.length > 0) {
          updated.helperIds = helpers.slice(0, suggestion.helperCount).map(h => h.id);
        }
      }
      return updated;
    });
    toast.success('Đã áp dụng đề xuất xe & tài xế phù hợp!');
  };

  // Quick frequent customers
  const frequentCustomers = customers.slice(0, 6);

  // Dynamic active drivers list (Preserving past history on edit if inactive)
  const selectableDrivers = useMemo(() => {
    const list: Array<{ id: string; name: string; desc: string; defaultVehiclePlate?: string; isInactiveHistory?: boolean }> = [];

    // Filter active drivers from store
    const activeFromStore = (drivers || []).filter(d => d.status === 'active');

    let hasTripDriver = false;
    activeFromStore.forEach(d => {
      if (d.name === trip.driver) hasTripDriver = true;
      list.push({
        id: d.id,
        name: d.name,
        desc: d.defaultVehiclePlate ? `Xe ${d.defaultVehiclePlate}` : (d.notes || 'Tài xế'),
        defaultVehiclePlate: d.defaultVehiclePlate
      });
    });

    // In edit mode, if trip driver is inactive, include them with a badge
    if (isEdit && trip.driver && !hasTripDriver && trip.driver !== 'Khách' && trip.driver !== 'Chưa xếp xe') {
      list.unshift({
        id: `inactive-${trip.driver}`,
        name: trip.driver,
        desc: 'Đã ngưng hợp tác (Bảo toàn lịch sử)',
        isInactiveHistory: true
      });
    }

    // Fallback if list empty
    if (list.length === 0) {
      FALLBACK_DRIVERS.forEach(fd => {
        list.push({
          id: fd.name,
          name: fd.name,
          desc: fd.desc
        });
      });
    }

    // Ensure 'Khách' and 'Chưa xếp xe' exist at the end
    if (!list.some(d => d.name === 'Khách')) {
      list.push({ id: 'guest', name: 'Khách', desc: 'Xe ngoài / Tự chở', defaultVehiclePlate: 'Xe Ngoài' });
    }
    if (!list.some(d => d.name === 'Chưa xếp xe')) {
      list.push({ id: 'unassigned', name: 'Chưa xếp xe', desc: 'Lên lịch trước', defaultVehiclePlate: '' });
    }

    return list;
  }, [drivers, isEdit, trip.driver]);

  // Active company vehicles
  const selectableVehicles = useMemo(() => {
    return (vehicles || []).filter(v => v.status !== 'inactive');
  }, [vehicles]);

  if (!isOpen) return null;

  const getVehicleTonnage = (plate?: string) => {
    if (!plate) return '';
    const v = (vehicles || []).find(veh => veh.plate === plate);
    return v?.tonnageTon ? `${v.tonnageTon}T` : '';
  };

  // Auto calculate trip number when driver changes (if new trip)
  const handleSelectDriver = (driverItem: { name: string; defaultVehiclePlate?: string }) => {
    const driverName = driverItem.name;
    setIsExternalHireSelected(false);
    let nextVehicle = driverItem.defaultVehiclePlate || '';
    if (driverName === 'Khách') {
      nextVehicle = 'Xe Ngoài';
    } else if (driverName === 'Chưa xếp xe') {
      nextVehicle = '';
    }

    if (!isEdit && driverName && driverName !== 'Chưa xếp xe' && driverName !== 'Khách') {
      const existingToday = allTrips.filter(t => t.date === trip.date && t.driver === driverName);
      const maxTrip = existingToday.reduce((max, t) => Math.max(max, t.tripNumber), 0);
      const nextTripNum = maxTrip + 1;
      setTrip(prev => ({ ...prev, driver: driverName, vehicle: nextVehicle, tripNumber: nextTripNum }));
    } else {
      setTrip(prev => ({ ...prev, driver: driverName, vehicle: nextVehicle }));
    }
  };

  const handleSelectExternalHire = () => {
    setIsExternalHireSelected(true);
    if (!isEdit) {
      const existingExternalToday = allTrips.filter(t => t.date === trip.date && t.driver === 'Khách');
      const maxTrip = existingExternalToday.reduce((max, t) => Math.max(max, t.tripNumber), 0);
      setTrip(prev => ({
        ...prev,
        driver: 'Khách',
        vehicle: prev.externalDispatch?.vehiclePlate || 'Xe Ngoài',
        tripNumber: maxTrip + 1
      }));
    } else {
      setTrip(prev => ({
        ...prev,
        driver: 'Khách',
        vehicle: prev.externalDispatch?.vehiclePlate || 'Xe Ngoài'
      }));
    }
  };

  const isExternalFlowActive =
    isExternalHireSelected || trip.vehicle === 'Xe Ngoài' || Boolean(trip.externalDispatch);

  // Helper toggle
  const toggleHelper = (helperId: string) => {
    const current = trip.helperIds || [];
    if (current.includes(helperId)) {
      setTrip(prev => ({ ...prev, helperIds: current.filter(id => id !== helperId) }));
    } else {
      setTrip(prev => ({ ...prev, helperIds: [...current, helperId] }));
    }
  };

  // Auto-suggest helpers
  const handleAutoSuggestHelpers = () => {
    if (!trip.driver || !trip.bags) {
      toast.error('Vui lòng chọn tài xế và nhập số bao trước.');
      return;
    }
    const suggested = autoSuggestHelpers(
      trip.driver,
      trip.tripNumber || 1,
      Number(trip.bags) || 0,
      allTrips,
      helpers,
      trip.date || todayStr
    );
    if (suggested && suggested.length > 0) {
      setTrip(prev => ({ ...prev, helperIds: suggested }));
      const names = suggested.map(id => helpers.find(h => h.id === id)?.name).filter(Boolean).join(', ');
      toast.success(`Đã tự động ghép lơ xe: ${names}`);
    } else {
      toast('Không tìm thấy lơ xe phù hợp xoay ca.');
    }
  };

  // Speech to text for notes
  const startListening = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast.error('Trình duyệt không hỗ trợ nhận diện giọng nói');
      return;
    }
    try {
      const recognition = new SpeechRecognition();
      recognition.lang = 'vi-VN';
      recognition.continuous = false;
      recognition.interimResults = false;

      recognition.onstart = () => setIsListening(true);
      recognition.onend = () => setIsListening(false);
      recognition.onerror = () => setIsListening(false);

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setTrip(prev => ({
          ...prev,
          note: prev.note ? `${prev.note} ${transcript}` : transcript
        }));
        toast.success(`Đã nhận: "${transcript}"`);
      };

      recognition.start();
    } catch {
      setIsListening(false);
    }
  };

  const handleSubmit = (andContinue: boolean = false, openExternalDispatch: boolean = false) => {
    const resolvedTrip: Partial<Trip> = isExternalFlowActive
      ? {
          ...trip,
          driver: 'Khách',
          vehicle: trip.vehicle || 'Xe Ngoài'
        }
      : trip;

    if (!resolvedTrip.driver) {
      setFormError('Vui lòng chọn tài xế hoặc Thuê Xe Ngoài');
      return;
    }
    if (!resolvedTrip.customerId && !resolvedTrip.customerName) {
      setFormError('Vui lòng chọn hoặc nhập khách hàng');
      return;
    }
    if (!resolvedTrip.bags || Number(resolvedTrip.bags) <= 0) {
      setFormError('Vui lòng nhập số bao hợp lệ (> 0)');
      return;
    }
    if (resolvedTrip.unitType === 'tui' && (!resolvedTrip.customKg || Number(resolvedTrip.customKg) <= 0)) {
      setFormError('Vui lòng nhập tổng số KG hợp lệ');
      return;
    }

    setFormError('');
    onSave(resolvedTrip, { andContinue, openExternalDispatch });

    if (andContinue) {
      // Keep date, advance trip number or reset fields
      setIsExternalHireSelected(false);
      setTrip(prev => ({
        ...prev,
        driver: '',
        vehicle: '',
        tripNumber: 1,
        bags: 100,
        customerId: '',
        customerName: undefined,
        note: '',
        helperIds: []
      }));
      toast.success('Đã lưu! Hãy tiếp tục thêm chuyến tiếp theo.');
    } else {
      onClose();
    }
  };

  const isEditMode = Boolean(isEdit);
  const isDarkMode = typeof document !== 'undefined' && document.documentElement.classList.contains('dark');

  // Dynamic theme tokens to distinctly differentiate Add vs Edit modes
  const theme = isEditMode ? {
    accentColor: '#2563eb', // Royal Blue
    accentBg: isDarkMode ? '#1e3a8a' : '#eff6ff',
    accentBorder: 'border-blue-600 dark:border-blue-500',
    accentRing: 'ring-blue-500/25',
    accentText: 'text-blue-700 dark:text-blue-400',
    accentBgLight: 'bg-blue-50 dark:bg-blue-950/60',
    accentBorderLight: 'border-blue-200 dark:border-blue-800',
    cardActive: 'border-blue-600 dark:border-blue-500 bg-blue-50/70 dark:bg-blue-950/50 shadow-sm ring-2 ring-blue-500/25 text-blue-950 dark:text-blue-100',
    badgeText: 'CHẾ ĐỘ CHỈNH SỬA • CẬP NHẬT DỮ LIỆU',
    badgeClass: 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800',
    title: 'Chỉnh Sửa Chi Tiết Chuyến Xe',
    subTitle: 'Cập nhật lại thông tin tài xế, chuyến số, kho bãi hoặc lơ xe của chuyến hiện có.',
    topBarGradient: 'bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500',
    activeCheckBg: 'bg-blue-600 text-white',
    pillActive: 'bg-blue-600 text-white shadow-sm ring-1 ring-blue-600',
    quickChipActive: 'border-blue-600 bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-bold',
    saveBtn: 'bg-gradient-to-r from-blue-600 to-indigo-700 hover:from-blue-700 hover:to-indigo-800 text-white shadow-md shadow-blue-500/25',
    saveBtnText: 'Lưu Thay Đổi Chuyến Xe',
    focusRing: 'focus:border-blue-600 focus:ring-4 focus:ring-blue-500/15',
    focusRingSm: 'focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20',
  } : {
    accentColor: '#b85a53', // Warm Terracotta
    accentBg: isDarkMode ? '#451a18' : '#fdf4f2',
    accentBorder: 'border-[#b85a53] dark:border-[#d8776f]',
    accentRing: 'ring-[#b85a53]/25',
    accentText: 'text-[#b85a53] dark:text-[#e5928b]',
    accentBgLight: 'bg-[#fcedea] dark:bg-[#3d1b18]',
    accentBorderLight: 'border-[#f7d5cf] dark:border-[#7c352f]',
    cardActive: 'border-[#b85a53] dark:border-[#d8776f] bg-[#fdf4f2] dark:bg-[#3d1b18]/80 shadow-sm ring-2 ring-[#b85a53]/25 text-[#7c2d28] dark:text-rose-100',
    badgeText: 'CHẾ ĐỘ THÊM MỚI • TẠO CHUYẾN XE',
    badgeClass: 'bg-[#fcedea] dark:bg-[#3d1b18] text-[#b85a53] dark:text-[#e5928b] border-[#f7d5cf] dark:border-[#7c352f]',
    title: 'Thêm Chuyến Mới & Xếp Xe Nhanh',
    subTitle: 'Chọn nhanh tài xế, chuyến C1–C4, kho lấy hàng, thông tin khách hàng và ghép lơ xe trực quan không cần gõ phím nhiều.',
    topBarGradient: 'bg-gradient-to-r from-[#b85a53] via-amber-600 to-rose-500',
    activeCheckBg: 'bg-[#b85a53] text-white',
    pillActive: 'bg-[#b85a53] text-white shadow-sm ring-1 ring-[#b85a53]',
    quickChipActive: 'border-[#b85a53] bg-[#fdf4f2] dark:bg-[#3d1b18] text-[#b85a53] dark:text-[#e5928b] font-bold',
    saveBtn: 'bg-gradient-to-r from-[#b85a53] to-[#9c453f] hover:from-[#a64e47] hover:to-[#8c3b36] text-white shadow-md shadow-[#b85a53]/25',
    saveBtnText: 'Lưu Chuyến Xe',
    focusRing: 'focus:border-[#b85a53] focus:ring-4 focus:ring-[#b85a53]/15',
    focusRingSm: 'focus:border-[#b85a53] focus:ring-2 focus:ring-[#b85a53]/20',
  };

  return (
    <div 
      id="trip-interactive-modal-overlay" 
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-2 sm:p-4 overflow-y-auto animate-in fade-in duration-200"
      onClick={e => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div 
        id="trip-interactive-modal-container"
        className="bg-[#faf9f6] dark:bg-slate-900 w-full max-w-5xl xl:max-w-6xl rounded-2xl border border-stone-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col my-auto max-h-[95vh] text-stone-800 dark:text-slate-100"
      >
        {/* Top Status Gradient Strip */}
        <div className={`h-1.5 w-full shrink-0 ${theme.topBarGradient}`} />

        {/* Compact Header Bar */}
        <div className={`px-4 sm:px-5 py-2.5 border-b border-stone-200 dark:border-slate-800 ${isEditMode ? 'bg-blue-50/40 dark:bg-blue-950/30' : 'bg-white dark:bg-slate-900'} flex items-center justify-between shrink-0`}>
          <div className="flex items-center gap-2.5 flex-wrap">
            <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${theme.activeCheckBg}`}>
              <Truck size={15} />
            </div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm sm:text-base font-black text-stone-900 dark:text-white tracking-tight uppercase">
                {theme.title}
              </h2>
              <span className={`px-2 py-0.5 rounded-full border text-[10px] font-black uppercase tabular-nums ${theme.badgeClass}`}>
                {isEditMode ? `Cập nhật C${trip.tripNumber}` : 'Thêm mới'}
              </span>
            </div>
            {/* Live Breadcrumb Header Badge */}
            <div className="hidden md:flex items-center gap-1.5 text-xs text-stone-500 dark:text-slate-300 font-medium bg-stone-100/80 dark:bg-slate-800 px-2.5 py-0.5 rounded-lg border border-stone-200/60 dark:border-slate-700 ml-1 tabular-nums">
              <span>📅 {trip.date || todayStr}</span>
              <span>•</span>
              <span className="font-bold text-stone-800 dark:text-slate-100">🚛 {trip.driver || 'Chưa chọn tài xế'}</span>
              {trip.vehicle && <span className="font-mono text-stone-600 dark:text-slate-300">({trip.vehicle})</span>}
              <span>•</span>
              <span className="font-bold text-stone-800 dark:text-slate-100">⏱️ C{trip.tripNumber || 1}</span>
            </div>
          </div>

          <button
            id="trip-modal-close-btn"
            type="button"
            onClick={onClose}
            className="text-stone-400 hover:text-stone-700 dark:hover:text-white p-2 rounded-lg hover:bg-stone-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            title="Đóng cửa sổ (Esc)"
          >
            <X size={18} />
          </button>
        </div>

        {/* Informative Status Banner for Edit Mode */}
        {isEditMode && (
          <div className="px-5 py-1.5 bg-blue-50/80 dark:bg-blue-950/40 border-b border-blue-200 dark:border-blue-800 text-xs text-blue-900 dark:text-blue-200 flex items-center justify-between shrink-0 tabular-nums">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-blue-600 dark:bg-blue-400"></span>
              <span>Đang sửa chuyến: <strong>{trip.date}</strong> • Tài xế: <strong>{trip.driver || 'Chưa chọn'}</strong> • Chuyến: <strong>C{trip.tripNumber}</strong> ({trip.bags} bao)</span>
            </div>
          </div>
        )}

        {/* Scrollable Body - 2 Balanced Logistics Columns */}
        <div className="p-3.5 sm:p-4 flex-1 overflow-y-auto">
          {formError && (
            <div className="mb-2.5 bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 px-3 py-2 rounded-xl border border-rose-200 dark:border-rose-800 text-xs font-semibold flex items-center gap-2 animate-in fade-in">
              <AlertCircle size={14} className="shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 sm:gap-4 items-start">
            {/* ======================================================== */}
            {/* CỘT TRÁI: NGUỒN LỰC VẬN TẢI (Tài xế, Xe, Chuyến, Kho, Lơ) */}
            {/* ======================================================== */}
            <div className="space-y-3 bg-white dark:bg-slate-950/60 p-3 sm:p-3.5 rounded-2xl border border-stone-200 dark:border-slate-800 shadow-2xs">
              {/* Header Cột Trái */}
              <div className="flex items-center justify-between pb-1.5 border-b border-stone-100 dark:border-slate-800">
                <span className="text-[11px] font-black uppercase tracking-wider text-stone-700 dark:text-slate-200 flex items-center gap-1.5">
                  <Truck size={13} className={theme.accentText} />
                  <span>1. Tài Xế & Phương Tiện</span>
                </span>
                <span className="text-[10px] text-stone-400 dark:text-slate-400 font-medium">Bấm 1 chạm để chọn</span>
              </div>

              {/* Lưới Tài Xế 4 cột + Thẻ Thuê Xe Ngoài ngay tại chỗ */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {selectableDrivers.map(driverItem => {
                  const isDriverActive =
                    driverItem.name === 'Khách'
                      ? trip.driver === 'Khách' && !isExternalFlowActive
                      : trip.driver === driverItem.name && !isExternalHireSelected;
                  const stat = driverDailyStats[driverItem.name];
                  const tripsToday = stat?.trips || 0;
                  const tonnage = getVehicleTonnage(driverItem.defaultVehiclePlate);

                  return (
                    <button
                      key={driverItem.name}
                      type="button"
                      onClick={() => handleSelectDriver(driverItem)}
                      className={`px-2.5 py-2 rounded-xl border-2 text-left transition-all cursor-pointer relative flex flex-col justify-between ${
                        isDriverActive
                          ? `${theme.cardActive} ring-2`
                          : driverItem.isInactiveHistory
                          ? 'border-amber-200 dark:border-amber-800 bg-amber-50/40 dark:bg-amber-950/40 hover:bg-amber-100/50 dark:hover:bg-amber-950/70'
                          : 'border-stone-200 dark:border-slate-700 bg-stone-50/60 dark:bg-slate-800/80 hover:border-stone-300 dark:hover:border-slate-600 hover:bg-white dark:hover:bg-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between w-full">
                        <span className={`font-black text-xs ${isDriverActive ? theme.accentText : 'text-stone-800 dark:text-slate-100'}`}>
                          {driverItem.name === 'Khách' ? 'Khách tự chở' : driverItem.name}
                        </span>
                        {isDriverActive ? (
                          <div className={`w-4 h-4 rounded-full ${theme.activeCheckBg} flex items-center justify-center shrink-0`}>
                            <Check size={10} strokeWidth={3} />
                          </div>
                        ) : tripsToday > 0 ? (
                          <span className="px-1.5 py-0.5 rounded bg-stone-200/80 dark:bg-slate-700 text-stone-700 dark:text-slate-200 font-bold text-[10px] tabular-nums">
                            {tripsToday}C
                          </span>
                        ) : null}
                      </div>
                      <div className="text-[10px] text-stone-500 dark:text-slate-400 font-mono truncate mt-0.5 tabular-nums">
                        {driverItem.name === 'Khách'
                          ? 'Khách tự lấy hàng'
                          : `${driverItem.defaultVehiclePlate || driverItem.desc} ${tonnage ? `• ${tonnage}` : ''}`}
                      </div>
                    </button>
                  );
                })}

                {/* Card Thuê Xe Ngoài hiển thị trực tiếp ngay cùng Tài Xế & Phương Tiện */}
                <button
                  type="button"
                  onClick={handleSelectExternalHire}
                  className={`px-2.5 py-2 rounded-xl border-2 text-left transition-all cursor-pointer relative flex flex-col justify-between ${
                    isExternalFlowActive
                      ? 'border-amber-500 dark:border-amber-400 bg-amber-50 dark:bg-amber-950/50 ring-2 ring-amber-500/25 text-amber-950 dark:text-amber-100 shadow-xs'
                      : 'border-amber-300/80 dark:border-amber-700/70 bg-amber-50/40 dark:bg-amber-950/20 hover:border-amber-500 hover:bg-amber-50 dark:hover:bg-amber-950/40'
                  }`}
                >
                  <div className="flex items-center justify-between w-full gap-1">
                    <span className={`font-black text-xs ${isExternalFlowActive ? 'text-amber-800 dark:text-amber-200' : 'text-amber-900 dark:text-amber-200'}`}>
                      Thuê Xe Ngoài
                    </span>
                    {isExternalFlowActive ? (
                      <div className="w-4 h-4 rounded-full bg-amber-600 text-white flex items-center justify-center shrink-0">
                        <Check size={10} strokeWidth={3} />
                      </div>
                    ) : (
                      <span className="text-[10px] font-bold text-amber-700 dark:text-amber-300">
                        App
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] text-amber-700/90 dark:text-amber-300/90 truncate mt-0.5 font-medium">
                    Lalamove • Nhà xe vệ tinh
                  </div>
                </button>
              </div>

              {/* Mini Xe Strip */}
              <div className="flex items-center justify-between gap-2 text-[11px] bg-stone-50 dark:bg-slate-800/80 px-2.5 py-1.5 rounded-xl border border-stone-200/80 dark:border-slate-700">
                <div className="flex items-center gap-1.5">
                  <span className="text-stone-500 dark:text-slate-400 font-bold text-[10px] uppercase">Biển số xe:</span>
                  <span className="font-mono font-black text-stone-900 dark:text-white bg-white dark:bg-slate-900 px-2 py-0.5 rounded-md border border-stone-300 dark:border-slate-600 text-xs tabular-nums">
                    {trip.vehicle || 'Chưa gán xe'} {getVehicleTonnage(trip.vehicle) ? `(${getVehicleTonnage(trip.vehicle)})` : ''}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <select
                    value={trip.vehicle || ''}
                    onChange={e => {
                      const nextPlate = e.target.value;
                      if (nextPlate === 'Xe Ngoài') {
                        setIsExternalHireSelected(true);
                        setTrip(prev => ({
                          ...prev,
                          driver: 'Khách',
                          vehicle: 'Xe Ngoài'
                        }));
                      } else {
                        setIsExternalHireSelected(false);
                        setTrip(prev => ({ ...prev, vehicle: nextPlate }));
                      }
                    }}
                    className="text-[11px] font-mono bg-white dark:bg-slate-900 border border-stone-300 dark:border-slate-600 rounded-lg px-2 py-1.5 outline-none font-bold text-stone-700 dark:text-slate-200 cursor-pointer"
                  >
                    <option value="">-- Đổi xe khác --</option>
                    {selectableVehicles.map(v => (
                      <option key={v.id} value={v.plate}>
                        {v.plate} ({v.tonnageTon}T)
                      </option>
                    ))}
                    <option value="Xe Ngoài">Xe Ngoài (Thuê App / Nhà xe)</option>
                  </select>
                </div>
              </div>

              {isExternalFlowActive && (() => {
                const extKg = getTripKg(trip);
                const extTier = getRecommendedExternalTiers(extKg, selectedCustomer?.maxTonnageTon);
                return (
                  <div className="rounded-xl border border-amber-300 dark:border-amber-700/80 bg-amber-50/70 dark:bg-amber-950/30 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="space-y-0.5 min-w-0 flex-1">
                      <div className="font-bold text-amber-900 dark:text-amber-200">
                        Đang chọn Xe Ngoài · Đề xuất tải: {extTier.tierLabel} ({extTier.cargoTons}T)
                      </div>
                      {trip.externalDispatch ? (
                        <div className="text-[11px] text-amber-800 dark:text-amber-300 tabular-nums">
                          Đã chốt: <strong>{trip.externalDispatch.providerName}</strong>
                          {trip.externalDispatch.vehiclePlate ? ` · ${trip.externalDispatch.vehiclePlate}` : ''}
                          {trip.externalDispatch.driverPhone ? ` · ${trip.externalDispatch.driverPhone}` : ''}
                          {trip.externalDispatch.costVnd ? ` · ${trip.externalDispatch.costVnd.toLocaleString('vi-VN')}đ` : ''}
                        </div>
                      ) : (
                        <div className="text-[11px] text-amber-800 dark:text-amber-300">
                          Chọn xong khách hàng &amp; số bao bên phải rồi bấm nút <strong>Chuyển tiếp: Đặt App / Xe Ngoài</strong> ở góc dưới để chọn app &amp; in phiếu ngay.
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}

              {/* Hàng: Thứ Tự Chuyến & Kho Bãi Lấy Hàng */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-0.5">
                {/* Thứ tự chuyến */}
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-stone-500 dark:text-slate-400 uppercase tracking-wide block">
                    2. Thứ Tự Chuyến:
                  </span>
                  <div className="grid grid-cols-4 gap-1">
                    {[
                      { num: 1, label: 'C1' },
                      { num: 2, label: 'C2' },
                      { num: 3, label: 'C3' },
                      { num: 4, label: 'C4+' },
                    ].map(c => {
                      const isSelected = (trip.tripNumber || 1) === c.num;
                      return (
                        <button
                          key={c.num}
                          type="button"
                          onClick={() => setTrip(prev => ({ ...prev, tripNumber: c.num }))}
                          className={`py-2 rounded-lg text-xs font-bold transition-all text-center cursor-pointer border tabular-nums ${
                            isSelected
                              ? `${theme.pillActive} border-transparent`
                              : 'bg-stone-50 dark:bg-slate-800 text-stone-700 dark:text-slate-200 border-stone-200 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-700'
                          }`}
                        >
                          {c.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Kho bãi xuất hàng */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-stone-500 dark:text-slate-400 uppercase tracking-wide block">
                      3. Kho Lấy Hàng:
                    </span>
                    {trip.warehouse && (
                      <span className={`px-1.5 py-0.5 rounded font-bold border text-[9px] ${getWarehouseBadgeColor(trip.warehouse)}`}>
                        {getWarehouseDisplayLabel(trip.warehouse)}
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    {[
                      { key: 'A' as const, label: 'Kho A' },
                      { key: 'B' as const, label: 'Kho B' },
                      { key: 'C' as const, label: 'Kho C' },
                      { key: 'Ngoai' as const, label: 'Ngoài' },
                    ].map(item => {
                      const parsed = parseWarehouseString(trip.warehouse);
                      const isSelected = item.key === 'A' ? parsed.hasA :
                                         item.key === 'B' ? parsed.hasB :
                                         item.key === 'C' ? parsed.hasC : parsed.hasNgoai;

                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => {
                            const current = parseWarehouseString(trip.warehouse);
                            const updated = {
                              ...current,
                              hasA: item.key === 'A' ? !current.hasA : current.hasA,
                              hasB: item.key === 'B' ? !current.hasB : current.hasB,
                              hasC: item.key === 'C' ? !current.hasC : current.hasC,
                              hasNgoai: item.key === 'Ngoai' ? !current.hasNgoai : current.hasNgoai,
                            };
                            setTrip(prev => ({ ...prev, warehouse: formatWarehouseString(updated) }));
                          }}
                          className={`py-2 rounded-lg text-xs font-bold transition-all text-center cursor-pointer border ${
                            isSelected
                              ? `${theme.pillActive} border-transparent`
                              : 'bg-stone-50 dark:bg-slate-800 text-stone-700 dark:text-slate-200 border-stone-200 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-700'
                          }`}
                        >
                          {item.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Ghép Lơ Xe (Phụ xe) */}
              <div className="pt-1.5 border-t border-stone-100 dark:border-slate-800 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-stone-500 dark:text-slate-400 uppercase tracking-wide flex items-center gap-1">
                    <Users size={12} className="text-purple-600 dark:text-purple-400" />
                    <span>4. Ghép Lơ Xe (Phụ Xe):</span>
                  </span>
                  <button
                    type="button"
                    onClick={handleAutoSuggestHelpers}
                    className="px-2.5 py-1 bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 hover:bg-purple-100 dark:hover:bg-purple-900/60 border border-purple-200 dark:border-purple-800 rounded-lg text-[10px] font-bold flex items-center gap-1 transition-all cursor-pointer"
                  >
                    <Sparkles size={11} />
                    <span>AI Gợi ý</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {helpers.map(helper => {
                    const isSelected = (trip.helperIds || []).includes(helper.id);
                    return (
                      <button
                        key={helper.id}
                        type="button"
                        onClick={() => toggleHelper(helper.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 border cursor-pointer ${
                          isSelected
                            ? 'bg-purple-600 text-white border-purple-600 shadow-2xs'
                            : 'bg-stone-50 dark:bg-slate-800 text-stone-700 dark:text-slate-200 border-stone-200 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-700 hover:border-purple-300 dark:hover:border-purple-600'
                        }`}
                      >
                        <span>{helper.name}</span>
                        {isSelected && <Check size={11} strokeWidth={3} />}
                      </button>
                    );
                  })}
                  {(trip.helperIds || []).length === 0 && (
                    <span className="text-[10px] text-stone-400 dark:text-slate-500 italic ml-1">Không có lơ xe (Tài xế tự chở/kho bốc)</span>
                  )}
                </div>
              </div>
            </div>

            {/* ======================================================== */}
            {/* CỘT PHẢI: NHIỆM VỤ ĐƠN HÀNG (Khách hàng, Số bao, Ngày, Ghi chú) */}
            {/* ======================================================== */}
            <div className="space-y-3 bg-white dark:bg-slate-950/60 p-3 sm:p-3.5 rounded-2xl border border-stone-200 dark:border-slate-800 shadow-2xs">
              {/* Header Cột Phải */}
              <div className="flex items-center justify-between pb-1.5 border-b border-stone-100 dark:border-slate-800">
                <span className="text-[11px] font-black uppercase tracking-wider text-stone-700 dark:text-slate-200 flex items-center gap-1.5">
                  <Package size={13} className={theme.accentText} />
                  <span>2. Khách Hàng & Hàng Hóa</span>
                </span>
                <span className="text-[10px] text-stone-400 dark:text-slate-400 font-medium">Thông tin giao nhận</span>
              </div>

              {/* Khách hàng nhận hàng */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-stone-500 dark:text-slate-400 uppercase tracking-wide block">
                  5. Khách Hàng Nhận Hàng:
                </label>
                <CreatableSelect
                  options={customers.map(c => ({ 
                    value: c.id, 
                    label: `${c.name} ${c.distanceKm ? `(${c.distanceKm}km)` : ''}` 
                  }))}
                  value={
                    customers.find(c => c.id === trip.customerId)
                      ? {
                          value: trip.customerId,
                          label: `${customers.find(c => c.id === trip.customerId)?.name} (${customers.find(c => c.id === trip.customerId)?.distanceKm || 0}km)`
                        }
                      : trip.customerName
                      ? { value: 'custom', label: trip.customerName }
                      : null
                  }
                  onChange={(option: any) => {
                    if (!option) {
                      setTrip(prev => ({ ...prev, customerId: '', customerName: undefined }));
                    } else {
                      setTrip(prev => ({ ...prev, customerId: option.value, customerName: undefined }));
                    }
                  }}
                  onCreateOption={inputValue => {
                    const newId = `KH-${Date.now()}`;
                    const newCust = { id: newId, name: inputValue, address: '', distanceKm: 0 };
                    if (setCustomers) setCustomers(prev => [...prev, newCust]);
                    setTrip(prev => ({ ...prev, customerId: newId, customerName: inputValue }));
                  }}
                  formatCreateLabel={val => `+ Thêm khách hàng mới "${val}"`}
                  placeholder="Gõ tìm tên khách hàng..."
                  className="text-xs"
                  menuPortalTarget={typeof document !== 'undefined' ? document.body : undefined}
                  styles={{
                    menuPortal: base => ({ ...base, zIndex: 9999 }),
                    control: (base, state) => ({
                      ...base,
                      borderRadius: '0.75rem',
                      borderWidth: '1.5px',
                      borderColor: state.isFocused ? theme.accentColor : (isDarkMode ? '#334155' : '#e2e8f0'),
                      minHeight: '40px',
                      backgroundColor: isDarkMode ? '#0f172a' : 'white',
                      color: isDarkMode ? '#f1f5f9' : '#292524',
                      boxShadow: 'none'
                    }),
                    singleValue: base => ({ ...base, color: isDarkMode ? '#f1f5f9' : '#292524', fontWeight: 600 }),
                    input: base => ({ ...base, color: isDarkMode ? '#f1f5f9' : '#292524' }),
                    placeholder: base => ({ ...base, color: isDarkMode ? '#94a3b8' : '#a8a29e' }),
                    menu: base => ({
                      ...base,
                      borderRadius: '0.75rem',
                      overflow: 'hidden',
                      backgroundColor: isDarkMode ? '#1e293b' : 'white',
                      border: isDarkMode ? '1px solid #334155' : '1px solid #e2e8f0',
                      zIndex: 9999
                    }),
                    option: (base, state) => ({
                      ...base,
                      backgroundColor: state.isFocused ? theme.accentBg : (isDarkMode ? '#1e293b' : 'white'),
                      color: state.isFocused ? (isDarkMode ? '#f8fafc' : theme.accentColor) : (isDarkMode ? '#e2e8f0' : '#292524'),
                      fontWeight: state.isSelected ? 'bold' : 'normal',
                      cursor: 'pointer'
                    })
                  }}
                />

                {/* Inline Distance & Compact Rules */}
                <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] pt-0.5">
                  {selectedCustomer && selectedCustomer.distanceKm > 0 && (
                    <div className="text-[11px] text-stone-600 dark:text-slate-300 flex items-center gap-1 font-semibold tabular-nums">
                      <MapPin size={11} className={theme.accentText} />
                      <span>{selectedCustomer.distanceKm} km ({selectedCustomer.distanceKm * 2} km khứ hồi)</span>
                    </div>
                  )}
                  {selectedCustomer && (
                    <div className="flex-1 min-w-[200px]">
                      <CustomerDispatchSuggestionCard
                        customer={selectedCustomer}
                        currentDriver={trip.driver}
                        currentVehiclePlate={trip.vehicle}
                        currentHelperIds={trip.helperIds}
                        drivers={drivers}
                        vehicles={vehicles}
                        helpers={helpers}
                        compact={true}
                        onApplySuggestion={handleApplyCustomerSuggestion}
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Ngày xuất bến & Tăng bo */}
              <div className="space-y-1">
                <span className="text-[10px] font-bold text-stone-500 dark:text-slate-400 uppercase tracking-wide block">
                  6. Ngày Xuất Bến & Tăng Bo:
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <input
                    type="date"
                    className="border border-stone-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-bold text-stone-800 dark:text-slate-100 bg-white dark:bg-slate-900 outline-none w-36 focus:border-stone-500 dark:focus:border-slate-500 tabular-nums"
                    value={trip.date || todayStr}
                    onChange={e => setTrip(prev => ({ ...prev, date: e.target.value }))}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const d = new Date(); d.setDate(d.getDate() - 1);
                      setTrip(prev => ({ ...prev, date: getLocalDateString(d) }));
                    }}
                    className="px-2.5 py-1.5 bg-stone-100 dark:bg-slate-800 hover:bg-stone-200 dark:hover:bg-slate-700 text-stone-700 dark:text-slate-200 text-[11px] rounded-lg font-bold transition-colors cursor-pointer"
                  >
                    Hôm qua
                  </button>
                  <button
                    type="button"
                    onClick={() => setTrip(prev => ({ ...prev, date: getLocalDateString() }))}
                    className={`px-2.5 py-1.5 ${theme.accentBgLight} ${theme.accentText} text-[11px] rounded-lg font-bold hover:opacity-80 transition-colors cursor-pointer`}
                  >
                    Hôm nay
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const d = new Date(); d.setDate(d.getDate() + 1);
                      setTrip(prev => ({ ...prev, date: getLocalDateString(d) }));
                    }}
                    className="px-2.5 py-1.5 bg-stone-100 dark:bg-slate-800 hover:bg-stone-200 dark:hover:bg-slate-700 text-stone-700 dark:text-slate-200 text-[11px] rounded-lg font-bold transition-colors cursor-pointer"
                  >
                    Ngày mai
                  </button>

                  {/* Tăng bo checkbox */}
                  <label className="ml-auto flex items-center gap-1.5 cursor-pointer text-xs font-bold text-orange-700 dark:text-orange-300 bg-orange-50 dark:bg-orange-950/60 px-2.5 py-1.5 rounded-lg border border-orange-200 dark:border-orange-800">
                    <input
                      type="checkbox"
                      checked={trip.isTransfer || false}
                      onChange={e => setTrip(prev => ({ ...prev, isTransfer: e.target.checked }))}
                      className="w-3.5 h-3.5 rounded text-orange-600 accent-orange-500"
                    />
                    <span>Tăng bo</span>
                  </label>
                  {trip.isTransfer && (
                    <select
                      className="border border-orange-300 dark:border-orange-700 rounded-lg px-2 py-1.5 text-xs font-bold outline-none bg-white dark:bg-slate-900 text-orange-900 dark:text-orange-200"
                      value={trip.transferDriver || ''}
                      onChange={e => setTrip(prev => ({ ...prev, transferDriver: e.target.value }))}
                    >
                      <option value="">-- Xe bo --</option>
                      {selectableDrivers.map(d => (
                        <option key={d.name} value={d.name}>{d.name}</option>
                      ))}
                    </select>
                  )}
                </div>
              </div>

              {/* Số lượng bao & Quy cách hàng */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-stone-500 dark:text-slate-400 uppercase tracking-wide block">
                    7. Số Lượng Bao & Quy Cách Hàng:
                  </span>
                  <span className="text-[10px] text-stone-500 dark:text-slate-400 font-bold tabular-nums">
                    {trip.unitType === 'bao25' ? `Quy đổi: ${((Number(trip.bags) || 0) * 25).toLocaleString()} kg (${(((Number(trip.bags) || 0) * 25)/1000).toFixed(1)}T)` : ''}
                  </span>
                </div>

                {/* Hàng chip số bao nhanh */}
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                  {COMMON_BAGS.map(num => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setTrip(prev => ({ ...prev, bags: num }))}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all border cursor-pointer shrink-0 tabular-nums ${
                        Number(trip.bags) === num
                          ? `${theme.pillActive} border-transparent`
                          : 'bg-stone-50 dark:bg-slate-800 text-stone-700 dark:text-slate-200 border-stone-200 dark:border-slate-700 hover:bg-stone-100 dark:hover:bg-slate-700'
                      }`}
                    >
                      {num}b
                    </button>
                  ))}
                </div>

                {/* Inputs: Số lượng + Quy cách */}
                <div className="grid grid-cols-2 gap-2 pt-0.5">
                  <div className="relative">
                    <input
                      type="number"
                      min="1"
                      className="w-full border border-stone-300 dark:border-slate-700 rounded-xl px-3 py-2 text-sm font-black font-mono text-stone-900 dark:text-white bg-white dark:bg-slate-900 outline-none focus:border-stone-500 dark:focus:border-slate-500 tabular-nums"
                      value={trip.bags || ''}
                      onChange={e => setTrip(prev => ({ ...prev, bags: Number(e.target.value) }))}
                      placeholder="Số bao..."
                    />
                  </div>
                  <div>
                    <select
                      className="w-full border border-stone-300 dark:border-slate-700 rounded-xl px-2.5 py-2 text-xs font-bold text-stone-800 dark:text-slate-100 bg-white dark:bg-slate-900 outline-none focus:border-stone-500 dark:focus:border-slate-500"
                      value={trip.unitType || 'bao25'}
                      onChange={e => setTrip(prev => ({ ...prev, unitType: e.target.value as any }))}
                    >
                      <option value="bao25">Bao 25kg (Chuẩn)</option>
                      <option value="bao20">Bao 20kg</option>
                      <option value="tui">Túi / Hàng lẻ</option>
                    </select>
                  </div>
                </div>

                {trip.unitType === 'tui' && (
                  <div className="pt-0.5">
                    <input
                      type="number"
                      min="1"
                      className="w-full border border-stone-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-stone-800 dark:text-slate-100 bg-white dark:bg-slate-900 outline-none tabular-nums"
                      value={trip.customKg || ''}
                      onChange={e => setTrip(prev => ({ ...prev, customKg: Number(e.target.value) }))}
                      placeholder="Tổng số KG (VD: 2500)..."
                    />
                  </div>
                )}
              </div>

              {/* Ghi chú điều phối & Giọng nói */}
              <div className="space-y-1">
                <span className="text-[10px] font-bold text-stone-500 dark:text-slate-400 uppercase tracking-wide block">
                  8. Ghi Chú Giao Nhận (Nếu Có):
                </span>
                <div className="relative">
                  <input
                    type="text"
                    className="w-full border border-stone-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-stone-800 dark:text-slate-100 bg-white dark:bg-slate-900 outline-none pr-10 focus:border-stone-500 dark:focus:border-slate-500"
                    value={trip.note || ''}
                    onChange={e => setTrip(prev => ({ ...prev, note: e.target.value }))}
                    placeholder="VD: Giao trước 10h, gọi trước khi đến..."
                  />
                  <button
                    type="button"
                    onClick={startListening}
                    className={`absolute right-1.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg transition-all cursor-pointer ${
                      isListening
                        ? 'bg-rose-100 dark:bg-rose-950 text-rose-600 dark:text-rose-400 animate-pulse'
                        : 'text-stone-400 hover:text-stone-700 dark:hover:text-slate-200'
                    }`}
                    title="Đọc ghi chú bằng giọng nói"
                  >
                    {isListening ? <MicOff size={14} /> : <Mic size={14} />}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Action Footer Bar */}
        <div className="px-4 sm:px-5 py-3 bg-stone-50 dark:bg-slate-950 border-t border-stone-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 shrink-0">
          {/* Breadcrumb Live Status */}
          <div className="text-xs text-stone-600 dark:text-slate-300 font-medium hidden sm:flex items-center gap-1.5 truncate max-w-[55%] tabular-nums">
            <span className="font-bold text-stone-900 dark:text-white">
              {trip.driver ? `🚛 ${trip.driver}` : 'Chưa chọn tài xế'}
            </span>
            {trip.vehicle && <span className="font-mono text-stone-500 dark:text-slate-400">({trip.vehicle})</span>}
            <span>➜</span>
            <span className="font-bold text-stone-900 dark:text-white truncate">
              {selectedCustomer?.name || 'Khách hàng'}
            </span>
            <span>➜</span>
            <span className="font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-800 text-[11px]">
              {trip.bags} bao
            </span>
            <span>•</span>
            <span className="text-stone-500 dark:text-slate-400 text-[11px]">
              C{trip.tripNumber || 1} ({trip.warehouse || 'Kho'})
            </span>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center flex-wrap gap-2 ml-auto">
            <button
              id="trip-modal-cancel-btn"
              type="button"
              onClick={onClose}
              className="min-h-[40px] px-4 py-2 rounded-xl border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-stone-100 dark:hover:bg-slate-700 text-stone-700 dark:text-slate-200 text-xs font-bold transition-all cursor-pointer"
            >
              Hủy bỏ
            </button>

            {isEdit && onDelete && initialTrip?.id && (
              <button
                type="button"
                onClick={() => onDelete(initialTrip.id!)}
                className="min-h-[40px] px-4 py-2 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 text-xs font-bold transition-all cursor-pointer"
              >
                Xóa chuyến
              </button>
            )}

            {isExternalFlowActive ? (
              <button
                id="trip-modal-save-external-btn"
                type="button"
                onClick={() => handleSubmit(false, true)}
                className="min-h-[40px] px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <Truck size={14} />
                <span>Chuyển Tiếp: Đặt App / Xe Ngoài</span>
                <ArrowRight size={14} />
              </button>
            ) : (
              <>
                {!isEdit && (
                  <button
                    id="trip-modal-save-continue-btn"
                    type="button"
                    onClick={() => handleSubmit(true, false)}
                    className="min-h-[40px] px-4 py-2 rounded-xl bg-stone-800 dark:bg-slate-700 hover:bg-stone-900 dark:hover:bg-slate-600 text-white text-xs font-bold transition-all shadow-2xs flex items-center gap-1 cursor-pointer"
                  >
                    <Plus size={14} />
                    <span>Lưu &amp; Thêm Tiếp</span>
                  </button>
                )}

                <button
                  id="trip-modal-save-btn"
                  type="button"
                  onClick={() => handleSubmit(false, false)}
                  className={`min-h-[40px] px-5 py-2 rounded-xl ${theme.saveBtn} text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-xs`}
                >
                  <Save size={14} />
                  <span>{isEdit ? 'Lưu Thay Đổi' : 'Lưu Chuyến Xe'}</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
