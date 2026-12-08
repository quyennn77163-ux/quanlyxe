import React, { useState, useRef } from 'react';
import { getTripKg } from '../utils/calculations';
import { calculateHelperKPIs } from '../utils/helperLogic';
import { Customer, Trip, Helper, Driver, Vehicle, ExternalCarrier, ExternalDispatchInfo } from '../types';
import { Plus, Trash2, ClipboardList, Camera, Sparkles, Loader2, Mic, MicOff, AlertTriangle, Truck, MapPin, Users, Lightbulb, Edit3, FileSpreadsheet, Download, ChevronDown, ChevronUp, FileText, Filter, RotateCcw, LayoutGrid, TableProperties, Table, Webhook, Printer, SlidersHorizontal, ExternalLink } from 'lucide-react';
import SimpleAddTripWizard from '../components/SimpleAddTripWizard';
import TripInteractiveModal from '../components/TripInteractiveModal';
import { ExternalDispatchModal } from '../components/ExternalDispatchModal';
import { getWeekRange, formatDateVN, formatDateVNShort, getLocalDateString } from '../utils/date';
import { exportTripsToExcel, exportTripsToCSV } from '../utils/exportExcel';
import { sendZaloDispatchWebhook, formatZaloDispatchMessage } from '../utils/zaloWebhookService';
import { printDispatchOrders } from '../utils/dispatchOrderPrintUtils';
import { ConfirmDialog } from '../components/ConfirmDialog';

import Select from 'react-select';
import CreatableSelect from 'react-select/creatable';
import jsPDF from 'jspdf';
import { getPdfDoc } from '../utils/pdfHelper';
import autoTable from 'jspdf-autotable';
import { generateTransportationReportPDF, downloadPDF } from '../utils/pdfExportService';
import toast from 'react-hot-toast';
import { getWarehouseDisplayLabel, getWarehouseBadgeColor, parseWarehouseString, formatWarehouseString } from '../utils/warehouse';

interface Props {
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
  trips: Trip[];
  setTrips: React.Dispatch<React.SetStateAction<Trip[]>>;
  customers: Customer[];
  setCustomers?: React.Dispatch<React.SetStateAction<Customer[]>>;
  helpers: Helper[];
  setAuditLogs: React.Dispatch<React.SetStateAction<import('../types').AuditLog[]>>;
  setArchivedTrips?: React.Dispatch<React.SetStateAction<Trip[]>>;
  drivers?: Driver[];
  vehicles?: Vehicle[];
  externalCarriers?: ExternalCarrier[];
  setExternalCarriers?: React.Dispatch<React.SetStateAction<ExternalCarrier[]>>;
  onNavigateToTab?: (tab: string) => void;
}


const normalizeDriverName = (name: string, knownDrivers?: Driver[]) => {
  if (!name) return "Chưa xếp xe";
  const n = name.trim();
  if (['tính', 'tỉnh'].includes(n.toLowerCase()) || n === 'Tính' || n === 'Tỉnh') {
    return 'Tình';
  }
  
  const validDrivers = [
    ...(knownDrivers || []).map(d => d.name),
    "Thắng", "Sương", "Thuận", "Tình", "Hưng", "Tường", "Thu", "Khách", "Chưa xếp xe"
  ];
  // Case-insensitive exact match
  const matched = validDrivers.find(d => d.toLowerCase() === n.toLowerCase());
  
  return matched || n;
};

export default function Trips({ trips, setTrips, customers, setCustomers, helpers, setAuditLogs, setArchivedTrips, globalFilterMode = 'day', setGlobalFilterMode = () => {}, globalFilterDateStr = getLocalDateString(), setGlobalFilterDateStr = () => {}, globalFilterStartDate = getLocalDateString(), setGlobalFilterStartDate = () => {}, globalFilterEndDate = getLocalDateString(), setGlobalFilterEndDate = () => {}, globalCargoFilter = 'all', setGlobalCargoFilter = () => {}, drivers = [], vehicles = [], externalCarriers = [], setExternalCarriers, onNavigateToTab }: Props) {
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [isAddingSimple, setIsAddingSimple] = useState(false);
  const [isInteractiveModalOpen, setIsInteractiveModalOpen] = useState(false);
  const [editingTripModal, setEditingTripModal] = useState<Trip | null>(null);
  const [externalModalTrip, setExternalModalTrip] = useState<Trip | null>(null);
  const [formError, setFormError] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [duplicateConfirm, setDuplicateConfirm] = useState<{ mode: 'add' | 'edit'; id?: string; driverName: string; tripNumber: number } | null>(null);

  const [editTrip, setEditTrip] = useState<Partial<Trip>>({});

  const formatOptionLabel = ({ label }: any, { inputValue }: any) => {
    if (!inputValue) return label;
    const matchStart = label.toLowerCase().indexOf(inputValue.toLowerCase());
    if (matchStart === -1) return label;
    
    const before = label.substring(0, matchStart);
    const match = label.substring(matchStart, matchStart + inputValue.length);
    const after = label.substring(matchStart + inputValue.length);
    
    return (
      <span>
        {before}
        <span className="bg-yellow-200 font-bold text-yellow-900">{match}</span>
        {after}
      </span>
    );
  };

  const fileInputRef = useRef<HTMLInputElement>(null);
  
  
  const todayDateObj = new Date();
  const today = getLocalDateString(todayDateObj);

  const yesterdayDate = new Date(todayDateObj);
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterday = getLocalDateString(yesterdayDate);

  const tomorrowDate = new Date(todayDateObj);
  tomorrowDate.setDate(tomorrowDate.getDate() + 1);
  const tomorrow = getLocalDateString(tomorrowDate);

  const [uploadDate, setUploadDate] = useState(today);
   // Default to 'day'
  
  const [showIncompleteOnly, setShowIncompleteOnly] = useState(false);

  // Responsive view mode: 'table' (High-density data table) or 'cards'
  const [displayMode, setDisplayMode] = useState<'cards' | 'table'>(() => {
    const saved = localStorage.getItem('trips_display_mode');
    if (saved === 'cards' || saved === 'table') return saved;
    // Default to 'table' for maximum data coverage & high information density
    return 'table';
  });

  const handleSetDisplayMode = (mode: 'cards' | 'table') => {
    setDisplayMode(mode);
    localStorage.setItem('trips_display_mode', mode);
  };

  // Sync upload date and filter date
  const handleUploadDateChange = (newDate: string) => {
    setUploadDate(newDate);
    setGlobalFilterMode('day');
    setGlobalFilterDateStr(newDate);
  };



  React.useEffect(() => {
    // ONE-TIME FIX FOR USER DATA (17/08/2026)
    let hasChanges = false;
    let newTrips = [...trips];

    // Fix 1: Change "Hưng" to "Tình" for "CT MINH PHÁT HUY" on "2026-08-17"
    newTrips = newTrips.map(t => {
      if (t.date === '2026-08-17' && t.driver === 'Hưng' && t.customerName === 'CT MINH PHÁT HUY') {
        hasChanges = true;
        return { ...t, driver: 'Tình' };
      }
      return t;
    });

    // Fix 2: Remove duplicate "NGỌC LINH LONG" for "Hưng" on "2026-08-17"
    const linhLongTrips = newTrips.filter(t => t.date === '2026-08-17' && t.driver === 'Hưng' && t.customerName?.includes('NGỌC LINH LONG'));
    if (linhLongTrips.length > 1) {
      // Keep only the first one
      const idsToRemove = linhLongTrips.slice(1).map(t => t.id);
      if (idsToRemove.length > 0) {
        newTrips = newTrips.filter(t => !idsToRemove.includes(t.id));
        hasChanges = true;
      }
    }

    if (hasChanges) {
      setTrips(newTrips);
    }
  }, [trips, setTrips]);

  React.useEffect(() => {
    // Normalization logic for existing trips
    const hasUnnormalized = trips.some(t => ['tính', 'tỉnh'].includes((t.driver || '').trim().toLowerCase()) || ['Tính', 'Tỉnh'].includes((t.driver || '').trim()));
    if (hasUnnormalized) {
      setTrips(trips.map(t => ({
        ...t,
        driver: normalizeDriverName(t.driver)
      })));
    }
  }, [trips, setTrips]);

    
  const [filterDriver, setFilterDriver] = useState<string>('all');
  const [filterHelper, setFilterHelper] = useState<string>('all');
  const [filterTripNumber, setFilterTripNumber] = useState<string>('all');
  const [sortBags, setSortBags] = useState<'none' | 'asc' | 'desc'>('none');
  const [isBulkDeleteModalOpen, setIsBulkDeleteModalOpen] = useState(false);
  const [bulkDeletePassword, setBulkDeletePassword] = useState('');
  const [bulkDeleteError, setBulkDeleteError] = useState('');
  const [deleteMode, setDeleteMode] = useState<'day' | 'week' | 'month' | 'range'>('day');
  const [deleteDateStr, setDeleteDateStr] = useState(getLocalDateString());
  const [deleteStartDate, setDeleteStartDate] = useState(getLocalDateString());
  const [deleteEndDate, setDeleteEndDate] = useState(getLocalDateString());

  const handleBulkDelete = () => {
    if (bulkDeletePassword !== '2202') {
      setBulkDeleteError('Mật khẩu không đúng!');
      return;
    }

    let tripsToDelete = trips.filter(t => {
      if (deleteMode === 'day' && t.date !== deleteDateStr) return false;
      if (deleteMode === 'month' && t.date.substring(0, 7) !== deleteDateStr.substring(0, 7)) return false;
      if (deleteMode === 'week') {
        const { start, end } = getWeekRange(deleteDateStr);
        if (t.date < start || t.date > end) return false;
      }
      if (deleteMode === 'range' && (t.date < deleteStartDate || t.date > deleteEndDate)) return false;
      return true;
    });

    if (tripsToDelete.length === 0) {
      setBulkDeleteError('Không có dữ liệu nào trong khoảng thời gian này!');
      return;
    }

    const tripIdsToDelete = new Set(tripsToDelete.map(t => t.id));
    const newTrips = trips.filter(t => !tripIdsToDelete.has(t.id));
    
    setTrips(newTrips);
    setArchivedTrips(prev => [...prev, ...tripsToDelete]);
    setIsBulkDeleteModalOpen(false);
    setBulkDeletePassword('');
    setBulkDeleteError('');
    
    setAuditLogs(prev => [{
      id: crypto.randomUUID(),
      tripId: 'bulk',
      action: 'DELETE',
      timestamp: new Date().toISOString(),
      user: 'Người dùng',
      details: `Xóa hàng loạt ${tripsToDelete.length} chuyến`
    }, ...prev]);
  };

  const [sortKm, setSortKm] = useState<'none' | 'asc' | 'desc'>('none');
const [newTrip, setNewTrip] = useState<{
    date: string;
    driver: string;
    tripNumber: number;
    bags: string;
    unitType?: 'bao25' | 'bao20' | 'tui';
    customKg?: string;
    customerId: string;
    helperIds: string[];
    note: string;
    warehouse: string;
    isTransfer?: boolean;
    transferDriver?: string;
  }>({
    date: today,
    driver: '',
    tripNumber: 1,
    bags: '',
    unitType: 'bao25',
    customKg: '',
    customerId: '',
    warehouse: '',
    helperIds: [],
    note: '',
    isTransfer: false,
    transferDriver: ''
  });

  
  

  
  const driverDailyStats = React.useMemo(() => {
    const stats: Record<string, { trips: number, bags: number }> = {};
    trips.forEach(t => {
      if (t.date === newTrip.date) {
        const dName = t.driver || '';
        if (!stats[dName]) stats[dName] = { trips: 0, bags: 0 };
        stats[dName].trips += 1;
        stats[dName].bags += t.bags || 0;
      }
    });
    return stats;
  }, [trips, newTrip.date]);

  const getDriverLabel = (driver: string) => {
    const stat = driverDailyStats[driver];
    if (!stat || stat.trips === 0) return driver;
    const isHigh = stat.trips >= 3 || stat.bags >= 300;
    const icon = isHigh ? '🔥' : '🟢';
    return `${driver} ${icon} (${stat.trips}C-${stat.bags}B)`;
  };

  const [showExportMenu, setShowExportMenu] = useState(false);
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);

  const handleExportExcel = (exportAll: boolean = false) => {
    try {
      const dataToExport = exportAll ? trips : displayedTrips;
      if (dataToExport.length === 0) {
        toast.error('Không có dữ liệu chuyến xe để xuất Excel.');
        return;
      }
      const dateSuffix = globalFilterDateStr || getLocalDateString();
      const filename = `Danh_Sach_Chuyen_Xe_${exportAll ? 'Tat_Ca' : 'Loc'}_${dateSuffix}.xlsx`;
      exportTripsToExcel(dataToExport, customers, helpers, {
        filename,
        sheetName: 'Danh Sách Chuyến'
      });
      toast.success(`Đã xuất thành công ${dataToExport.length} chuyến xe ra file Excel (.xlsx)!`);
      setShowExportMenu(false);
    } catch (err: any) {
      toast.error(err.message || 'Lỗi khi xuất file Excel');
    }
  };

  const handleExportCSV = (exportAll: boolean = false) => {
    try {
      const dataToExport = exportAll ? trips : displayedTrips;
      if (dataToExport.length === 0) {
        toast.error('Không có dữ liệu chuyến xe để xuất CSV.');
        return;
      }
      const dateSuffix = globalFilterDateStr || getLocalDateString();
      const filename = `Danh_Sach_Chuyen_Xe_${exportAll ? 'Tat_Ca' : 'Loc'}_${dateSuffix}.csv`;
      exportTripsToCSV(dataToExport, customers, helpers, {
        filename
      });
      toast.success(`Đã xuất thành công ${dataToExport.length} chuyến xe ra file CSV (UTF-8)!`);
      setShowExportMenu(false);
    } catch (err: any) {
      toast.error(err.message || 'Lỗi khi xuất file CSV');
    }
  };

  const handleExportPDF = async () => {
    if (displayedTrips.length === 0) {
      toast.error('Không có chuyến xe nào trong danh sách lọc để xuất PDF.');
      return;
    }
    const toastId = toast.loading('Đang khởi tạo báo cáo PDF chuyên nghiệp...');
    try {
      const activeDate = globalFilterDateStr || getLocalDateString();
      const res = await generateTransportationReportPDF(displayedTrips, customers, helpers, {
        date: activeDate,
        driverFilter: 'all',
        orientation: 'landscape',
        reportTitle: 'BẢNG THỐNG KÊ CHI TIẾT CHUYẾN XE VẬN TẢI',
        includeDriverBreakdown: true,
        includeSignatures: true
      });
      downloadPDF(res.doc, res.filename);
      toast.success(`Đã xuất báo cáo PDF: ${res.filename}`, { id: toastId });
    } catch (err: any) {
      toast.error('Lỗi khi xuất PDF: ' + (err?.message || err), { id: toastId });
    }
  };

  const startListening = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast.error('Trình duyệt của bạn không hỗ trợ nhận dạng giọng nói.');
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = 'vi-VN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => setIsListening(true);
    
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setNewTrip(prev => ({ 
        ...prev, 
        note: prev.note ? `${prev.note} ${transcript}` : transcript 
      }));
    };

    recognition.onerror = (event: any) => {
      console.error('Speech recognition error', event.error);
      setIsListening(false);
    };

    recognition.onend = () => setIsListening(false);

    recognition.start();
  };

  const handleDriverChange = (driverName: string) => {
    const existingTripsForDriverToday = trips.filter(t => t.date === newTrip.date && t.driver.toLowerCase() === driverName.toLowerCase());
    setNewTrip({
      ...newTrip,
      driver: driverName,
      tripNumber: existingTripsForDriverToday.length + 1
    });
  };


  const validateTrip = (tripData: any, currentTripId?: string, bypassDuplicate?: boolean) => {
    const normDriver = normalizeDriverName(tripData.driver || '', drivers);

    if (!normDriver || normDriver === '') {
      toast.error('Vui lòng chọn hoặc nhập tên tài xế!');
      return false;
    }

    if (!bypassDuplicate) {
      const duplicate = trips.find(t =>
        t.id !== currentTripId &&
        t.date === tripData.date &&
        t.driver === normDriver &&
        t.customerId === tripData.customerId &&
        t.tripNumber === tripData.tripNumber
      );

      if (duplicate) {
        setDuplicateConfirm({
          mode: currentTripId ? 'edit' : 'add',
          id: currentTripId,
          driverName: normDriver,
          tripNumber: Number(tripData.tripNumber) || 1
        });
        return false;
      }
    }

    return true;
  };

  const commitAddTrip = () => {
    const tripId = crypto.randomUUID();
    const tripToSave = {
      id: tripId,
      date: newTrip.date,
      driver: normalizeDriverName(newTrip.driver),
      tripNumber: newTrip.tripNumber,
      bags: Number(newTrip.bags) || 0,
      unitType: newTrip.unitType || 'bao25',
      customKg: Number(newTrip.customKg) || 0,
      customerId: newTrip.customerId,
      helperIds: newTrip.helperIds,
      note: newTrip.note,
      warehouse: newTrip.warehouse,
      isTransfer: newTrip.isTransfer,
      transferDriver: newTrip.transferDriver,
      createdAt: new Date().toISOString()
    };
    setTrips([tripToSave, ...trips]);
    toast.success(`Đã phân bổ chuyến ${tripToSave.tripNumber} cho tài xế ${tripToSave.driver}`, { icon: '🚀', duration: 4000 });
    setAuditLogs(prev => [{
      id: crypto.randomUUID(),
      tripId,
      action: 'CREATE',
      timestamp: new Date().toISOString(),
      user: 'Người dùng',
      details: `Thêm chuyến ${tripToSave.tripNumber} cho tài xế ${tripToSave.driver} (${tripToSave.bags} bao)`
    }, ...prev]);

    setNewTrip({
      ...newTrip,
      driver: '',
      tripNumber: 1,
      bags: '',
      unitType: 'bao25',
      customKg: '',
      customerId: '',
      warehouse: '',
      helperIds: [],
      note: ''
    });
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();

    if (!newTrip.driver) {
      setFormError('Vui lòng chọn tài xế.');
      return;
    }
    if (!newTrip.customerId) {
      setFormError('Vui lòng chọn khách hàng.');
      return;
    }
    if (newTrip.bags === '' || Number(newTrip.bags) <= 0) {
      setFormError('Vui lòng nhập số lượng hợp lệ (> 0).');
      return;
    }
    if (newTrip.unitType === 'tui' && (newTrip.customKg === '' || Number(newTrip.customKg) <= 0)) {
      setFormError('Vui lòng nhập tổng số KG hợp lệ (> 0).');
      return;
    }
    setFormError('');

    if (!validateTrip(newTrip)) return;
    commitAddTrip();
  };

  const commitEditTrip = (id: string) => {
    const original = trips.find(t => t.id === id);
    setTrips(trips.map(t => {
      if (t.id === id) {
        const updated = { ...t, ...editTrip } as Trip;
        updated.driver = normalizeDriverName(updated.driver);
        return updated;
      }
      return t;
    }));
    setEditingId(null);
    if (original) {
      setAuditLogs(prev => [{
        id: crypto.randomUUID(),
        tripId: id,
        action: 'UPDATE',
        timestamp: new Date().toISOString(),
        user: 'Người dùng',
        details: `Cập nhật chuyến ${original.tripNumber} của ${original.driver}`
      }, ...prev]);
      toast.success('Đã cập nhật thông tin chuyến xe');
    }
  };

  const handleSaveEdit = (id: string) => {
    if (editTrip.bags === undefined || Number(editTrip.bags) <= 0) {
      toast.error('Vui lòng nhập số lượng hợp lệ (> 0).');
      return;
    }
    if (editTrip.unitType === 'tui' && (editTrip.customKg === undefined || Number(editTrip.customKg) <= 0)) {
      toast.error('Vui lòng nhập tổng số KG hợp lệ (> 0).');
      return;
    }

    if (!validateTrip(editTrip, id)) return;
    commitEditTrip(id);
  };

  const confirmDelete = (id: string) => {
    const trip = trips.find(t => t.id === id);
    if (trip) {
      setDeleteConfirmId(id);
    }
  };

  const handleSaveInteractiveTrip = (
    tripData: Partial<Trip>,
    options: boolean | { andContinue?: boolean; openExternalDispatch?: boolean } = false
  ) => {
    const andContinue = typeof options === 'boolean' ? options : Boolean(options?.andContinue);
    const openExternalDispatch = typeof options === 'object' && Boolean(options?.openExternalDispatch);

    if (!validateTrip(tripData)) return;
    const tripId = crypto.randomUUID();
    const tripToSave: Trip = {
      id: tripId,
      date: tripData.date || uploadDate || today,
      driver: normalizeDriverName(tripData.driver || '', drivers),
      vehicle: tripData.vehicle || '',
      tripNumber: tripData.tripNumber || 1,
      bags: Number(tripData.bags) || 0,
      unitType: tripData.unitType || 'bao25',
      customKg: Number(tripData.customKg) || 0,
      customerId: tripData.customerId || '',
      customerName: tripData.customerName,
      helperIds: tripData.helperIds || [],
      note: tripData.note || '',
      warehouse: tripData.warehouse || '',
      isTransfer: tripData.isTransfer || false,
      transferDriver: tripData.transferDriver || '',
      createdAt: new Date().toISOString()
    };
    setTrips(prev => [tripToSave, ...prev]);

    if (!openExternalDispatch) {
      toast.success(`Đã xếp chuyến C${tripToSave.tripNumber} cho tài xế ${tripToSave.driver}${tripToSave.vehicle ? ` (Xe ${tripToSave.vehicle})` : ''}`, { icon: '🚀', duration: 3000 });
    }

    setAuditLogs(prev => [{
      id: crypto.randomUUID(),
      tripId,
      action: 'CREATE',
      timestamp: new Date().toISOString(),
      user: 'Người dùng',
      details: `Thêm chuyến ${tripToSave.tripNumber} cho tài xế ${tripToSave.driver} (${tripToSave.bags} bao)`
    }, ...prev]);

    if (!andContinue) {
      setIsInteractiveModalOpen(false);
    }
    if (openExternalDispatch) {
      setExternalModalTrip(tripToSave);
    }
  };

  const handleSaveEditModal = (
    tripData: Partial<Trip>,
    options: boolean | { andContinue?: boolean; openExternalDispatch?: boolean } = false
  ) => {
    if (!editingTripModal) return;
    const openExternalDispatch = typeof options === 'object' && Boolean(options?.openExternalDispatch);
    const tripId = editingTripModal.id;
    if (!validateTrip(tripData, tripId)) return;

    const original = trips.find(t => t.id === tripId);
    let updatedTripSnapshot: Trip | null = null;
    setTrips(trips.map(t => {
      if (t.id === tripId) {
        const updated = { ...t, ...tripData } as Trip;
        updated.driver = normalizeDriverName(updated.driver, drivers);
        if (tripData.vehicle !== undefined) {
          updated.vehicle = tripData.vehicle;
        }
        updatedTripSnapshot = updated;
        return updated;
      }
      return t;
    }));
    setEditingTripModal(null);
    if (!openExternalDispatch) {
      toast.success(`Đã cập nhật chuyến C${tripData.tripNumber} cho tài xế ${tripData.driver}`);
    }
    if (original) {
      setAuditLogs(prev => [{
        id: crypto.randomUUID(),
        tripId,
        action: 'UPDATE',
        timestamp: new Date().toISOString(),
        user: 'Người dùng',
        details: `Cập nhật chuyến ${tripData.tripNumber} cho tài xế ${tripData.driver}`
      }, ...prev]);
    }
    if (openExternalDispatch && updatedTripSnapshot) {
      setExternalModalTrip(updatedTripSnapshot);
    }
  };

  const handleDeleteFromModal = (tripId: string) => {
    confirmDelete(tripId);
    setEditingTripModal(null);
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

    toast.success(`Đã gắn Xe Ngoài: ${info.providerName}${info.vehiclePlate ? ` (${info.vehiclePlate})` : ''}`);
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

  const executeDelete = () => {
    if (!deleteConfirmId) return;
    const trip = trips.find(t => t.id === deleteConfirmId);
    if (trip) {
      setTrips(trips.filter(t => t.id !== deleteConfirmId));
      setArchivedTrips(prev => [...prev, trip]);
      setAuditLogs(prev => [{
        id: crypto.randomUUID(),
        tripId: deleteConfirmId,
        action: 'DELETE',
        timestamp: new Date().toISOString(),
        user: 'Người dùng',
        details: `Xóa chuyến xe C${trip.tripNumber} của tài xế ${trip.driver} (Đưa vào thùng rác)`
      }, ...prev]);
    }
    setDeleteConfirmId(null);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const formData = new FormData();
    formData.append('image', file);
    formData.append('customers', JSON.stringify(customers.map(c => ({ id: c.id, name: c.name }))));
    formData.append('targetDate', uploadDate);

    try {
      const response = await fetch('/api/ai/extract-trips', {
        method: 'POST',
        body: formData
      });
      if (!response.ok) {
        let errStr = `API Error: ${response.status}`;
        const ct = response.headers.get("content-type");
        if (ct && ct.includes("application/json")) {
           try {
             const errData = await response.json();
             errStr += " " + (errData.details || errData.error || "");
           } catch(e) {}
        } else {
           try { errStr += " " + await response.text(); } catch(e) {}
        }
        throw new Error(errStr);
      }
      
      const ct = response.headers.get("content-type");
      if (!ct || !ct.includes("application/json")) {
        const txt = await response.text();
        throw new Error(`Lỗi mạng/server (${response.status} ${response.statusText}): ${txt.substring(0, 100)}`);
      }
      const data = await response.json();
      if (Array.isArray(data)) {
        const newTrips = data.map((t: any) => {
          // If Gemini returns a customerId, verify it exists. Otherwise, try a loose match.
          let c = customers.find(c => c.id === t.customerId);
          if (!c && t.customerName) {
             c = customers.find(cust => cust.name.toLowerCase().includes(t.customerName.toLowerCase()));
          }
          return {
            id: crypto.randomUUID(),
            date: t.date || uploadDate,
            driver: normalizeDriverName(t.driver || ''),
            tripNumber: t.tripNumber || 1,
            bags: t.bags || 0,
            unitType: t.unitType || 'bao25',
            customKg: t.customKg || 0,
            customerId: c?.id || '',
            customerName: t.customerName || '',
            warehouse: t.warehouse || '',
            helperIds: [],
            note: '',
            createdAt: new Date().toISOString()
          };
        });
        setTrips(prev => [...newTrips, ...prev]);
        setAuditLogs(prev => [
          ...newTrips.map(t => ({
            id: crypto.randomUUID(),
            tripId: t.id,
            action: 'CREATE' as any,
            timestamp: new Date().toISOString(),
            user: 'AI Assistant',
            details: `Trích xuất ảnh: Thêm chuyến ${t.tripNumber} cho ${t.driver}`
          })),
          ...prev
        ]);
        toast.success(`Đã trích xuất thành công ${newTrips.length} chuyến xe!`);
      }
    } catch (error) {
      console.error(error);
      toast.error('Lỗi khi trích xuất dữ liệu từ ảnh');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSuggestDispatch = async () => {
    setIsSuggesting(true);
    try {
      // Calculate driver stats to help AI
      const driverStats = trips.reduce((acc, trip) => {
        if (!acc[trip.driver]) acc[trip.driver] = { trips: 0, bags: 0, km: 0 };
        acc[trip.driver].trips += 1;
        acc[trip.driver].bags += trip.bags;
        const customer = customers.find(c => c.id === trip.customerId);
        if (customer) acc[trip.driver].km += customer.distanceKm * 2;
        return acc;
      }, {} as Record<string, { trips: number, bags: number, km: number }>);

      const response = await fetch('/api/ai/dispatch-suggestion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ trips, helpers, customers, driverStats })
      });
      if (!response.ok) {
        let errStr = `API Error: ${response.status}`;
        const ct = response.headers.get("content-type");
        if (ct && ct.includes("application/json")) {
           try {
             const errData = await response.json();
             errStr += " " + (errData.details || errData.error || "");
           } catch(e) {}
        } else {
           try { errStr += " " + await response.text(); } catch(e) {}
        }
        throw new Error(errStr);
      }
      
      const ct = response.headers.get("content-type");
      if (!ct || !ct.includes("application/json")) {
        const txt = await response.text();
        throw new Error(`Lỗi mạng/server (${response.status} ${response.statusText}): ${txt.substring(0, 100)}`);
      }
      const data = await response.json();
      
      if (data.driver) {
        setIsAdding(true);
        setNewTrip({
          date: today,
          driver: data.driver,
          tripNumber: 1, // Will recalculate
          bags: '',
          customerId: data.customerId || '',
          helperIds: data.helperIds || [],
          note: "",
          warehouse: ''
        });
        handleDriverChange(data.driver);
        if (data.reason) toast.success(`Gợi ý AI: ${data.reason}`, { duration: 5000 });
      }
    } catch (error) {
      console.error(error);
      toast.error('Lỗi khi lấy gợi ý điều phối');
    } finally {
      setIsSuggesting(false);
    }
  };

  
  // --- Filtering Logic ---

  let displayedTrips = trips.filter(t => {
    if (showIncompleteOnly) {
      const isMissingDriver = !t.driver || t.driver === 'Chưa xếp xe' || t.driver === 'Cần phân bổ';
      const isMissingCustomer = !t.customerId && !t.customerName;
      const isMissingBags = !t.bags || Number(t.bags) <= 0;
      const isMissingTransferDriver = t.isTransfer && !t.transferDriver;
      if (!isMissingDriver && !isMissingCustomer && !isMissingBags && !isMissingTransferDriver) return false;
    }
    if (globalFilterMode === 'day' && t.date !== globalFilterDateStr) return false;
    if (globalFilterMode === 'month' && t.date.substring(0, 7) !== globalFilterDateStr.substring(0, 7)) return false;
    if (globalFilterMode === 'week') {
      const { start, end } = getWeekRange(globalFilterDateStr);
      if (t.date < start || t.date > end) return false;
    }
    if (globalFilterMode === 'range' && (t.date < globalFilterStartDate || t.date > globalFilterEndDate)) return false;
    
    if (filterDriver !== 'all' && t.driver !== filterDriver) return false;
    if (filterTripNumber !== 'all') {
      if (filterTripNumber === '4+') {
         if (t.tripNumber < 4) return false;
      } else {
         if (t.tripNumber.toString() !== filterTripNumber) return false;
      }
    }
    if (filterHelper !== 'all') {
      let helperNames = (t.helperIds || []).map(id => helpers.find(h => h.id === id)?.name).filter(Boolean);
      if (t.helperId) {
        const legacyHelper = helpers.find(h => h.id === t.helperId);
        if (legacyHelper) helperNames.push(legacyHelper.name);
      }
      if (!helperNames.includes(filterHelper)) return false;
    }
    
    return true;
  });

  displayedTrips = displayedTrips.sort((a, b) => {
    if (sortBags !== 'none') {
       if (sortBags === 'desc') return b.bags - a.bags;
       if (sortBags === 'asc') return a.bags - b.bags;
    }
    if (sortKm !== 'none') {
       const kmA = customers.find(c => c.id === a.customerId)?.distanceKm || 0;
       const kmB = customers.find(c => c.id === b.customerId)?.distanceKm || 0;
       if (sortKm === 'desc') return kmB - kmA;
       if (sortKm === 'asc') return kmA - kmB;
    }
    return new Date(b.date).getTime() - new Date(a.date).getTime();
  });

  const parentRef = React.useRef<HTMLDivElement>(null);
  
  


  const uniqueDrivers = Array.from(new Set(trips.map(t => t.driver))).filter(Boolean).sort();
  const uniqueHelpers = helpers.map(h => h.name).sort();


  // --- Summary Calculations ---
  const driverStats: Record<string, { trips: number, bags: number, kg: number, km: number }> = {};
  const helperStats: Record<string, { trips: number, bags: number, kg: number, km: number }> = {};

  const groups: Record<string, Trip[]> = {};
  displayedTrips.forEach(t => {
    const key = `${t.date}_${t.driver}_${t.tripNumber}`;
    if (!groups[key]) groups[key] = [];
    groups[key].push(t);
  });

  for (const key in groups) {
    const groupTrips = groups[key];
    const driver = groupTrips[0].driver;
    
    if (!driverStats[driver]) driverStats[driver] = { trips: 0, bags: 0, kg: 0, km: 0 };
    driverStats[driver].trips += 1;
    
    const bagsInGroup = groupTrips.reduce((sum, t) => sum + Number(t.bags), 0);
    const kgInGroup = groupTrips.reduce((sum, t) => sum + getTripKg(t), 0);
    
    driverStats[driver].bags += bagsInGroup;
    driverStats[driver].kg += kgInGroup;
    
    const distances = groupTrips.map(t => {
      const c = customers.find(c => c.id === t.customerId);
      return c ? c.distanceKm : 0;
    }).sort((a, b) => b - a);
    
    let groupKm = 0;
    if (distances.length > 0) {
      groupKm = distances[0] * 2;
      for (let i = 1; i < distances.length; i++) groupKm += distances[i] * 0.4;
    }
    
    driverStats[driver].km += groupKm;

    // Handle Transfer Driver (tăng bo)
    groupTrips.forEach(t => {
      if (t.isTransfer && t.transferDriver) {
        if (!driverStats[t.transferDriver]) driverStats[t.transferDriver] = { trips: 0, bags: 0, kg: 0, km: 0 };
        driverStats[t.transferDriver].trips += 1;
        driverStats[t.transferDriver].bags += Number(t.bags) || 0;
        driverStats[t.transferDriver].kg += getTripKg(t);
        const c = customers.find(c => c.id === t.customerId);
        driverStats[t.transferDriver].km += c ? c.distanceKm * 2 : 0;
      }
    });

    const helperIdSet = new Set<string>();
    groupTrips.forEach(t => {
      if (t.helperIds) t.helperIds.forEach(id => helperIdSet.add(id));
      if (t.helperId) helperIdSet.add(t.helperId);
    });
    
    helperIdSet.forEach(hId => {
      const helper = helpers.find(h => h.id === hId);
      if (helper) {
        if (!helperStats[helper.name]) helperStats[helper.name] = { trips: 0, bags: 0, kg: 0, km: 0 };
        helperStats[helper.name].trips += 1;
        helperStats[helper.name].bags += bagsInGroup;
        helperStats[helper.name].kg += kgInGroup;
        helperStats[helper.name].km += groupKm;
      }
    });
  }

  return (

    <div className="space-y-4">
      {/* Top Header & Actions - Responsive & Mobile Ergonomic */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-2 border-b border-slate-200/80 dark:border-slate-800">
        {/* Title and stats badge */}
        <div className="flex items-center justify-between sm:justify-start gap-2.5">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-sky-50 dark:bg-sky-950/80 border border-sky-200 dark:border-sky-800 flex items-center justify-center text-sky-700 dark:text-sky-300 shrink-0 shadow-2xs">
              <ClipboardList size={18} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-black text-slate-800 dark:text-slate-100 tracking-tight leading-none uppercase">
                  DANH SÁCH XẾP XE
                </h2>
                {/* Tablet & Desktop View Mode Switcher */}
                <div className="hidden sm:inline-flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-xl border border-slate-200 dark:border-slate-700 ml-1">
                  <button
                    type="button"
                    onClick={() => handleSetDisplayMode('cards')}
                    className={`px-2 py-0.5 rounded-lg text-[10px] font-bold flex items-center gap-1 transition-all cursor-pointer ${
                      displayMode === 'cards'
                        ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-2xs'
                        : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                    }`}
                    title="Hiển thị dạng Thẻ 2 cột (Tối ưu cho Tablet & màn hình cảm ứng)"
                  >
                    <LayoutGrid size={11} />
                    <span>Dạng Thẻ</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSetDisplayMode('table')}
                    className={`px-2 py-0.5 rounded-lg text-[10px] font-bold flex items-center gap-1 transition-all cursor-pointer ${
                      displayMode === 'table'
                        ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-2xs'
                        : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                    }`}
                    title="Hiển thị dạng Bảng chi tiết"
                  >
                    <TableProperties size={11} />
                    <span>Dạng Bảng</span>
                  </button>
                </div>
              </div>
              <span className="text-[11px] text-slate-500 font-medium">
                <b className="text-slate-800 dark:text-slate-200">{displayedTrips.length}</b>/{trips.length} chuyến
              </span>
            </div>
          </div>

          {/* Mobile-only primary action button */}
          <div className="flex items-center gap-1.5 sm:hidden">
            <button 
              id="btn-add-trip-main-mobile"
              onClick={() => setIsInteractiveModalOpen(true)}
              className="px-3 py-1.5 bg-primary-600 hover:bg-primary-700 active:bg-primary-800 text-white text-xs font-bold rounded-xl flex items-center gap-1 shadow-2xs cursor-pointer"
            >
              <Plus size={15} />
              <span>Thêm Chuyến</span>
            </button>
          </div>
        </div>

        {/* Action Toolbar */}
        <div className="flex flex-wrap items-center gap-2 print:hidden justify-between sm:justify-end">
          {/* Ngày ảnh */}
          <div className="flex items-center gap-1.5 sm:border-r sm:border-slate-300 dark:sm:border-slate-700 sm:pr-3">
            <label className="text-[10px] font-bold text-slate-500 uppercase whitespace-nowrap">Ngày ảnh:</label>
            <input 
              type="date" 
              className="border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 rounded-lg px-2 py-1 text-xs outline-none focus:ring-2 focus:ring-[#b85a53]/20 text-slate-700 dark:text-slate-200" 
              value={uploadDate} 
              onChange={e => handleUploadDateChange(e.target.value)} 
            />
          </div>

          <div className="flex items-center gap-1.5">
            {/* Camera scan button */}
            <input 
              type="file" 
              accept="image/*" 
              className="hidden" 
              ref={fileInputRef}
              onChange={handleImageUpload}
            />
            <button 
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading}
              className="px-2.5 py-1.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700/50 flex items-center gap-1 disabled:opacity-50 transition-colors shadow-2xs"
              title="Quét ảnh lịch trình chụp từ Zalo/bảng viết"
            >
              {isUploading ? <Loader2 size={14} className="animate-spin text-primary-600" /> : <Camera size={14} />}
              <span className="hidden md:inline">{isUploading ? 'Đang đọc...' : 'Ảnh'}</span>
            </button>

            {/* Export Dropdown - 100% contained inside screen */}
            <div className="relative">
              <button 
                onClick={() => setShowExportMenu(prev => !prev)}
                className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white text-xs font-bold rounded-xl flex items-center gap-1 shadow-xs transition-colors"
                title="Xuất dữ liệu Excel / CSV / PDF"
              >
                <FileSpreadsheet size={14} />
                <span>Xuất file</span>
                <ChevronDown size={13} className={`transition-transform duration-200 ${showExportMenu ? 'rotate-180' : ''}`} />
              </button>

              {/* Dropdown Options */}
              {showExportMenu && (
                <>
                  <div 
                    className="fixed inset-0 z-40" 
                    onClick={() => setShowExportMenu(false)} 
                  />
                  <div className="absolute right-0 mt-1.5 w-60 max-w-[calc(100vw-32px)] bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-200 dark:border-slate-700 py-1.5 z-50 text-xs animate-in fade-in slide-in-from-top-2">
                    <div className="px-3 py-1.5 font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider text-[10px] border-b border-slate-100 dark:border-slate-700/60">
                      Tùy chọn xuất file
                    </div>
                    <button
                      onClick={() => handleExportExcel(false)}
                      className="w-full text-left px-3 py-2 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-slate-700 dark:text-slate-200 hover:text-emerald-700 flex items-center justify-between font-medium cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <FileSpreadsheet size={15} className="text-emerald-600" />
                        <span>Xuất Excel đang lọc</span>
                      </span>
                      <span className="text-[10px] bg-slate-100 dark:bg-slate-700 px-1.5 py-0.5 rounded font-mono font-bold text-slate-500 dark:text-slate-300">
                        {displayedTrips.length}
                      </span>
                    </button>
                    <button
                      onClick={() => handleExportExcel(true)}
                      className="w-full text-left px-3 py-2 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-slate-700 dark:text-slate-200 hover:text-emerald-700 flex items-center justify-between font-medium cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <FileSpreadsheet size={15} className="text-emerald-600" />
                        <span>Xuất Excel toàn bộ</span>
                      </span>
                      <span className="text-[10px] bg-slate-100 dark:bg-slate-700 px-1.5 py-0.5 rounded font-mono font-bold text-slate-500 dark:text-slate-300">
                        {trips.length}
                      </span>
                    </button>
                    <div className="border-t border-slate-100 dark:border-slate-700/60 my-1" />
                    <button
                      onClick={() => handleExportCSV(false)}
                      className="w-full text-left px-3 py-2 hover:bg-teal-50 dark:hover:bg-teal-950/40 text-slate-700 dark:text-slate-200 hover:text-teal-700 flex items-center justify-between font-medium cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <Download size={15} className="text-teal-600" />
                        <span>Xuất file CSV</span>
                      </span>
                      <span className="text-[10px] bg-slate-100 dark:bg-slate-700 px-1.5 py-0.5 rounded font-mono font-bold text-slate-500 dark:text-slate-300">
                        {displayedTrips.length}
                      </span>
                    </button>
                    <button
                      onClick={() => {
                        setShowExportMenu(false);
                        handleExportPDF();
                      }}
                      className="w-full text-left px-3 py-2 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-slate-700 dark:text-slate-200 hover:text-rose-700 flex items-center gap-2 font-medium cursor-pointer"
                    >
                      <FileText size={15} className="text-rose-500" />
                      <span>Xuất PDF in ấn ({displayedTrips.length} chuyến)</span>
                    </button>
                    <button
                      onClick={() => {
                        setShowExportMenu(false);
                        if (displayedTrips.length === 0) {
                          toast.error('Không có chuyến đi nào trong bộ lọc hiện tại để in!');
                          return;
                        }
                        printDispatchOrders(displayedTrips, customers, helpers, vehicles || [], { paperSize: 'A5' });
                      }}
                      className="w-full text-left px-3 py-2 hover:bg-blue-50 dark:hover:bg-blue-950/40 text-slate-700 dark:text-slate-200 hover:text-blue-700 flex items-center justify-between font-medium cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <Printer size={15} className="text-blue-600" />
                        <span>In Lệnh Điều Xe (Khổ A5/A4)</span>
                      </span>
                      <span className="text-[10px] bg-blue-100 text-blue-800 dark:bg-blue-950 px-1.5 py-0.5 rounded font-mono font-bold">
                        {displayedTrips.length}
                      </span>
                    </button>
                    <div className="border-t border-slate-100 dark:border-slate-700/60 my-1" />
                    <button
                      onClick={async () => {
                        setShowExportMenu(false);
                        try {
                          const storedSettingsStr = localStorage.getItem('app_settings');
                          const settings = storedSettingsStr ? JSON.parse(storedSettingsStr) : null;
                          const webhookUrl = settings?.zaloWebhookUrl;
                          if (!webhookUrl || !webhookUrl.trim().startsWith('http')) {
                            toast.error('Chưa cấu hình Zalo Webhook URL! Vui lòng vào Cài Đặt để thiết lập.');
                            return;
                          }
                          const toastId = toast.loading('Đang bắn thông báo điều vận qua Zalo Webhook...');
                          const targetDate = globalFilterDateStr || getLocalDateString();
                          const targetDrivers = Array.from(new Set(displayedTrips.map(t => t.driver).filter(Boolean)));
                          const msgParts = targetDrivers.map(d => formatZaloDispatchMessage({
                            trips: displayedTrips,
                            customers,
                            helpers,
                            driver: d,
                            date: targetDate
                          }));
                          const res = await sendZaloDispatchWebhook({
                            webhookUrl,
                            secretToken: settings?.zaloSecretToken,
                            channelName: settings?.zaloChannelName,
                            messageText: msgParts.join('\n\n==============================\n\n'),
                            date: targetDate,
                            trips: displayedTrips
                          });
                          if (res.success) {
                            toast.success(`Đã gửi ${displayedTrips.length} chuyến qua Zalo Webhook thành công!`, { id: toastId });
                          } else {
                            toast.error(`Gửi Zalo Webhook thất bại: ${res.error}`, { id: toastId });
                          }
                        } catch (err: any) {
                          toast.error(`Lỗi: ${err?.message || err}`);
                        }
                      }}
                      className="w-full text-left px-3 py-2 hover:bg-blue-50 dark:hover:bg-blue-950/40 text-slate-700 dark:text-slate-200 hover:text-blue-700 flex items-center justify-between font-medium cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <Webhook size={15} className="text-blue-500" />
                        <span>Bắn Zalo Webhook</span>
                      </span>
                      <span className="text-[10px] bg-blue-100 text-blue-800 dark:bg-blue-950 px-1.5 py-0.5 rounded font-mono font-bold">
                        {displayedTrips.length}
                      </span>
                    </button>
                  </div>
                </>
              )}
            </div>

            {/* AI Gợi ý */}
            <button 
              onClick={handleSuggestDispatch}
              disabled={isSuggesting}
              className="hidden sm:flex px-2.5 py-1.5 bg-gradient-to-r from-violet-600 to-primary-600 text-white text-xs font-bold rounded-xl hover:from-violet-700 hover:to-primary-700 items-center gap-1 shadow-2xs disabled:opacity-50"
              title="Gợi ý điều phối bằng AI"
            >
              {isSuggesting ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
              <span className="hidden md:inline">AI ĐIỀU PHỐI</span>
            </button>

            {/* Thêm chuyến đơn giản */}
            <button 
              onClick={() => setIsAddingSimple(true)}
              className="hidden lg:flex px-2.5 py-1.5 bg-amber-500 text-white text-xs font-bold rounded-xl hover:bg-amber-600 items-center gap-1 shadow-2xs"
            >
              <Lightbulb size={14} />
              <span>ĐƠN GIẢN</span>
            </button>

            {/* Desktop Add Trip Button */}
            <button 
              id="btn-add-trip-main"
              onClick={() => setIsInteractiveModalOpen(true)}
              className="hidden sm:flex px-3.5 py-1.5 bg-primary-600 hover:bg-primary-700 active:bg-primary-800 text-white text-xs font-bold rounded-xl items-center gap-1.5 shadow-2xs transition-all cursor-pointer"
            >
              <Plus size={15} />
              <span>THÊM CHUYẾN</span>
            </button>
          </div>
        </div>
      </div>

      {/* Interactive Trip Creation Modal (Matches Image 1) */}
      <TripInteractiveModal
        isOpen={isInteractiveModalOpen}
        onClose={() => setIsInteractiveModalOpen(false)}
        onSave={handleSaveInteractiveTrip}
        isEdit={false}
        customers={customers}
        setCustomers={setCustomers}
        helpers={helpers}
        allTrips={trips}
        driverDailyStats={driverDailyStats}
        defaultDate={uploadDate || today}
        drivers={drivers}
        vehicles={vehicles}
      />

      {/* Interactive Trip Edit Modal (Fixes Image 2 issues) */}
      <TripInteractiveModal
        isOpen={!!editingTripModal}
        onClose={() => setEditingTripModal(null)}
        onSave={handleSaveEditModal}
        initialTrip={editingTripModal || undefined}
        isEdit={true}
        customers={customers}
        setCustomers={setCustomers}
        helpers={helpers}
        allTrips={trips}
        driverDailyStats={driverDailyStats}
        defaultDate={editingTripModal?.date || today}
        onDelete={handleDeleteFromModal}
        drivers={drivers}
        vehicles={vehicles}
        onOpenExternalDispatchModal={draft => {
          const fullTrip = trips.find(x => x.id === draft.id) || editingTripModal;
          if (fullTrip) setExternalModalTrip(fullTrip);
        }}
      />

      {isAdding && (
        <form onSubmit={handleAdd} className="bg-white dark:bg-slate-800 p-5 rounded-xl shadow-lg border border-slate-200 dark:border-slate-700 flex flex-col gap-5 animate-in fade-in slide-in-from-top-4 relative overflow-hidden mb-6">
          {formError && <div className="bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-300 p-3 rounded-lg border border-red-200 dark:border-red-800 text-sm font-bold flex items-center gap-2">⚠️ {formError}</div>}
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary-400 to-primary-600"></div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="bg-slate-50 dark:bg-slate-900/60 p-4 rounded-xl border border-slate-200 dark:border-slate-700 flex flex-col gap-4 shadow-sm hover:border-primary-300 transition-colors">
              <h3 className="font-bold text-slate-700 dark:text-slate-200 text-xs border-b border-slate-200 dark:border-slate-700 pb-2 flex items-center gap-2"><Truck size={16} className="text-primary-500" /> THÔNG TIN CƠ BẢN</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Ngày đi</label>
                  <input 
                    required
                    type="date" 
                    className="w-full border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-100 hover:border-slate-300 focus:border-primary-500 focus:ring-4 focus:ring-primary-500/20 outline-none transition-all"
                    value={newTrip.date}
                    onChange={e => setNewTrip({...newTrip, date: e.target.value})}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Tài xế</label>
                  <select required className="w-full border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-100 hover:border-slate-300 focus:border-primary-500 focus:ring-4 focus:ring-primary-500/20 outline-none transition-all" value={newTrip.driver} onChange={e => handleDriverChange(e.target.value)}>
                    <option value="">Chọn tài xế</option>
                    <optgroup label="Tài xế nội bộ">
                      <option value="Thắng">{getDriverLabel("Thắng")}</option>
                      <option value="Sương">{getDriverLabel("Sương")}</option>
                      <option value="Thuận">{getDriverLabel("Thuận")}</option>
                      <option value="Tình">{getDriverLabel("Tình")}</option>
                      <option value="Hưng">{getDriverLabel("Hưng")}</option>
                      <option value="Tường">{getDriverLabel("Tường")}</option>
<option value="Thu">{getDriverLabel("Thu")}</option>
                    </optgroup>
                    <optgroup label="Khác">
                      <option value="Khách">{getDriverLabel("Khách")}</option>
                      <option value="Chưa xếp xe">Chưa xếp xe</option>
                    </optgroup>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Chuyến</label>
                  <div className="flex gap-1 h-[34px]">
                    {[1, 2, 3, 4].map(num => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setNewTrip({...newTrip, tripNumber: num})}
                        className={`flex-1 rounded-xl text-xs font-bold transition-all border-2 ${
                          newTrip.tripNumber === num
                            ? (num === 1 ? 'bg-blue-100 text-blue-700 border-blue-300 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800 shadow-sm' : 
                               num === 2 ? 'bg-emerald-100 text-emerald-700 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800 shadow-sm' :
                               num === 3 ? 'bg-amber-100 text-amber-700 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800 shadow-sm' :
                                           'bg-purple-100 text-purple-700 border-purple-300 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800 shadow-sm')
                            : 'bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
                        }`}
                      >
                        C{num}{num===4 && '+'}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex gap-2">
                  <div className="flex-1">
                    <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Số lượng</label>
                    <input 
                      required
                      type="number" 
                      min="0"
                      placeholder="VD: 100"
                      className={`w-full border-2 rounded-xl px-3 py-2.5 text-sm outline-none font-mono font-medium transition-all ${Number(newTrip.bags) > 300 ? 'border-red-400 focus:ring-4 focus:ring-red-500/20 focus:border-red-500 text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40' : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-100 hover:border-slate-300 focus:border-primary-500 focus:ring-4 focus:ring-primary-500/20 bg-white dark:bg-slate-900'}`}
                      value={newTrip.bags}
                      onChange={e => {
                        setNewTrip({...newTrip, bags: e.target.value});
                        if (e.target.value && Number(e.target.value) > 0) setFormError('');
                      }}
                    />
                  </div>
                  <div className="w-24 shrink-0">
                    <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Loại</label>
                    <select 
                      className="w-full border-2 border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-100 hover:border-slate-300 focus:border-primary-500 focus:ring-4 focus:ring-primary-500/20 outline-none transition-all bg-white dark:bg-slate-900"
                      value={newTrip.unitType || 'bao25'}
                      onChange={e => setNewTrip({...newTrip, unitType: e.target.value as any})}
                    >
                      <option value="bao25">Bao 25kg</option>
                      <option value="bao20">Bao 20kg</option>
                      <option value="tui">Túi/Khác</option>
                    </select>
                  </div>
                  {newTrip.unitType === 'tui' && (
                    <div className="w-20 shrink-0">
                      <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Tổng KG</label>
                      <input 
                        required
                        type="number" 
                        min="0"
                        placeholder="VD: 500"
                        className="w-full border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl px-3 py-2.5 text-sm font-medium font-mono text-slate-700 dark:text-slate-100 hover:border-slate-300 focus:border-primary-500 focus:ring-4 focus:ring-primary-500/20 outline-none transition-all"
                        value={newTrip.customKg || ''}
                        onChange={e => setNewTrip({...newTrip, customKg: e.target.value})}
                      />
                    </div>
                  )}
                </div>
                
                <div className="col-span-2">
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Kho xuất hàng</label>
                  <Select
                    isMulti
                    options={[
                      { value: 'Kho A', label: 'Kho A' },
                      { value: 'Kho B', label: 'Kho B' },
                      { value: 'Kho C', label: 'Kho C' },
                      { value: 'Kho Ngoài', label: 'Kho Ngoài' }
                    ]}
                    value={(() => {
                      const sel = parseWarehouseString(newTrip.warehouse);
                      const list: { value: string; label: string }[] = [];
                      if (sel.hasA) list.push({ value: 'Kho A', label: 'Kho A' });
                      if (sel.hasB) list.push({ value: 'Kho B', label: 'Kho B' });
                      if (sel.hasC) list.push({ value: 'Kho C', label: 'Kho C' });
                      if (sel.hasNgoai) list.push({ value: 'Kho Ngoài', label: 'Kho Ngoài' });
                      return list;
                    })()}
                    onChange={(selected: any) => {
                      const joined = (selected || []).map((s: any) => s.value).join(' ');
                      const parsed = parseWarehouseString(joined);
                      setNewTrip({ ...newTrip, warehouse: formatWarehouseString(parsed) });
                    }}
                    placeholder="Chọn kho..."
                    className="text-xs"
                    menuPortalTarget={document.body}
  menuPosition="fixed"
                    styles={{
                      control: (base, state) => ({ 
                        ...base, 
                        minHeight: '42px', 
                        borderRadius: '0.75rem',
                        borderWidth: '2px',
                        borderColor: state.isFocused ? '#3b82f6' : '#e2e8f0',
                        boxShadow: state.isFocused ? '0 0 0 4px rgba(59, 130, 246, 0.2)' : 'none',
                        transition: 'all 0.2s ease',
                        '&:hover': {
                          borderColor: state.isFocused ? '#3b82f6' : '#cbd5e1'
                        }
                      }),
                      menuPortal: base => ({ ...base, zIndex: 9999 }),
                      menu: base => ({ ...base, borderRadius: '0.75rem', overflow: 'hidden', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)' })
                    }}
                  />
                </div>
              </div>
            </div>

            <div className="bg-slate-50 dark:bg-slate-900/60 p-4 rounded-xl border border-slate-200 dark:border-slate-700 flex flex-col gap-4 shadow-sm hover:border-rose-300 transition-colors">
              <h3 className="font-bold text-slate-700 dark:text-slate-200 text-xs border-b border-slate-200 dark:border-slate-700 pb-2 flex items-center gap-2"><MapPin size={16} className="text-rose-500" /> LỘ TRÌNH ĐIỂM ĐẾN</h3>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Khách hàng</label>
                <CreatableSelect
                  required
                  formatOptionLabel={formatOptionLabel}
                  options={customers.map(c => ({ value: c.id, label: c.name }))}
                  value={customers.find(c => c.id === newTrip.customerId) ? { value: newTrip.customerId, label: customers.find(c => c.id === newTrip.customerId)?.name } : null}
                  onChange={(option: any) => setNewTrip({...newTrip, customerId: option?.value || ''})}
                  onCreateOption={(inputValue) => {
                    const newId = `KH-${Date.now()}`;
                    const newCustomer = { id: newId, name: inputValue, address: '', distanceKm: 0 };
                    setCustomers([...customers, newCustomer]);
                    setNewTrip({...newTrip, customerId: newId});
                  }}
                  formatCreateLabel={(inputValue) => `Thêm khách hàng "${inputValue}"`}
                  placeholder="Tìm và chọn Khách hàng..."
                  className="text-xs"
                  styles={{
                    control: (base, state) => ({ 
                      ...base, 
                      minHeight: '42px', 
                      borderRadius: '0.75rem', 
                      borderWidth: '2px', 
                      borderColor: state.isFocused ? '#3b82f6' : '#e2e8f0', 
                      boxShadow: state.isFocused ? '0 0 0 4px rgba(59, 130, 246, 0.2)' : 'none',
                      transition: 'all 0.2s ease',
                      '&:hover': {
                        borderColor: state.isFocused ? '#3b82f6' : '#cbd5e1'
                      }
                    }),
                    valueContainer: (base) => ({ ...base, padding: '2px 12px' }),
                    input: (base) => ({ ...base, margin: 0, padding: 0 }),
                    menu: (base) => ({ ...base, zIndex: 9999, borderRadius: '0.75rem', overflow: 'hidden', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)' }),
                    option: (base, state) => ({ ...base, padding: '10px 12px', backgroundColor: state.isFocused ? '#f1f5f9' : 'white', color: '#334155', cursor: 'pointer' })
                  }}
                />
              </div>
              <div className="flex items-center gap-2 mb-1 mt-2">
                <label className="flex items-center gap-1.5 text-xs font-bold text-orange-600 cursor-pointer bg-orange-50 px-2 py-1 rounded-lg border border-orange-200 hover:bg-orange-100 transition-colors w-max">
                  <input type="checkbox" checked={newTrip.isTransfer || false} onChange={e => setNewTrip({...newTrip, isTransfer: e.target.checked})} className="accent-orange-500 w-3 h-3" />
                  Cần Tăng Bo
                </label>
                {newTrip.isTransfer && (
                  <Select
                    options={[
                      { label: 'Tài xế nội bộ', options: ["Thắng", "Sương", "Thuận", "Tình", "Hưng", "Tường", "Thu"].map(d => ({ value: d, label: getDriverLabel(d) })) },
                      { label: 'Khác', options: [{ value: 'Khách', label: getDriverLabel('Khách') }, { value: 'Chưa xếp xe', label: 'Chưa xếp xe' }] }
                    ]}
                    value={newTrip.transferDriver ? { value: newTrip.transferDriver, label: newTrip.transferDriver } : null}
                    onChange={(selected: any) => setNewTrip({...newTrip, transferDriver: selected?.value || ''})}
                    placeholder="Chọn xe tăng bo..."
                    isClearable
                    className="flex-1 text-xs"
                    menuPortalTarget={document.body}
  menuPosition="fixed"
                    styles={{
                      control: (base, state) => ({
                        ...base,
                        minHeight: '42px',
                        borderRadius: '0.75rem',
                        borderWidth: '2px',
                        borderColor: state.isFocused ? '#f97316' : '#fed7aa',
                        boxShadow: state.isFocused ? '0 0 0 4px rgba(249, 115, 22, 0.2)' : 'none',
                        transition: 'all 0.2s ease',
                        '&:hover': {
                          borderColor: state.isFocused ? '#f97316' : '#fdba74'
                        }
                      }),
                      menuPortal: base => ({ ...base, zIndex: 9999 }),
                      menu: base => ({ ...base, borderRadius: '0.75rem', overflow: 'hidden' })
                    }}
                  />
                )}
              </div>
              <div className="flex-1 flex flex-col">
                <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Ghi chú sự cố (nếu có)</label>
                <div className="relative flex-1 flex flex-col">
                  <textarea 
                    placeholder="VD: Xe hỏng, đường cấm, đợi lâu..."
                    className="w-full border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-100 hover:border-slate-300 focus:border-rose-400 focus:ring-4 focus:ring-rose-400/20 outline-none pr-10 resize-none flex-1 min-h-[70px] transition-all"
                    value={newTrip.note}
                    onChange={e => setNewTrip({...newTrip, note: e.target.value})}
                  />
                  <button
                    type="button"
                    onClick={startListening}
                    className={`absolute right-2 bottom-2 p-1.5 rounded-full transition-colors shadow-sm border ${isListening ? 'text-red-600 bg-red-100 border-red-200 animate-pulse' : 'text-slate-500 dark:text-slate-300 bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40'}`}
                    title="Đọc ghi chú bằng giọng nói"
                  >
                    {isListening ? <MicOff size={14} /> : <Mic size={14} />}
                  </button>
                </div>
              </div>
            </div>

            <div className="bg-slate-50 dark:bg-slate-900/60 p-4 rounded-xl border border-slate-200 dark:border-slate-700 flex flex-col gap-4 shadow-sm hover:border-teal-300 transition-colors">
              <h3 className="font-bold text-slate-700 dark:text-slate-200 text-xs border-b border-slate-200 dark:border-slate-700 pb-2 flex items-center gap-2"><Users size={16} className="text-teal-500" /> PHÂN CÔNG LƠ XE</h3>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 mb-[-8px]">Chọn các thành viên đi cùng (thường 2 người)</p>
              <div className="flex flex-col gap-2">
                <Select
                  isMulti
                  options={helpers.map(h => {
                    const kpis = calculateHelperKPIs(trips, globalFilterDateStr || getLocalDateString());
                    const kpi = kpis[h.id] || 0;
                    return { value: h.id, label: `${h.name} (KPI: ${kpi.toFixed(1)}) ${h.isBackup ? ' - Dự bị' : ''}` };
                  })}
                  value={(newTrip.helperIds || []).map(hId => {
                    const h = helpers.find(x => x.id === hId);
                    return h ? { value: h.id, label: h.name } : { value: hId, label: hId };
                  })}
                  onChange={(selected: any) => setNewTrip({...newTrip, helperIds: selected.map((s:any) => s.value)})}
                  placeholder="Chọn lơ xe..."
                  className="text-xs"
                  menuPortalTarget={document.body}
                  menuPosition="fixed"
                  styles={{
                    control: (base, state) => ({
                      ...base,
                      minHeight: '42px',
                      borderRadius: '0.75rem',
                      borderWidth: '2px',
                      borderColor: state.isFocused ? '#14b8a6' : '#ccfbf1',
                      boxShadow: state.isFocused ? '0 0 0 4px rgba(20, 184, 166, 0.2)' : 'none',
                      transition: 'all 0.2s ease',
                      '&:hover': {
                        borderColor: state.isFocused ? '#14b8a6' : '#99f6e4'
                      }
                    }),
                    menuPortal: base => ({ ...base, zIndex: 9999 }),
                    menu: base => ({ ...base, borderRadius: '0.75rem', overflow: 'hidden' })
                  }}
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3 mt-2 border-t border-slate-100 dark:border-slate-700 pt-4">
            <button 
              type="button"
              onClick={() => setIsAdding(false)}
              className="px-6 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-lg text-xs font-bold transition-colors shadow-sm"
            >
              HỦY THÊM
            </button>
            <button 
              type="submit"
              className="px-6 py-2 bg-gradient-to-r from-primary-600 to-primary-500 text-white rounded-lg hover:from-primary-700 hover:to-primary-600 text-xs font-bold transition-all shadow-md hover:shadow-lg flex items-center gap-2"
            >
              <Plus size={16} /> LƯU CHUYẾN MỚI
            </button>
          </div>
        </form>
      )}

      
      {/* --- Filter Section: Consolidated 2-Row Sleek Layout --- */}
      {(() => {
        const activeFilterCount = (filterDriver !== 'all' ? 1 : 0) + 
          (filterTripNumber !== 'all' ? 1 : 0) + 
          (filterHelper !== 'all' ? 1 : 0) + 
          (globalCargoFilter !== 'all' ? 1 : 0) + 
          (sortBags !== 'none' || sortKm !== 'none' ? 1 : 0) + 
          (showIncompleteOnly ? 1 : 0);

        const resetAllFilters = () => {
          setFilterDriver('all');
          setFilterHelper('all');
          setFilterTripNumber('all');
          if (setGlobalCargoFilter) setGlobalCargoFilter('all');
          setSortBags('none');
          setSortKm('none');
          setShowIncompleteOnly(false);
        };

        return (
          <div className="bg-white dark:bg-slate-800/90 rounded-2xl shadow-xs border border-slate-200 dark:border-slate-700 p-2.5 sm:p-3 mb-3 print:hidden transition-all">
            {/* Row 1: Date Quick Chips (Left) + Filter Toggle & Action Buttons (Right) */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              {/* Date Quick Filter Chips */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 -mx-1 px-1">
                <button 
                  onClick={() => { setGlobalFilterMode('day'); setGlobalFilterDateStr(yesterday); }} 
                  className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-colors shrink-0 ${globalFilterMode === 'day' && globalFilterDateStr === yesterday ? 'bg-[#b85a53] text-white border-[#b85a53] shadow-xs' : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:bg-slate-50'}`}
                >
                  Hôm qua
                </button>
                <button 
                  onClick={() => { setGlobalFilterMode('day'); setGlobalFilterDateStr(today); }} 
                  className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-colors shrink-0 ${globalFilterMode === 'day' && globalFilterDateStr === today ? 'bg-[#b85a53] text-white border-[#b85a53] shadow-xs' : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:bg-slate-50'}`}
                >
                  Hôm nay
                </button>
                <button 
                  onClick={() => { setGlobalFilterMode('day'); setGlobalFilterDateStr(tomorrow); }} 
                  className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-colors shrink-0 ${globalFilterMode === 'day' && globalFilterDateStr === tomorrow ? 'bg-[#b85a53] text-white border-[#b85a53] shadow-xs' : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:bg-slate-50'}`}
                >
                  Ngày mai
                </button>
                <button 
                  onClick={() => { setGlobalFilterMode('week'); setGlobalFilterDateStr(today); }} 
                  className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-colors shrink-0 ${globalFilterMode === 'week' && globalFilterDateStr === today ? 'bg-[#b85a53] text-white border-[#b85a53] shadow-xs' : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:bg-slate-50'}`}
                >
                  Tuần này
                </button>
                <button 
                  onClick={() => { setGlobalFilterMode('month'); setGlobalFilterDateStr(today); }} 
                  className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-colors shrink-0 ${globalFilterMode === 'month' && globalFilterDateStr.substring(0,7) === today.substring(0,7) ? 'bg-[#b85a53] text-white border-[#b85a53] shadow-xs' : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:bg-slate-50'}`}
                >
                  Tháng này
                </button>
                <button 
                  onClick={() => { setGlobalFilterMode('all'); }} 
                  className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-colors shrink-0 ${globalFilterMode === 'all' ? 'bg-[#b85a53] text-white border-[#b85a53] shadow-xs' : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:bg-slate-50'}`}
                >
                  Tất cả
                </button>
              </div>

              {/* Action Buttons: Advanced Filter Toggle, Reset & Bulk Delete */}
              <div className="flex items-center gap-1.5 ml-auto">
                {activeFilterCount > 0 && (
                  <button 
                    onClick={resetAllFilters}
                    className="px-2.5 py-1.5 text-xs font-bold text-rose-600 hover:text-rose-700 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 rounded-xl flex items-center gap-1 transition-colors cursor-pointer"
                    title="Xóa tất cả bộ lọc về mặc định"
                  >
                    <RotateCcw size={12} />
                    <span>Xóa lọc</span>
                  </button>
                )}

                {/* Collapsible Advanced Filter Toggle Button */}
                <button 
                  onClick={() => setIsMobileFilterOpen(prev => !prev)}
                  className={`px-3 py-1.5 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-all cursor-pointer ${
                    isMobileFilterOpen || activeFilterCount > 0
                      ? 'bg-[#b85a53] text-white shadow-xs'
                      : 'bg-slate-100 dark:bg-slate-700/80 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-600'
                  }`}
                  title={isMobileFilterOpen ? "Thu gọn bảng lọc nâng cao" : "Mở rộng bộ lọc chi tiết (tài xế, lơ xe, chuyến, loại hàng...)"}
                >
                  <SlidersHorizontal size={13} />
                  <span>Bộ Lọc Nâng Cao</span>
                  {activeFilterCount > 0 && (
                    <span className="px-1.5 py-0.2 rounded-full bg-white/20 text-white text-[10px] font-black">
                      {activeFilterCount}
                    </span>
                  )}
                  {isMobileFilterOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                </button>

                {/* Bulk delete icon */}
                <button 
                  onClick={() => setIsBulkDeleteModalOpen(true)}
                  className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl transition-colors cursor-pointer border border-transparent hover:border-rose-200"
                  title="Xóa dữ liệu chuyến hàng loạt"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>

            {/* Row 2 (When Collapsed): Compact Breadcrumb Summary of Active Filters */}
            {!isMobileFilterOpen && (
              <div 
                onClick={() => setIsMobileFilterOpen(true)}
                className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-700/60 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 cursor-pointer hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
                title="Bấm để mở rộng bảng lọc chi tiết"
              >
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-bold uppercase tracking-wider text-[10px] text-slate-400 dark:text-slate-500">Đang lọc:</span>
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-700/60 text-slate-700 dark:text-slate-300 font-semibold">
                    Loại: {globalCargoFilter === 'all' ? 'Tất cả' : globalCargoFilter === 'bao25' ? 'Bao 25kg' : globalCargoFilter === 'bao20' ? 'Bao 20kg' : 'Túi'}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-700/60 text-slate-700 dark:text-slate-300 font-semibold">
                    Tài xế: {filterDriver === 'all' ? 'Tất cả' : filterDriver}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-700/60 text-slate-700 dark:text-slate-300 font-semibold">
                    Lơ: {filterHelper === 'all' ? 'Tất cả' : filterHelper}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-700/60 text-slate-700 dark:text-slate-300 font-semibold">
                    Chuyến: {filterTripNumber === 'all' ? 'Tất cả' : 'C' + filterTripNumber}
                  </span>
                  {showIncompleteOnly && (
                    <span className="px-2 py-0.5 rounded-md bg-orange-100 text-orange-800 font-bold">
                      Đang lọc lỗi
                    </span>
                  )}
                </div>
                <span className="text-[10px] text-primary-600 dark:text-primary-400 font-bold hover:underline shrink-0 ml-2">
                  Chạm để tùy chỉnh ▾
                </span>
              </div>
            )}

            {/* Expanded Filter Fields Grid */}
            {isMobileFilterOpen && (
              <div className="pt-3 mt-2 border-t border-slate-100 dark:border-slate-700/60 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-8 gap-2.5 animate-fadeIn">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Loại Hàng</label>
                  <select className="w-full border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-lg p-1.5 text-xs outline-none focus:ring-2 focus:ring-[#b85a53]/20" value={globalCargoFilter} onChange={e => setGlobalCargoFilter && setGlobalCargoFilter(e.target.value as any)}>
                    <option value="all">Tất cả</option>
                    <option value="bao25">Bao 25kg</option>
                    <option value="bao20">Bao 20kg</option>
                    <option value="tui">Túi</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Lọc xem theo</label>
                  <select 
                    className="w-full border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-lg p-1.5 text-xs outline-none focus:ring-2 focus:ring-[#b85a53]/20"
                    value={globalFilterMode}
                    onChange={e => setGlobalFilterMode(e.target.value as any)}
                  >
                    <option value="all">Tất cả</option>
                    <option value="day">Ngày</option>
                    <option value="week">Tuần</option>
                    <option value="month">Tháng</option>
                    <option value="range">Khoảng ngày</option>
                  </select>
                </div>
                
                {(globalFilterMode === 'day' || globalFilterMode === 'week') && (
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Chọn ngày</label>
                    <input type="date" className="w-full border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-lg p-1.5 text-xs outline-none" value={globalFilterDateStr} onChange={e => { setGlobalFilterDateStr(e.target.value); if (globalFilterMode === 'day') setUploadDate(e.target.value); }} />
                  </div>
                )}

                {globalFilterMode === 'month' && (
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Chọn tháng</label>
                    <input type="month" className="w-full border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-lg p-1.5 text-xs outline-none" value={globalFilterDateStr.substring(0,7)} onChange={e => setGlobalFilterDateStr(e.target.value + '-01')} />
                  </div>
                )}

                {globalFilterMode === 'range' && (
                  <>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Từ ngày</label>
                      <input type="date" className="w-full border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-lg p-1.5 text-xs outline-none" value={globalFilterStartDate} onChange={e => setGlobalFilterStartDate(e.target.value)} />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Đến ngày</label>
                      <input type="date" className="w-full border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-lg p-1.5 text-xs outline-none" value={globalFilterEndDate} onChange={e => setGlobalFilterEndDate(e.target.value)} />
                    </div>
                  </>
                )}
                
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Tài xế</label>
                  <select className="w-full border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-lg p-1.5 text-xs outline-none focus:ring-2 focus:ring-[#b85a53]/20" value={filterDriver} onChange={e => setFilterDriver(e.target.value)}>
                    <option value="all">Tất cả tài xế</option>
                    {uniqueDrivers.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Lơ xe</label>
                  <select className="w-full border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-lg p-1.5 text-xs outline-none focus:ring-2 focus:ring-[#b85a53]/20" value={filterHelper} onChange={e => setFilterHelper(e.target.value)}>
                    <option value="all">Tất cả lơ xe</option>
                    {uniqueHelpers.map(h => <option key={h} value={h}>{h}</option>)}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Chuyến</label>
                  <select className="w-full border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-lg p-1.5 text-xs outline-none focus:ring-2 focus:ring-[#b85a53]/20" value={filterTripNumber} onChange={e => setFilterTripNumber(e.target.value)}>
                    <option value="all">Tất cả chuyến</option>
                    <option value="1">C1: Chính</option>
                    <option value="2">C2: Chuyến 2</option>
                    <option value="3">C3: Chuyến 3</option>
                    <option value="4+">C4+: Chuyến 4+</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Số bao</label>
                  <select className="w-full border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-lg p-1.5 text-xs outline-none" value={sortBags} onChange={e => {setSortBags(e.target.value as any); if(e.target.value !== 'none') setSortKm('none');}}>
                    <option value="none">Mặc định</option>
                    <option value="desc">Nhiều nhất</option>
                    <option value="asc">Ít nhất</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Số KM</label>
                  <select className="w-full border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-lg p-1.5 text-xs outline-none" value={sortKm} onChange={e => {setSortKm(e.target.value as any); if(e.target.value !== 'none') setSortBags('none');}}>
                    <option value="none">Mặc định</option>
                    <option value="desc">Nhiều nhất</option>
                    <option value="asc">Ít nhất</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Cảnh báo</label>
                  <button 
                    onClick={() => setShowIncompleteOnly(!showIncompleteOnly)}
                    className={`w-full border rounded-lg px-2 py-1.5 text-xs outline-none transition-colors flex items-center justify-center gap-1 font-bold cursor-pointer ${showIncompleteOnly ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-300' : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50'}`}
                  >
                    {showIncompleteOnly ? 'Đang lọc lỗi' : 'Lọc lỗi'}
                  </button>
                </div>
              </div>
            )}
          </div>
        );
      })()}

      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-stone-200 dark:border-slate-800 overflow-hidden flex flex-col mb-4">

        {/* Legend bar */}
        <div className="px-3.5 py-2.5 bg-stone-50/90 dark:bg-slate-800/80 border-b border-stone-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <span className="text-[11px] font-bold text-stone-400 dark:text-slate-500 uppercase mr-1">Chuyến:</span>
            <span className="px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 font-bold border border-blue-200/90 dark:border-blue-800/60 inline-flex items-center gap-1 text-[11px]">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span> C1
            </span>
            <span className="px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-bold border border-emerald-200/90 dark:border-emerald-800/60 inline-flex items-center gap-1 text-[11px]">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> C2
            </span>
            <span className="px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 font-bold border border-amber-200/90 dark:border-amber-800/60 inline-flex items-center gap-1 text-[11px]">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span> C3
            </span>
            <span className="px-2 py-0.5 rounded-full bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 font-bold border border-purple-200/90 dark:border-purple-800/60 inline-flex items-center gap-1 text-[11px]">
              <span className="w-1.5 h-1.5 rounded-full bg-purple-500"></span> C4+
            </span>
          </div>
          <div className="flex items-center gap-2">
            {/* View Switcher: Bảng Thu Gọn vs Lưới Thẻ */}
            <div className="flex items-center bg-stone-100 dark:bg-slate-700/60 p-0.5 rounded-lg border border-stone-200 dark:border-slate-700 text-xs font-bold">
              <button
                type="button"
                onClick={() => handleSetDisplayMode('table')}
                className={`px-2.5 py-1 rounded-md flex items-center gap-1.5 transition-all text-[11px] cursor-pointer ${
                  displayMode === 'table'
                    ? 'bg-white dark:bg-slate-800 text-primary-700 dark:text-primary-300 shadow-2xs font-black'
                    : 'text-stone-600 dark:text-slate-400 hover:text-stone-900'
                }`}
                title="Bảng dữ liệu đa cột: Hiển thị tối đa 25-30 chuyến xe trên 1 màn hình với độ phủ số liệu cao nhất"
              >
                <Table size={12} className={displayMode === 'table' ? 'text-primary-600' : ''} />
                <span>Bảng Đa Cột (Độ Phủ Cao)</span>
              </button>
              <button
                type="button"
                onClick={() => handleSetDisplayMode('cards')}
                className={`px-2.5 py-1 rounded-md flex items-center gap-1.5 transition-all text-[11px] cursor-pointer ${
                  displayMode === 'cards'
                    ? 'bg-white dark:bg-slate-800 text-primary-700 dark:text-primary-300 shadow-2xs font-black'
                    : 'text-stone-600 dark:text-slate-400 hover:text-stone-900'
                }`}
                title="Lưới thẻ chạm trực quan"
              >
                <LayoutGrid size={12} />
                <span>Dạng Thẻ</span>
              </button>
            </div>

            <div className="text-stone-500 dark:text-slate-400 text-[11px] font-medium hidden md:block">
              Tổng: <strong className="text-stone-800 dark:text-slate-200 font-bold">{displayedTrips.length}</strong> chuyến
            </div>
          </div>
        </div>

        {/* 1. TABLET & MOBILE VIEW: 2-Column Responsive Card Grid (shown when displayMode === 'cards' OR on mobile screens) */}
        <div className={`${displayMode === 'cards' ? 'block' : 'sm:hidden'} p-2 sm:p-3.5 bg-slate-50/50 dark:bg-slate-900/40`}>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
            {displayedTrips.map((t) => {
              const customer = customers.find(c => c.id === t.customerId);
              let helperNames = (t.helperIds || [])
                .map(id => helpers.find(h => h.id === id)?.name)
                .filter(Boolean)
                .join(', ');
              if (!helperNames && t.helperId) {
                 helperNames = helpers.find(h => h.id === t.helperId)?.name || '';
              }
              const isTransferNeeded = t.isTransfer && !t.transferDriver;
              const isTransferAssigned = t.isTransfer && t.transferDriver;

              const borderAccent = isTransferNeeded 
                ? 'border-l-4 border-l-amber-500 bg-amber-50/20'
                : isTransferAssigned
                ? 'border-l-4 border-l-yellow-400 bg-yellow-50/20'
                : t.tripNumber === 1 
                ? 'border-l-4 border-l-blue-500' 
                : t.tripNumber === 2 
                ? 'border-l-4 border-l-emerald-500' 
                : t.tripNumber === 3 
                ? 'border-l-4 border-l-amber-500' 
                : 'border-l-4 border-l-purple-500';

              return (
                <div 
                  key={t.id} 
                  onClick={() => setEditingTripModal(t)}
                  className={`bg-white dark:bg-slate-800 rounded-xl border border-slate-200/90 dark:border-slate-700/80 p-3 shadow-2xs hover:shadow-xs active:bg-slate-50 dark:active:bg-slate-700/50 transition-all cursor-pointer flex flex-col justify-between ${borderAccent}`}
                >
                  <div>
                    {/* Row 1: Header - Chuyến + Tài xế + Kho + Ngày & Thao tác */}
                    <div className="flex items-center justify-between gap-1 pb-2 border-b border-slate-100 dark:border-slate-700/60">
                      <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                        {/* Chuyến badge */}
                        <span className={`px-2 py-0.5 rounded-md text-[11px] font-black border ${
                          t.tripNumber === 1 ? 'bg-blue-50 text-blue-700 border-blue-200' :
                          t.tripNumber === 2 ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                          t.tripNumber === 3 ? 'bg-amber-50 text-amber-700 border-amber-200' :
                          'bg-purple-50 text-purple-700 border-purple-200'
                        }`}>
                          C{t.tripNumber}
                        </span>

                        {/* Driver */}
                        <span className="font-bold text-xs text-slate-800 dark:text-slate-200 flex items-center gap-1">
                          👤 {(!t.driver || t.driver === 'Chưa xếp xe' || t.driver === 'Cần phân bổ') ? (
                            <span className="text-amber-700 font-bold bg-amber-50 dark:bg-amber-950/40 px-1.5 py-0.2 rounded text-[11px]">Cần xếp</span>
                          ) : t.driver === 'Khách' ? (
                            <span className="text-[#b85a53] font-bold bg-[#fcedea] px-1.5 py-0.2 rounded text-[11px]">Khách</span>
                          ) : (
                            <span>{t.driver}</span>
                          )}
                          {t.vehicle && (
                            <span className="text-[10px] font-mono text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-950/50 px-1 py-0.2 rounded border border-sky-100 dark:border-sky-900">
                              {t.vehicle}
                            </span>
                          )}
                        </span>

                        {/* Warehouse */}
                        {t.warehouse && t.warehouse.trim() !== '' && (
                          <span className={`px-1.5 py-0.2 rounded text-[10px] font-bold border ${getWarehouseBadgeColor(t.warehouse)}`}>
                            {getWarehouseDisplayLabel(t.warehouse)}
                          </span>
                        )}
                      </div>

                      {/* Actions & Date */}
                      <div className="flex items-center gap-1 shrink-0" onClick={e => e.stopPropagation()}>
                        <span className="text-[11px] font-mono font-medium text-slate-400 mr-1 tabular-nums">
                          {formatDateVNShort(t.date)}
                        </span>
                        <button
                          type="button"
                          onClick={() => setExternalModalTrip(t)}
                          className={`px-1.5 py-1 rounded-md text-[10px] font-bold transition-colors cursor-pointer ${
                            t.externalDispatch || t.driver === 'Khách' || !t.driver || t.driver === 'Chưa xếp xe' || t.driver === 'Cần phân bổ'
                              ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 hover:bg-amber-100'
                              : 'text-slate-500 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40'
                          }`}
                          title="Điều phối Xe Ngoài / App giao gấp"
                        >
                          Xe ngoài
                        </button>
                        <button 
                          type="button"
                          onClick={() => printDispatchOrders([t], customers, helpers, vehicles || [], { paperSize: 'A5' })}
                          className="p-1 text-slate-400 hover:text-blue-600 active:bg-blue-50 dark:active:bg-blue-950/40 rounded-md transition-colors cursor-pointer"
                          title="In Lệnh điều xe & Phiếu giao hàng (A5/A4)"
                        >
                          <Printer size={15} />
                        </button>
                        <button 
                          type="button"
                          onClick={() => setEditingTripModal(t)}
                          className="p-1 text-slate-400 hover:text-[#b85a53] active:bg-slate-100 dark:active:bg-slate-700 rounded-md transition-colors"
                          title="Sửa chuyến"
                        >
                          <Edit3 size={15} />
                        </button>
                        <button 
                          type="button"
                          onClick={() => confirmDelete(t.id)}
                          className="p-1 text-slate-400 hover:text-rose-600 active:bg-rose-50 dark:active:bg-rose-950/40 rounded-md transition-colors"
                          title="Xóa chuyến"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>

                    {/* Row 2: Customer Name (Prominent & Clear) */}
                    <div className="py-2">
                      <div className="text-sm font-black text-slate-900 dark:text-white leading-tight">
                        {customer ? customer.name : (t.customerName || 'Chưa chọn khách hàng')}
                      </div>
                      {t.externalDispatch && (
                        <div className="mt-1 text-[11px] font-semibold text-amber-800 dark:text-amber-300 tabular-nums">
                          Xe ngoài: {t.externalDispatch.providerName}
                          {t.externalDispatch.vehiclePlate ? ` · ${t.externalDispatch.vehiclePlate}` : ''}
                          {t.externalDispatch.costVnd ? ` · ${t.externalDispatch.costVnd.toLocaleString('vi-VN')}đ` : ''}
                        </div>
                      )}
                      {t.note && (
                        <div className="text-[11px] text-amber-800 dark:text-amber-300 font-medium mt-1 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded border border-amber-200 dark:border-amber-800/60 inline-flex items-center gap-1">
                          <span>⚠️</span>
                          <span>{t.note}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Row 3: Key Metrics Bar */}
                  <div className="flex items-center justify-between gap-1 pt-2 border-t border-slate-100 dark:border-slate-700/60 text-xs mt-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="inline-flex items-center gap-1 font-bold text-slate-800 dark:text-slate-100 bg-slate-100 dark:bg-slate-700/70 px-2 py-0.5 rounded-md font-mono text-[11px]">
                        📦 <b>{t.bags}</b> bao <span className="font-normal text-[10px] text-slate-500 font-sans">({getTripKg(t)}kg)</span>
                      </span>
                      <span className="inline-flex items-center gap-0.5 font-bold text-[#b85a53] dark:text-[#f88981] bg-rose-50 dark:bg-rose-950/40 px-2 py-0.5 rounded-md font-mono text-[11px]">
                        🛣️ {customer ? customer.distanceKm : 0} km
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      {t.isTransfer && (
                        <span className="text-[10px] font-bold text-amber-800 dark:text-amber-300 bg-amber-100 dark:bg-amber-900/50 px-1.5 py-0.5 rounded">
                          Tăng bo {t.transferDriver ? `(${t.transferDriver})` : '⚠️'}
                        </span>
                      )}
                      {helperNames && (
                        <span className="text-[10px] text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-700 px-1.5 py-0.5 rounded max-w-[110px] truncate" title={helperNames}>
                          👥 {helperNames}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {displayedTrips.length === 0 && (
            <div className="py-8 text-center text-slate-400 text-xs italic bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
              Chưa có chuyến đi nào phù hợp với bộ lọc.
            </div>
          )}
        </div>

        {/* 2. TABLET & DESKTOP VIEW: Full Multi-Column Data Table (shown when displayMode === 'table') */}
        <div className={`${displayMode === 'table' ? 'hidden sm:block' : 'hidden'} overflow-x-auto touch-scroll`} ref={parentRef}>
          <table className="w-full text-xs text-left border-collapse">
            <thead className="bg-stone-100/80 dark:bg-slate-800 sticky top-0 border-b border-stone-200 dark:border-slate-700 z-10 text-[10px]">
              <tr>
                <th className="px-2 py-1.5 font-bold text-stone-600 dark:text-slate-300 uppercase tracking-wider w-20">Ngày</th>
                <th className="px-2 py-1.5 font-bold text-stone-600 dark:text-slate-300 uppercase tracking-wider w-20">Kho</th>
                <th className="px-2 py-1.5 font-bold text-stone-600 dark:text-slate-300 uppercase tracking-wider w-24">Tài xế</th>
                <th className="px-1.5 py-1.5 text-center font-bold text-stone-600 dark:text-slate-300 uppercase tracking-wider w-14">Chuyến</th>
                <th className="px-2 py-1.5 font-bold text-stone-600 dark:text-slate-300 uppercase tracking-wider text-right w-24">Số bao</th>
                <th className="px-2 py-1.5 font-bold text-stone-600 dark:text-slate-300 uppercase tracking-wider w-20">Tăng bo</th>
                <th className="px-2 py-1.5 font-bold text-stone-600 dark:text-slate-300 uppercase tracking-wider min-w-[150px]">Khách hàng</th>
                <th className="px-2 py-1.5 font-bold text-stone-600 dark:text-slate-300 uppercase tracking-wider text-right w-16">Số KM</th>
                <th className="px-2 py-1.5 font-bold text-stone-600 dark:text-slate-300 uppercase tracking-wider w-24">Lơ xe</th>
                <th className="px-2 py-1.5 font-bold text-stone-600 dark:text-slate-300 uppercase tracking-wider w-28">Ghi chú</th>
                <th className="px-2 py-1.5 font-bold text-stone-600 dark:text-slate-300 uppercase tracking-wider text-right w-20">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 dark:divide-slate-800">
              {displayedTrips.map((t) => {
                const customer = customers.find(c => c.id === t.customerId);
                let helperNames = (t.helperIds || [])
                  .map(id => helpers.find(h => h.id === id)?.name)
                  .filter(Boolean)
                  .join(', ');
                if (!helperNames && t.helperId) {
                   helperNames = helpers.find(h => h.id === t.helperId)?.name || '';
                }
                const isTransferNeeded = t.isTransfer && !t.transferDriver;
                const isTransferAssigned = t.isTransfer && t.transferDriver;
                const rowClass = isTransferNeeded
                  ? 'bg-yellow-100/60 dark:bg-yellow-950/30 hover:bg-yellow-100 dark:hover:bg-yellow-950/50 border-l-[6px] border-l-yellow-400'
                  : isTransferAssigned
                  ? 'bg-yellow-50 dark:bg-yellow-950/20 hover:bg-yellow-100 dark:hover:bg-yellow-950/40 border-l-[6px] border-l-yellow-300 dark:border-l-yellow-600'
                  : t.tripNumber === 1
                  ? 'hover:bg-blue-50/40 dark:hover:bg-blue-950/20'
                  : t.tripNumber === 2
                  ? 'hover:bg-emerald-50/40 dark:hover:bg-emerald-950/20 bg-emerald-50/10 dark:bg-emerald-950/10'
                  : t.tripNumber === 3
                  ? 'hover:bg-amber-50/40 dark:hover:bg-amber-950/20 bg-amber-50/10 dark:bg-amber-950/10'
                  : t.tripNumber >= 4
                  ? 'hover:bg-purple-50/40 dark:hover:bg-purple-950/20 bg-purple-50/10 dark:bg-purple-950/10'
                  : 'hover:bg-stone-50 dark:hover:bg-slate-800/60';

                return (
                  <tr 
                    key={t.id} 
                    className={`transition-colors group cursor-pointer ${rowClass}`}
                    onClick={() => setEditingTripModal(t)}
                  >
                    <td className="px-2 py-1.5 text-stone-500 dark:text-slate-400 whitespace-nowrap">
                      <span className="font-medium text-stone-700 dark:text-slate-200">{formatDateVN(t.date)}</span>
                    </td>
                    <td className="px-2 py-1.5">
                      <div className="flex flex-wrap gap-1">
                        {t.warehouse && t.warehouse.trim() !== '' ? (
                          <span className={`px-1.5 py-0.2 rounded-md text-[10px] font-bold border transition-colors shadow-2xs ${getWarehouseBadgeColor(t.warehouse)}`}>
                            {getWarehouseDisplayLabel(t.warehouse)}
                          </span>
                        ) : (
                          <span className="text-stone-300 italic text-[10px]">---</span>
                        )}
                      </div>
                    </td>
                    <td className="px-2 py-1.5 font-bold text-stone-800 dark:text-slate-100">
                      {(!t.driver || t.driver === 'Chưa xếp xe' || t.driver === 'Cần phân bổ') ? (
                        <span className="text-amber-700 font-bold bg-amber-50 border border-amber-200 px-1.5 py-0.2 rounded text-[11px]">
                          Cần phân bổ
                        </span>
                      ) : t.driver === 'Khách' || t.externalDispatch ? (
                        <div className="flex flex-col gap-0.5">
                          <span className="text-amber-800 dark:text-amber-200 font-bold bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 px-1.5 py-0.2 rounded text-[11px] w-max">
                            {t.externalDispatch?.providerName || 'Khách / Xe ngoài'}
                          </span>
                          {(t.externalDispatch?.vehiclePlate || t.vehicle) && (
                            <span className="text-[10px] font-mono text-stone-600 dark:text-slate-300 font-semibold tabular-nums">
                              {t.externalDispatch?.vehiclePlate || t.vehicle}
                              {t.externalDispatch?.costVnd ? ` · ${t.externalDispatch.costVnd.toLocaleString('vi-VN')}đ` : ''}
                            </span>
                          )}
                        </div>
                      ) : (
                        <div className="flex flex-col">
                          <span className="text-stone-800 dark:text-slate-200 group-hover:text-[#b85a53] transition-colors font-bold text-xs">
                            {t.driver}
                          </span>
                          {t.vehicle && (
                            <span className="text-[10px] font-mono text-sky-700 dark:text-sky-300 font-semibold bg-sky-50 dark:bg-sky-950/40 px-1 rounded border border-sky-100 dark:border-sky-900 w-max mt-0.5">
                              {t.vehicle}
                            </span>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="px-1.5 py-1.5 text-center">
                      <span className={`px-1.5 py-0.2 rounded-md text-[10px] font-bold border ${t.tripNumber === 1 ? 'bg-blue-50 text-blue-700 border-blue-200' : t.tripNumber === 2 ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : t.tripNumber === 3 ? 'bg-amber-50 text-amber-700 border-amber-200' : t.tripNumber >= 4 ? 'bg-purple-50 text-purple-700 border-purple-200' : 'bg-stone-50 text-stone-600'}`}>
                        C{t.tripNumber}
                      </span>
                    </td>
                    <td className="px-2 py-1.5 text-right font-mono font-bold text-stone-800 dark:text-slate-200">
                      <div className="flex items-center justify-end gap-1 flex-wrap">
                        <span className="text-xs">{t.bags}</span> 
                        <span className="text-stone-400 font-normal text-[10px]">({getTripKg(t)}kg)</span>
                        {t.unitType === 'bao20' && <span className="text-[9px] text-amber-700 bg-amber-50 border border-amber-200 px-1 rounded">20kg</span>}
                        {t.unitType === 'tui' && <span className="text-[9px] text-purple-700 bg-purple-50 border border-purple-200 px-1 rounded">Túi</span>}
                      </div>
                    </td>
                    <td className="px-2 py-1.5">
                      {t.isTransfer ? (
                        <div className="flex flex-col">
                          <span className="text-[10px] font-bold text-amber-800 bg-amber-100 border border-amber-300 px-1.5 py-0.5 rounded-md w-fit">Tăng bo</span>
                          {t.transferDriver && <span className="text-[10px] text-stone-600 dark:text-slate-400 font-semibold mt-0.5">Xe: {t.transferDriver}</span>}
                        </div>
                      ) : (
                        <span className="text-stone-300 italic text-[10px]">---</span>
                      )}
                    </td>
                    <td className="px-2 py-1.5">
                      {customer ? (
                        <span className="font-bold text-stone-800 dark:text-slate-100 group-hover:text-[#b85a53] transition-colors text-xs flex items-center gap-1.5">
                          {customer.name}
                        </span>
                      ) : (
                        <span className="text-rose-600 font-bold bg-rose-50 border border-rose-200 px-1.5 py-0.2 rounded text-[11px]">
                          {t.customerName || 'Chưa chọn KH'}
                        </span>
                      )}
                      {t.note && (
                        <div className="text-[10px] text-amber-700 font-medium mt-0.5">
                          ⚠️ {t.note}
                        </div>
                      )}
                    </td>
                    <td className="px-2 py-1.5 text-right font-mono font-bold text-[#b85a53] dark:text-[#f88981]">
                      <span className="text-xs">{customer ? customer.distanceKm : 0} km</span>
                    </td>
                    <td className="px-2 py-1.5 text-stone-600 dark:text-slate-300">
                      {helperNames ? (
                        <span className="text-[10px] font-semibold text-stone-700 dark:text-slate-200 bg-stone-100 dark:bg-slate-800 px-1.5 py-0.2 rounded border border-stone-200 dark:border-slate-700">
                          {helperNames}
                        </span>
                      ) : (
                        <span className="text-stone-300 italic text-[11px]">-</span>
                      )}
                    </td>
                    <td className="px-2 py-1.5 text-stone-600 dark:text-slate-400">
                      {t.note ? (
                        <span className="inline-block px-1.5 py-0.2 bg-amber-50 text-amber-800 border border-amber-200 rounded text-[10px] font-medium max-w-[140px] truncate" title={t.note}>
                          {t.note}
                        </span>
                      ) : (
                        <span className="text-stone-300 italic text-[10px]">---</span>
                      )}
                    </td>
                    <td className="px-2 py-1.5 text-right" onClick={e => e.stopPropagation()}>
                      <div className="flex gap-1 justify-end items-center">
                        <button
                          type="button"
                          onClick={() => setExternalModalTrip(t)}
                          className="px-2 py-0.5 text-amber-700 dark:text-amber-300 hover:text-white hover:bg-amber-600 border border-amber-200 dark:border-amber-800 hover:border-amber-600 rounded text-[11px] font-bold transition-all inline-flex items-center gap-0.5 shadow-2xs cursor-pointer"
                          title="Đặt xe ngoài (Lalamove/Ahamove/Logivan/Nhà xe vệ tinh)"
                        >
                          <Truck size={11} />
                          <span>Xe ngoài</span>
                        </button>
                        <button 
                          type="button"
                          onClick={() => printDispatchOrders([t], customers, helpers, vehicles || [], { paperSize: 'A5' })} 
                          className="px-2 py-0.5 text-blue-700 dark:text-blue-300 hover:text-white hover:bg-blue-600 border border-blue-200 dark:border-blue-800 hover:border-blue-600 rounded text-[11px] font-bold transition-all inline-flex items-center gap-0.5 shadow-2xs cursor-pointer"
                          title="In Lệnh điều xe & Phiếu giao nhận hàng (A5/A4)"
                        >
                          <Printer size={11} />
                          <span>In Lệnh</span>
                        </button>
                        <button 
                          type="button"
                          onClick={() => setEditingTripModal(t)} 
                          className="px-2 py-0.5 text-[#b85a53] hover:text-white hover:bg-[#b85a53] border border-[#f5d5d0] hover:border-[#b85a53] rounded text-[11px] font-bold transition-all inline-flex items-center gap-0.5 shadow-2xs cursor-pointer"
                          title="Sửa chuyến"
                        >
                          <Edit3 size={12} />
                          <span>Sửa</span>
                        </button>
                        <button 
                          type="button"
                          onClick={() => confirmDelete(t.id)} 
                          className="p-1 text-rose-500 hover:text-white hover:bg-rose-500 border border-rose-200 hover:border-rose-500 rounded text-[11px] transition-all shadow-2xs cursor-pointer"
                          title="Xóa chuyến"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {displayedTrips.length === 0 && (
                <tr>
                  <td colSpan={11} className="px-3 py-8 text-center text-slate-400 italic">
                    Chưa có chuyến đi nào được ghi nhận.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

      </div>
      {/* --- Summary Tables --- */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
        {/* Table A: Drivers */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xs border border-slate-200 dark:border-slate-700 overflow-hidden">
          <div className="bg-slate-50 dark:bg-slate-900/60 px-3.5 py-2.5 border-b border-slate-200 dark:border-slate-700">
            <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-blue-500"></span>
              Phần A: Tổng kết Tài xế
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-100 dark:bg-slate-700/50">
                <tr>
                  <th className="px-3 py-2 font-semibold text-slate-500 dark:text-slate-400">Tài xế</th>
                  <th className="px-3 py-2 font-semibold text-slate-500 dark:text-slate-400 text-right">Tổng chuyến</th>
                  <th className="px-3 py-2 font-semibold text-slate-500 dark:text-slate-400 text-right">Tổng bao (kg/tấn)</th>
                  <th className="px-3 py-2 font-semibold text-slate-500 dark:text-slate-400 text-right">Tổng KM</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
                {Object.entries(driverStats).map(([name, stats]) => (
                  <tr key={name} className="hover:bg-slate-50 dark:hover:bg-slate-700/40">
                    <td className="px-3 py-2 font-bold text-slate-800 dark:text-slate-200">{name}</td>
                    <td className="px-3 py-2 text-right font-mono text-slate-700 dark:text-slate-300">{stats.trips}</td>
                    <td className="px-3 py-2 text-right font-mono text-slate-700 dark:text-slate-300">
                      {stats.bags} <span className="text-slate-400 dark:text-slate-500 font-normal text-[10px]">({stats.kg}kg / {stats.kg/1000}t)</span>
                    </td>
                    <td className="px-3 py-2 text-right font-mono font-bold text-primary-600 dark:text-primary-400">{Math.round(stats.km)}</td>
                  </tr>
                ))}
                {Object.keys(driverStats).length === 0 && (
                  <tr><td colSpan={4} className="px-3 py-4 text-center text-slate-400 dark:text-slate-500 italic">Không có dữ liệu</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Table B: Helpers */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xs border border-slate-200 dark:border-slate-700 overflow-hidden">
          <div className="bg-slate-50 dark:bg-slate-900/60 px-3.5 py-2.5 border-b border-slate-200 dark:border-slate-700">
            <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              Phần B: Tổng kết Lơ xe
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-100 dark:bg-slate-700/50">
                <tr>
                  <th className="px-3 py-2 font-semibold text-slate-500 dark:text-slate-400">Lơ xe</th>
                  <th className="px-3 py-2 font-semibold text-slate-500 dark:text-slate-400 text-right">Tổng chuyến</th>
                  <th className="px-3 py-2 font-semibold text-slate-500 dark:text-slate-400 text-right">Tổng bao (kg/tấn)</th>
                  <th className="px-3 py-2 font-semibold text-slate-500 dark:text-slate-400 text-right">Tổng KM</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
                {Object.entries(helperStats).map(([name, stats]) => (
                  <tr key={name} className="hover:bg-slate-50 dark:hover:bg-slate-700/40">
                    <td className="px-3 py-2 font-bold text-slate-800 dark:text-slate-200">{name}</td>
                    <td className="px-3 py-2 text-right font-mono text-slate-700 dark:text-slate-300">{stats.trips}</td>
                    <td className="px-3 py-2 text-right font-mono text-slate-700 dark:text-slate-300">
                      {stats.bags} <span className="text-slate-400 dark:text-slate-500 font-normal text-[10px]">({stats.kg}kg / {stats.kg/1000}t)</span>
                    </td>
                    <td className="px-3 py-2 text-right font-mono font-bold text-primary-600 dark:text-primary-400">{Math.round(stats.km)}</td>
                  </tr>
                ))}
                {Object.keys(helperStats).length === 0 && (
                  <tr><td colSpan={4} className="px-3 py-4 text-center text-slate-400 dark:text-slate-500 italic">Không có dữ liệu</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>



      {deleteConfirmId && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 print:hidden">
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-xl w-full max-w-sm overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="p-5 flex flex-col items-center text-center">
              <div className="w-12 h-12 rounded-full bg-orange-100 dark:bg-orange-950/60 flex items-center justify-center mb-4">
                <AlertTriangle className="text-orange-600 dark:text-orange-400" size={24} />
              </div>
              <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-2">Chuyển vào thùng rác</h3>
              <p className="text-slate-600 dark:text-slate-300 text-sm mb-6">Bạn có chắc chắn muốn xóa chuyến xe này? Dữ liệu sẽ được chuyển vào Kho lưu trữ (Thùng rác).</p>
              <div className="flex w-full gap-3">
                <button 
                  onClick={() => setDeleteConfirmId(null)}
                  className="flex-1 px-4 py-2 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 font-medium rounded-xl transition-colors"
                >
                  Hủy
                </button>
                <button 
                  onClick={executeDelete}
                  className="flex-1 px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white font-medium rounded-xl transition-colors shadow-sm"
                >
                  Xóa
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {isBulkDeleteModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 print:hidden">
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 flex justify-between items-center">
              <h3 className="font-bold flex items-center gap-2 text-red-600 dark:text-red-400">
                <Trash2 size={18} />
                Xóa dữ liệu hàng loạt
              </h3>
            </div>
            <div className="p-4 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Xóa theo</label>
                <select 
                  className="w-full border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 rounded-lg p-2 text-sm outline-none focus:border-red-500"
                  value={deleteMode}
                  onChange={e => setDeleteMode(e.target.value as any)}
                >
                  <option value="day">Theo ngày</option>
                  <option value="week">Theo tuần (T5 - T4)</option>
                  <option value="range">Theo khoảng ngày (tuần gãy)</option>
                  <option value="month">Theo tháng</option>
                </select>
              </div>

              {(deleteMode === 'day' || deleteMode === 'week') && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Chọn ngày</label>
                  <input type="date" className="w-full border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 rounded-lg p-2 text-sm outline-none focus:border-red-500" value={deleteDateStr} onChange={e => setDeleteDateStr(e.target.value)} />
                </div>
              )}
              {deleteMode === 'month' && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Chọn tháng</label>
                  <input type="month" className="w-full border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 rounded-lg p-2 text-sm outline-none focus:border-red-500" value={deleteDateStr.substring(0,7)} onChange={e => setDeleteDateStr(e.target.value + '-01')} />
                </div>
              )}
              {deleteMode === 'range' && (
                <div className="flex gap-2">
                  <div className="flex-1">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Từ ngày</label>
                    <input type="date" className="w-full border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 rounded-lg p-2 text-sm outline-none focus:border-red-500" value={deleteStartDate} onChange={e => setDeleteStartDate(e.target.value)} />
                  </div>
                  <div className="flex-1">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Đến ngày</label>
                    <input type="date" className="w-full border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 rounded-lg p-2 text-sm outline-none focus:border-red-500" value={deleteEndDate} onChange={e => setDeleteEndDate(e.target.value)} />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Mật khẩu xác nhận</label>
                <input 
                  type="password" 
                  className="w-full border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 rounded-lg p-2 text-sm outline-none focus:border-red-500" 
                  placeholder="Nhập mật khẩu"
                  value={bulkDeletePassword} 
                  onChange={e => setBulkDeletePassword(e.target.value)} 
                />
              </div>
              
              {bulkDeleteError && (
                <p className="text-red-500 dark:text-red-400 text-xs font-bold">{bulkDeleteError}</p>
              )}
              <p className="text-xs text-slate-500 dark:text-slate-400 italic">Hành động này sẽ xóa vĩnh viễn các chuyến xe trong khoảng thời gian đã chọn.</p>
            </div>
            <div className="px-4 py-3 bg-slate-50 dark:bg-slate-900/60 border-t border-slate-200 dark:border-slate-700 flex justify-end gap-2">
              <button 
                onClick={() => {
                  setIsBulkDeleteModalOpen(false);
                  setBulkDeleteError('');
                  setBulkDeletePassword('');
                }}
                className="px-4 py-2 text-sm font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg"
              >
                Hủy
              </button>
              <button 
                onClick={handleBulkDelete}
                className="px-4 py-2 text-sm font-bold text-white bg-red-600 hover:bg-red-700 rounded-lg shadow-sm"
              >
                Xác nhận Xóa
              </button>
            </div>
          </div>
        </div>
      )}
      {isAddingSimple && (
        <SimpleAddTripWizard
          driverDailyStats={driverDailyStats} 
          customers={customers}
          helpers={helpers}
          allTrips={trips}
          drivers={drivers}
          vehicles={vehicles}
          onCancel={() => setIsAddingSimple(false)}
          onComplete={(tripData) => {
            const tripToSave = { ...tripData };
            
            if (!tripToSave.customerId && tripToSave.customerName) {
              const newCustomer = {
                id: crypto.randomUUID(),
                name: tripToSave.customerName,
                address: 'Chưa cập nhật',
                distanceKm: 0
              };
              setCustomers([newCustomer, ...customers]);
              tripToSave.customerId = newCustomer.id;
            }
            
            const finalTrip: Trip = {
              id: crypto.randomUUID(),
              date: tripToSave.date || getLocalDateString(),
              driver: tripToSave.driver || '',
              vehicle: tripToSave.vehicle || undefined,
              tripNumber: tripToSave.tripNumber || 1,
              bags: tripToSave.bags || 0,
              unitType: tripToSave.unitType || 'bao25',
              customKg: tripToSave.customKg || null,
              customerId: tripToSave.customerId || '',
              customerName: tripToSave.customerName || null,
              helperIds: tripToSave.helperIds || [],
              warehouse: tripToSave.warehouse || null,
              isTransfer: tripToSave.isTransfer || false,
              transferDriver: tripToSave.transferDriver || null,
              createdAt: new Date().toISOString()
            };
            
            Object.keys(finalTrip).forEach(key => {
              if (finalTrip[key as keyof Trip] === null || finalTrip[key as keyof Trip] === undefined) {
                delete finalTrip[key as keyof Trip];
              }
            });
            
            setTrips([finalTrip, ...trips]);
            toast.success(`Đã thêm chuyến C${finalTrip.tripNumber} cho ${finalTrip.driver || 'tài xế'}`);
            setAuditLogs(prev => [{
              id: crypto.randomUUID(),
              tripId: finalTrip.id,
              action: 'CREATE',
              timestamp: new Date().toISOString(),
              user: 'Người dùng',
              details: `Thêm chuyến ${finalTrip.tripNumber} cho tài xế ${finalTrip.driver} (${finalTrip.bags} bao) qua Trợ lý thêm chuyến`
            }, ...prev]);
            
            setIsAddingSimple(false);
          }}
        />
      )}

      <ExternalDispatchModal
        isOpen={!!externalModalTrip}
        onClose={() => setExternalModalTrip(null)}
        trip={externalModalTrip}
        customers={customers}
        externalCarriers={externalCarriers}
        setExternalCarriers={setExternalCarriers}
        onAssignExternalDispatch={handleAssignExternalDispatch}
        onOpenCarrierDirectory={onNavigateToTab ? () => onNavigateToTab('fleet-drivers') : undefined}
      />

      <ConfirmDialog
        open={!!duplicateConfirm}
        title="Phát hiện chuyến xe trùng lặp"
        message={`Đã có chuyến C${duplicateConfirm?.tripNumber || 1} của tài xế ${duplicateConfirm?.driverName || ''} cho cùng khách hàng trong ngày này. Bạn có muốn tiếp tục lưu không?`}
        confirmLabel="Vẫn tiếp tục lưu"
        variant="warning"
        onCancel={() => setDuplicateConfirm(null)}
        onConfirm={() => {
          const pending = duplicateConfirm;
          setDuplicateConfirm(null);
          if (pending?.mode === 'add') {
            commitAddTrip();
          } else if (pending?.mode === 'edit' && pending.id) {
            commitEditTrip(pending.id);
          }
        }}
      />
    </div>
  );
}