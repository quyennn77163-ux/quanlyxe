import React, { useState, useMemo } from 'react';
import { 
  Vehicle, MaintenanceRecord, Trip, Customer, Settings 
} from '../types';
import { 
  Truck, Wrench, AlertTriangle, ShieldCheck, Calendar, 
  Plus, Edit2, Trash2, CheckCircle2, Clock, DollarSign, 
  Fuel, Search, ChevronRight, X, Save, ArrowUpRight,
  TrendingUp, BookOpen, FileSpreadsheet, Printer, Filter,
  ShieldAlert, Check, Layers, Droplet, CalendarDays, Eye, RefreshCw,
  Disc, Building2, RotateCcw, Receipt, AlertOctagon, Shield,
  Car, ArrowUpDown, ChevronUp, ChevronDown, LayoutList, LayoutGrid,
  Bell, ClipboardCheck, CheckSquare, Square, MoreVertical, Users
} from 'lucide-react';
import toast from 'react-hot-toast';
import { defaultVehicles } from '../store';
import { 
  calculateFleetMaintenanceForecast, 
  VehicleMaintenanceForecast, 
  STANDARDS_MAP, 
  ServiceLevel,
  ServicePackage
} from '../utils/maintenanceForecast';
import { 
  exportMaintenanceForecastToExcel, 
  exportMaintenanceForecastToCSV, 
  formatDateVi 
} from '../utils/exportExcel';
import MaintenanceProposalModal from '../components/MaintenanceProposalModal';
import ManufacturerHandbookModal from '../components/ManufacturerHandbookModal';
import ProactiveAlertModal from '../components/ProactiveAlertModal';
import VehiclePreTripInspectionModal from '../components/VehiclePreTripInspectionModal';
import { formatVndNumber, formatVndTextSummary, numberToVietnameseWords } from '../utils/calculations';
import { 
  getTruckTonnageGroup, 
  getVehicleDisplayGroup, 
  TruckTonnageGroupKey 
} from '../utils/truckTonnageUtils';
import { getLocalDateString } from '../utils/date';

interface Props {
  vehicles: Vehicle[];
  setVehicles: React.Dispatch<React.SetStateAction<Vehicle[]>>;
  maintenanceRecords: MaintenanceRecord[];
  setMaintenanceRecords: React.Dispatch<React.SetStateAction<MaintenanceRecord[]>>;
  trips: Trip[];
  customers: Customer[];
  settings: Settings;
  onNavigateToTab?: (tab: string) => void;
}

export default function FleetMaintenance({
  vehicles,
  setVehicles,
  maintenanceRecords,
  setMaintenanceRecords,
  trips,
  customers,
  settings,
  onNavigateToTab
}: Props) {
  const [activeTab, setActiveTab] = useState<'forecast' | 'vehicles' | 'standards' | 'history'>('forecast');
  
  // Vehicle Category filter for whole page (Tất cả, Xe Tải, Xe Cont, Xe Du Lịch)
  const [selectedVehicleCategory, setSelectedVehicleCategory] = useState<'all' | 'truck' | 'container' | 'passenger'>('all');

  // Truck Tonnage Group filter: 'all' | 'light' (<3T) | 'medium' (3T-8T) | 'heavy' (>=8T)
  const [truckTonnageFilter, setTruckTonnageFilter] = useState<'all' | 'light' | 'medium' | 'heavy'>('all');

  // Forecast view filters
  const [forecastSearch, setForecastSearch] = useState('');
  const [urgencyFilter, setUrgencyFilter] = useState<'all' | 'overdue' | 'critical' | 'warning' | 'normal'>('all');
  const [brandFilter, setBrandFilter] = useState<string>('all');
  const [forecastViewMode, setForecastViewMode] = useState<'cards' | 'table' | 'timeline'>('table');
  const [isKpiCollapsed, setIsKpiCollapsed] = useState<boolean>(true);
  const [expandedMilestonesVehicleId, setExpandedMilestonesVehicleId] = useState<string | null>(null);

  // History Tab Filter & Sort States
  const [historyFromDate, setHistoryFromDate] = useState<string>('');
  const [historyToDate, setHistoryToDate] = useState<string>('');
  const [historyPlateFilter, setHistoryPlateFilter] = useState<string>('all');
  const [historyTypeFilter, setHistoryTypeFilter] = useState<string>('all');
  const [historyCategoryFilter, setHistoryCategoryFilter] = useState<'all' | 'truck' | 'container' | 'passenger'>('all');
  const [historySearchText, setHistorySearchText] = useState<string>('');
  const [historySortBy, setHistorySortBy] = useState<'date_desc' | 'date_asc' | 'cost_desc' | 'cost_asc' | 'plate' | 'garage' | 'description'>('date_desc');
  const [deletingRecordConfirm, setDeletingRecordConfirm] = useState<MaintenanceRecord | null>(null);

  // Modals state
  const [proposalForecast, setProposalForecast] = useState<VehicleMaintenanceForecast | null>(null);
  const [isHandbookOpen, setIsHandbookOpen] = useState(false);
  const [handbookBrand, setHandbookBrand] = useState('Hino');
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [isAddVehicleOpen, setIsAddVehicleOpen] = useState(false);
  const [quickMaintVehicle, setQuickMaintVehicle] = useState<Vehicle | null>(null);
  const [deletingVehicle, setDeletingVehicle] = useState<Vehicle | null>(null);
  const [isClearAllModalOpen, setIsClearAllModalOpen] = useState(false);
  const [isRestoreModalOpen, setIsRestoreModalOpen] = useState(false);
  const [isProactiveAlertOpen, setIsProactiveAlertOpen] = useState(false);
  const [isPreTripInspectionOpen, setIsPreTripInspectionOpen] = useState(false);
  const [inspectionTargetPlate, setInspectionTargetPlate] = useState<string | undefined>(undefined);

  // Compact Table Quick Edit & Bulk Selection
  const [inlineEditingPlate, setInlineEditingPlate] = useState<string | null>(null);
  const [inlineOdoValue, setInlineOdoValue] = useState<number>(0);
  const [selectedVehiclePlates, setSelectedVehiclePlates] = useState<string[]>([]);
  const [activeActionMenuVehicleId, setActiveActionMenuVehicleId] = useState<string | null>(null);

  // New vehicle form state
  const [vehicleForm, setVehicleForm] = useState<Partial<Vehicle>>({
    plate: '',
    driverName: '',
    brand: 'Hino',
    model: '',
    tonnageTon: 8,
    vehicleCategory: 'truck',
    initialOdometerKm: 0,
    lastOilChangeKm: 0,
    oilChangeIntervalKm: settings.oilChangeIntervalKm || 7000,
    registrationExpiryDate: getLocalDateString(new Date(Date.now() + 60 * 86400000)),
    insuranceExpiryDate: '',
    roadFeeExpiryDate: '',
    tireChangeKm: undefined,
    tireChangeDate: '',
    preferredGarage: '',
    fuelRateLitersPer100Km: settings.defaultFuelRateL100Km || 14.5,
    status: 'active',
    notes: ''
  });

  // Quick maintenance form state
  const [maintForm, setMaintForm] = useState({
    type: 'oil_change' as MaintenanceRecord['type'],
    serviceLevel: 'level_1',
    odometerKm: 0,
    costVnd: 1350000,
    description: 'Thay nhớt máy định kỳ + lọc nhớt',
    performedBy: 'Gara Thành Đạt (Sóng Thần)',
    partsDetails: '',
    invoiceNumber: ''
  });

  // Vehicle counts per category
  const truckCount = useMemo(() => vehicles.filter(v => (v.vehicleCategory || 'truck') === 'truck').length, [vehicles]);
  const containerCount = useMemo(() => vehicles.filter(v => v.vehicleCategory === 'container').length, [vehicles]);
  const passengerCount = useMemo(() => vehicles.filter(v => v.vehicleCategory === 'passenger').length, [vehicles]);

  // Truck counts per tonnage group
  // Nhóm thấp (< 3T), Nhóm vừa (3T - < 8T), Nhóm nặng (>= 8T)
  const lightTruckCount = useMemo(() => vehicles.filter(v => (v.vehicleCategory || 'truck') === 'truck' && getTruckTonnageGroup(v.tonnageTon).truckGroupKey === 'light').length, [vehicles]);
  const mediumTruckCount = useMemo(() => vehicles.filter(v => (v.vehicleCategory || 'truck') === 'truck' && getTruckTonnageGroup(v.tonnageTon).truckGroupKey === 'medium').length, [vehicles]);
  const heavyTruckCount = useMemo(() => vehicles.filter(v => (v.vehicleCategory || 'truck') === 'truck' && getTruckTonnageGroup(v.tonnageTon).truckGroupKey === 'heavy').length, [vehicles]);

  // Master calculation of fleet maintenance forecast based on trip cumulative KM & brand standards
  const fleetForecast = useMemo(() => {
    return calculateFleetMaintenanceForecast(vehicles, trips, customers, maintenanceRecords);
  }, [vehicles, trips, customers, maintenanceRecords]);

  // Filtered forecasts (Sắp xếp theo hạn đăng kiểm / xét xe: càng gần càng lên đầu)
  const filteredForecasts = useMemo(() => {
    const list = fleetForecast.forecasts.filter(f => {
      const cat = f.vehicle.vehicleCategory || 'truck';

      // Vehicle category filter (Tất cả, Xe Tải, Xe Cont, Xe Du Lịch)
      if (selectedVehicleCategory !== 'all') {
        if (cat !== selectedVehicleCategory) return false;
      }

      // Truck tonnage group filter (áp dụng khi lọc Xe Tải hoặc xem nhóm tải trọng)
      if (truckTonnageFilter !== 'all') {
        if (cat !== 'truck') return false;
        const grp = getTruckTonnageGroup(f.vehicle.tonnageTon);
        if (grp.truckGroupKey !== truckTonnageFilter) return false;
      }

      // Search
      if (forecastSearch.trim()) {
        const q = forecastSearch.toLowerCase().trim();
        const matchPlate = f.vehicle.plate.toLowerCase().includes(q);
        const matchDriver = (f.vehicle.driverName || '').toLowerCase().includes(q);
        const matchBrand = (f.vehicle.model || f.brandStandard.brandName).toLowerCase().includes(q);
        if (!matchPlate && !matchDriver && !matchBrand) return false;
      }
      // Urgency filter
      if (urgencyFilter !== 'all' && f.urgency !== urgencyFilter) {
        return false;
      }
      // Brand filter
      if (brandFilter !== 'all' && f.brandStandard.brandKey !== brandFilter) {
        return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      const timeA = a.vehicle.registrationExpiryDate ? new Date(a.vehicle.registrationExpiryDate).getTime() : Infinity;
      const timeB = b.vehicle.registrationExpiryDate ? new Date(b.vehicle.registrationExpiryDate).getTime() : Infinity;
      return timeA - timeB;
    });
  }, [fleetForecast.forecasts, selectedVehicleCategory, truckTonnageFilter, forecastSearch, urgencyFilter, brandFilter]);

  // Vehicle tab helper calculations
  const enhancedVehicles = useMemo(() => {
    const forecastMap = new Map<string, VehicleMaintenanceForecast>();
    fleetForecast.forecasts.forEach(f => forecastMap.set(f.vehicle.id, f));

    return vehicles.map(v => {
      const f = forecastMap.get(v.id);
      const currentOdo = f ? f.currentOdometerKm : (v.initialOdometerKm || 0);
      const kmSinceOil = currentOdo - v.lastOilChangeKm;
      const kmRemainingOil = (v.oilChangeIntervalKm || 5000) - kmSinceOil;
      const oilPercent = Math.min(100, Math.max(0, Math.round((kmSinceOil / (v.oilChangeIntervalKm || 5000)) * 100)));

      const today = new Date();
      const regDate = new Date(v.registrationExpiryDate);
      const diffDays = Math.ceil((regDate.getTime() - today.getTime()) / (1000 * 3600 * 24));

      return {
        ...v,
        currentOdometerKm: currentOdo,
        kmSinceOil,
        kmRemainingOil,
        oilPercent,
        registrationDaysRemaining: diffDays,
        forecast: f
      };
    });
  }, [vehicles, fleetForecast.forecasts]);

  // Overall KPIs
  const totalVehicles = enhancedVehicles.length;
  const oilWarningCount = enhancedVehicles.filter(v => v.kmRemainingOil <= 500).length;
  const regWarningCount = enhancedVehicles.filter(v => v.registrationDaysRemaining <= (settings.registrationWarningDays || 30)).length;
  const totalFleetKm = enhancedVehicles.reduce((s, v) => s + v.currentOdometerKm, 0);

  // Filtered vehicles for vehicle tab (Sắp xếp theo ngày hết hạn: càng gần sẽ càng lên đầu)
  const filteredVehicles = useMemo(() => {
    let list = enhancedVehicles;
    if (selectedVehicleCategory !== 'all') {
      list = list.filter(v => (v.vehicleCategory || 'truck') === selectedVehicleCategory);
    }
    if (truckTonnageFilter !== 'all') {
      list = list.filter(v => {
        const cat = v.vehicleCategory || 'truck';
        if (cat !== 'truck') return false;
        return getTruckTonnageGroup(v.tonnageTon).truckGroupKey === truckTonnageFilter;
      });
    }
    if (forecastSearch.trim()) {
      const q = forecastSearch.toLowerCase().trim();
      list = list.filter(v => 
        v.plate.toLowerCase().includes(q) || 
        (v.driverName && v.driverName.toLowerCase().includes(q)) ||
        (v.notes && v.notes.toLowerCase().includes(q)) ||
        (v.brand && v.brand.toLowerCase().includes(q))
      );
    }
    return [...list].sort((a, b) => {
      const timeA = a.registrationExpiryDate ? new Date(a.registrationExpiryDate).getTime() : Infinity;
      const timeB = b.registrationExpiryDate ? new Date(b.registrationExpiryDate).getTime() : Infinity;
      return timeA - timeB;
    });
  }, [enhancedVehicles, selectedVehicleCategory, truckTonnageFilter, forecastSearch]);

  // Filtered and Sorted History Records (Nhật ký bảo trì)
  const filteredHistoryRecords = useMemo(() => {
    const list = maintenanceRecords.filter(rec => {
      // 1. Date range filter
      if (historyFromDate && rec.date < historyFromDate) return false;
      if (historyToDate && rec.date > historyToDate) return false;

      // 2. Plate filter
      if (historyPlateFilter !== 'all' && rec.vehiclePlate !== historyPlateFilter) return false;

      // 3. Category / Type filter
      if (historyTypeFilter !== 'all' && rec.type !== historyTypeFilter) return false;

      // 4. Vehicle Category filter (Tải, Cont, Du Lịch)
      if (historyCategoryFilter !== 'all') {
        const targetVeh = vehicles.find(v => v.plate === rec.vehiclePlate);
        const cat = rec.vehicleCategory || targetVeh?.vehicleCategory || 'truck';
        if (cat !== historyCategoryFilter) return false;
      }

      // 5. Search text (Nội dung sửa chữa, Gara thực hiện, phụ tùng)
      if (historySearchText.trim()) {
        const q = historySearchText.toLowerCase().trim();
        const matchDesc = (rec.description || '').toLowerCase().includes(q);
        const matchPerformed = (rec.performedBy || '').toLowerCase().includes(q);
        const matchGarage = (rec.garageName || '').toLowerCase().includes(q);
        const matchParts = (rec.partsDetails || '').toLowerCase().includes(q);
        const matchPlate = (rec.vehiclePlate || '').toLowerCase().includes(q);
        if (!matchDesc && !matchPerformed && !matchGarage && !matchParts && !matchPlate) return false;
      }

      return true;
    });

    // 6. Sort
    return [...list].sort((a, b) => {
      if (historySortBy === 'date_desc') {
        return new Date(b.date).getTime() - new Date(a.date).getTime();
      }
      if (historySortBy === 'date_asc') {
        return new Date(a.date).getTime() - new Date(b.date).getTime();
      }
      if (historySortBy === 'cost_desc') {
        return (b.costVnd || 0) - (a.costVnd || 0);
      }
      if (historySortBy === 'cost_asc') {
        return (a.costVnd || 0) - (b.costVnd || 0);
      }
      if (historySortBy === 'plate') {
        return (a.vehiclePlate || '').localeCompare(b.vehiclePlate || '');
      }
      if (historySortBy === 'garage') {
        const gA = a.performedBy || a.garageName || '';
        const gB = b.performedBy || b.garageName || '';
        return gA.localeCompare(gB);
      }
      if (historySortBy === 'description') {
        return (a.description || '').localeCompare(b.description || '');
      }
      return 0;
    });
  }, [
    maintenanceRecords,
    vehicles,
    historyFromDate,
    historyToDate,
    historyPlateFilter,
    historyTypeFilter,
    historyCategoryFilter,
    historySearchText,
    historySortBy
  ]);

  const historyTotalCost = useMemo(() => {
    return filteredHistoryRecords.reduce((sum, r) => sum + (r.costVnd || 0), 0);
  }, [filteredHistoryRecords]);

  // Export filtered history to CSV
  const handleExportHistoryCSV = () => {
    try {
      const headers = ['STT', 'Ngày', 'Biển số xe', 'Loại xe', 'Hạng mục', 'Số KM lúc làm', 'Chi phí (VNĐ)', 'Nội dung sửa chữa', 'Gara thực hiện'];
      const rows = filteredHistoryRecords.map((r, idx) => {
        const targetVeh = vehicles.find(v => v.plate === r.vehiclePlate);
        const cat = r.vehicleCategory || targetVeh?.vehicleCategory || 'truck';
        const catName = cat === 'container' ? 'Xe Cont / Đầu Kéo' : (cat === 'passenger' ? 'Xe Du Lịch' : 'Xe Tải');
        return [
          idx + 1,
          formatDateVi(r.date),
          r.vehiclePlate,
          catName,
          r.type,
          r.odometerKm,
          r.costVnd,
          r.description,
          r.performedBy || r.garageName || ''
        ];
      });
      const csvContent = '\uFEFF' + [headers, ...rows].map(row => row.map(v => `"${String(v || '').replace(/"/g, '""')}"`).join(',')).join('\r\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Nhat_Ky_Bao_Tri_${getLocalDateString()}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Đã xuất nhật ký bảo trì ra file CSV');
    } catch (e: any) {
      toast.error('Lỗi xuất file CSV: ' + (e?.message || e));
    }
  };

  const availablePlates = useMemo(() => {
    const set = new Set<string>();
    vehicles.forEach(v => set.add(v.plate));
    maintenanceRecords.forEach(r => set.add(r.vehiclePlate));
    return Array.from(set).sort();
  }, [vehicles, maintenanceRecords]);

  const handleDeleteMaintenanceRecord = (rec: MaintenanceRecord) => {
    setMaintenanceRecords(prev => prev.filter(r => r.id !== rec.id));
    toast.success(`Đã xóa nhật ký bảo trì của xe ${rec.vehiclePlate}`);
    setDeletingRecordConfirm(null);
  };

  const handleResetHistoryFilters = () => {
    setHistoryFromDate('');
    setHistoryToDate('');
    setHistoryPlateFilter('all');
    setHistoryTypeFilter('all');
    setHistoryCategoryFilter('all');
    setHistorySearchText('');
    setHistorySortBy('date_desc');
  };

  // Export handlers
  const handleExportExcel = () => {
    try {
      exportMaintenanceForecastToExcel(filteredForecasts, fleetForecast);
      toast.success('Đã xuất kế hoạch dự báo bảo trì ra file Excel (.xlsx)');
    } catch (e: any) {
      toast.error('Lỗi xuất file Excel: ' + (e?.message || e));
    }
  };

  const handleExportCSV = () => {
    try {
      exportMaintenanceForecastToCSV(filteredForecasts, fleetForecast);
      toast.success('Đã xuất dữ liệu dự báo ra file CSV (UTF-8)');
    } catch (e: any) {
      toast.error('Lỗi xuất file CSV: ' + (e?.message || e));
    }
  };

  // Calculation of urgent vehicles for Proactive Notification Bell (COO & Dispatch)
  const proactiveUrgentCount = useMemo(() => {
    const todayTime = new Date().setHours(0, 0, 0, 0);
    const regUrgent = vehicles.filter(v => {
      if (!v.registrationExpiryDate) return false;
      const diffDays = Math.ceil((new Date(v.registrationExpiryDate).getTime() - todayTime) / 86400000);
      return diffDays <= 15;
    }).length;
    const maintUrgent = fleetForecast.overdueCount;
    return regUrgent + maintUrgent;
  }, [vehicles, fleetForecast.overdueCount]);

  // Handle save inline Odometer
  const handleSaveInlineOdo = (veh: Vehicle, _currentForecast: VehicleMaintenanceForecast) => {
    if (isNaN(inlineOdoValue) || inlineOdoValue < 0) {
      toast.error('Số Odometer không hợp lệ');
      return;
    }
    const exactOdo = Math.round(inlineOdoValue);
    const nowIso = new Date().toISOString();

    setVehicles(prev => prev.map(v => {
      if (v.id === veh.id) {
        return {
          ...v,
          initialOdometerKm: exactOdo,
          odometerUpdatedAt: nowIso
        };
      }
      return v;
    }));

    toast.success(`Đã cập nhật Odometer xe ${veh.plate}: ${exactOdo.toLocaleString()} km`);
    setInlineEditingPlate(null);
  };

  // Toggle selection for all filtered vehicles
  const handleToggleSelectAll = () => {
    if (selectedVehiclePlates.length === filteredForecasts.length && filteredForecasts.length > 0) {
      setSelectedVehiclePlates([]);
    } else {
      setSelectedVehiclePlates(filteredForecasts.map(f => f.vehicle.plate));
    }
  };

  const handleToggleSelectPlate = (plate: string) => {
    setSelectedVehiclePlates(prev => 
      prev.includes(plate) ? prev.filter(p => p !== plate) : [...prev, plate]
    );
  };

  const handleExportSelectedForRegistry = () => {
    const selectedForecasts = fleetForecast.forecasts.filter(f => selectedVehiclePlates.includes(f.vehicle.plate));
    if (selectedForecasts.length === 0) {
      toast.error('Vui lòng chọn ít nhất 1 xe');
      return;
    }
    exportMaintenanceForecastToExcel(selectedForecasts, fleetForecast);
    toast.success(`Đã xuất danh sách ${selectedForecasts.length} xe gửi Trạm Đăng Kiểm`);
  };

  const handleOpenInspectionForSelected = () => {
    if (selectedVehiclePlates.length === 0) {
      setInspectionTargetPlate(vehicles[0]?.plate);
    } else {
      setInspectionTargetPlate(selectedVehiclePlates[0]);
    }
    setIsPreTripInspectionOpen(true);
  };

  // Open quick maintenance from a forecast
  const handleOpenMaintenanceForForecast = (f: VehicleMaintenanceForecast) => {
    setQuickMaintVehicle(f.vehicle);
    setMaintForm({
      type: f.targetPackage.level === 'level_1' ? 'oil_change' : (f.targetPackage.level as any),
      serviceLevel: f.targetPackage.level,
      odometerKm: f.currentOdometerKm,
      costVnd: f.targetPackage.totalEstimatedCostVnd,
      description: `${f.targetPackage.levelName}: ${f.targetPackage.summaryTitle}`,
      performedBy: f.vehicle.preferredGarage || 'Gara Thành Đạt (Sóng Thần)',
      partsDetails: '',
      invoiceNumber: ''
    });
  };

  // Open add vehicle modal
  const handleOpenAddVehicle = () => {
    setEditingVehicle(null);
    setVehicleForm({
      plate: '',
      driverName: '',
      brand: 'Hino',
      model: '',
      tonnageTon: 8,
      vehicleCategory: selectedVehicleCategory !== 'all' ? selectedVehicleCategory : 'truck',
      initialOdometerKm: 0,
      lastOilChangeKm: 0,
      oilChangeIntervalKm: settings.oilChangeIntervalKm || 7000,
      registrationExpiryDate: getLocalDateString(new Date(Date.now() + 60 * 86400000)),
      insuranceExpiryDate: '',
      roadFeeExpiryDate: '',
      tireChangeKm: undefined,
      tireChangeDate: '',
      preferredGarage: '',
      fuelRateLitersPer100Km: settings.defaultFuelRateL100Km || 14.5,
      status: 'active',
      notes: ''
    });
    setIsAddVehicleOpen(true);
  };

  // Open edit vehicle modal
  const handleOpenEditVehicle = (veh: Vehicle) => {
    const matchedForecast = fleetForecast.forecasts.find(f => f.vehicle.id === veh.id);
    const displayOdo = matchedForecast ? matchedForecast.currentOdometerKm : (veh.initialOdometerKm || 0);
    setEditingVehicle(veh);
    setVehicleForm({ 
      ...veh,
      initialOdometerKm: displayOdo,
      vehicleCategory: veh.vehicleCategory || 'truck'
    });
    setIsAddVehicleOpen(true);
  };

  // Save or edit vehicle
  const handleSaveVehicle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!vehicleForm.plate) {
      toast.error('Vui lòng nhập biển số xe');
      return;
    }

    const cleanPlate = vehicleForm.plate.toUpperCase().trim();
    const category = vehicleForm.vehicleCategory || 'truck';
    const enteredOdo = Math.max(0, Math.round(Number(vehicleForm.initialOdometerKm) || 0));
    const nowIso = new Date().toISOString();

    if (editingVehicle) {
      const matchedForecast = fleetForecast.forecasts.find(f => f.vehicle.id === editingVehicle.id);
      const prevDisplayOdo = matchedForecast ? matchedForecast.currentOdometerKm : (editingVehicle.initialOdometerKm || 0);
      const odoChanged = enteredOdo !== prevDisplayOdo || !editingVehicle.odometerUpdatedAt;

      setVehicles(prev => prev.map(v => v.id === editingVehicle.id ? { 
        ...v, 
        ...vehicleForm,
        plate: cleanPlate,
        vehicleCategory: category,
        tonnageTon: Number(vehicleForm.tonnageTon) || 8,
        initialOdometerKm: odoChanged ? enteredOdo : v.initialOdometerKm,
        odometerUpdatedAt: odoChanged ? nowIso : v.odometerUpdatedAt,
        lastOilChangeKm: Number(vehicleForm.lastOilChangeKm) || 0,
        oilChangeIntervalKm: Number(vehicleForm.oilChangeIntervalKm) || 7000,
        tireChangeKm: vehicleForm.tireChangeKm ? Number(vehicleForm.tireChangeKm) : undefined,
        fuelRateLitersPer100Km: Number(vehicleForm.fuelRateLitersPer100Km) || 14.5
      } as Vehicle : v));
      toast.success(`Đã cập nhật thông tin xe ${cleanPlate}`);
    } else {
      const newV: Vehicle = {
        id: `veh-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        plate: cleanPlate,
        driverName: vehicleForm.driverName || 'Chưa gán',
        brand: vehicleForm.brand || 'Hino',
        model: vehicleForm.model || `${vehicleForm.brand || 'Hino'} ${vehicleForm.tonnageTon || 8}T`,
        vehicleCategory: category,
        tonnageTon: Number(vehicleForm.tonnageTon) || 8,
        initialOdometerKm: enteredOdo,
        odometerUpdatedAt: nowIso,
        lastOilChangeKm: Number(vehicleForm.lastOilChangeKm) || 0,
        oilChangeIntervalKm: Number(vehicleForm.oilChangeIntervalKm) || 7000,
        registrationExpiryDate: vehicleForm.registrationExpiryDate || getLocalDateString(),
        insuranceExpiryDate: vehicleForm.insuranceExpiryDate || '',
        roadFeeExpiryDate: vehicleForm.roadFeeExpiryDate || '',
        tireChangeKm: vehicleForm.tireChangeKm ? Number(vehicleForm.tireChangeKm) : undefined,
        tireChangeDate: vehicleForm.tireChangeDate || '',
        preferredGarage: vehicleForm.preferredGarage || '',
        fuelRateLitersPer100Km: Number(vehicleForm.fuelRateLitersPer100Km) || 14.5,
        status: (vehicleForm.status as any) || 'active',
        notes: vehicleForm.notes || ''
      };
      setVehicles(prev => [...prev, newV]);
      toast.success(`Đã thêm xe mới: ${newV.plate}`);
    }

    setIsAddVehicleOpen(false);
    setEditingVehicle(null);
  };

  // Confirm delete single vehicle
  const handleConfirmDeleteVehicle = () => {
    if (!deletingVehicle) return;
    const plate = deletingVehicle.plate;
    setVehicles(prev => prev.filter(v => v.id !== deletingVehicle.id));
    toast.success(`Đã xóa xe ${plate} khỏi hệ thống. Xe này sẽ không tự động xuất hiện lại!`);
    setDeletingVehicle(null);
  };

  // Clear all sample vehicles
  const handleClearAllSampleVehicles = () => {
    setVehicles([]);
    setIsClearAllModalOpen(false);
    toast.success('Đã xóa trắng toàn bộ danh sách xe mẫu! Hệ thống sẽ chỉ lưu các xe do bạn tự thêm.');
  };

  // Restore sample vehicles
  const handleRestoreSampleVehicles = () => {
    setVehicles(defaultVehicles);
    setIsRestoreModalOpen(false);
    toast.success('Đã khôi phục dữ liệu xe mẫu mặc định');
  };

  // Record maintenance
  const handleRecordMaintenance = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickMaintVehicle) return;

    const record: MaintenanceRecord = {
      id: `maint-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      vehiclePlate: quickMaintVehicle.plate,
      date: getLocalDateString(),
      type: maintForm.type,
      serviceLevel: maintForm.serviceLevel,
      odometerKm: maintForm.odometerKm,
      costVnd: Number(maintForm.costVnd) || 0,
      description: maintForm.description,
      performedBy: maintForm.performedBy,
      garageName: maintForm.performedBy,
      partsDetails: maintForm.partsDetails || '',
      invoiceNumber: maintForm.invoiceNumber || ''
    };

    setMaintenanceRecords(prev => [record, ...prev]);

    // Update vehicle's lastOilChangeKm (and tire if applicable)
    setVehicles(prev => prev.map(v => {
      if (v.id === quickMaintVehicle.id) {
        const updated: Vehicle = {
          ...v,
          lastOilChangeKm: maintForm.odometerKm
        };
        if (maintForm.type === 'tire') {
          updated.tireChangeKm = maintForm.odometerKm;
          updated.tireChangeDate = getLocalDateString();
        }
        return updated;
      }
      return v;
    }));

    toast.success(`Đã ghi nhận bảo dưỡng định kỳ cho xe ${quickMaintVehicle.plate}`);
    setQuickMaintVehicle(null);
  };

  return (
    <div className="space-y-6">
      {/* Top Header Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 rounded-xl shadow-xs border border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 bg-primary-100 dark:bg-primary-950 text-primary-600 rounded-lg">
              <Wrench size={22} />
            </div>
            <div>
              <h2 className="text-xl font-black text-slate-800 dark:text-slate-100 flex items-center gap-2">
                Dự Báo Bảo Trì Đội Xe & Định Mức Khuyến Nghị Của Hãng
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Dự báo lịch bảo dưỡng tự động dựa trên tổng KM tích lũy thực tế so với tiêu chuẩn hãng Hino, Isuzu, Hyundai, Thaco
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Tabs switch */}
          <div className="flex rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 bg-slate-50 dark:bg-slate-800 text-xs font-bold overflow-x-auto">
            <button
              onClick={() => setActiveTab('forecast')}
              className={`px-3 py-1.5 rounded-md transition-all flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === 'forecast' 
                  ? 'bg-white dark:bg-slate-900 text-primary-600 shadow-2xs' 
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <TrendingUp size={14} className="text-primary-600" />
              <span>Dự Báo Hãng ({fleetForecast.overdueCount + fleetForecast.criticalCount > 0 ? `${fleetForecast.overdueCount + fleetForecast.criticalCount} xe cần làm` : 'Chuẩn'})</span>
            </button>

            <button
              onClick={() => setActiveTab('vehicles')}
              className={`px-3 py-1.5 rounded-md transition-all flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === 'vehicles' 
                  ? 'bg-white dark:bg-slate-900 text-primary-600 shadow-2xs' 
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <Truck size={14} />
              <span>Đội xe ({enhancedVehicles.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('standards')}
              className={`px-3 py-1.5 rounded-md transition-all flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === 'standards' 
                  ? 'bg-white dark:bg-slate-900 text-primary-600 shadow-2xs' 
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <BookOpen size={14} />
              <span>Sổ tay hãng</span>
            </button>

            <button
              onClick={() => setActiveTab('history')}
              className={`px-3 py-1.5 rounded-md transition-all flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === 'history' 
                  ? 'bg-white dark:bg-slate-900 text-primary-600 shadow-2xs' 
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <Clock size={14} />
              <span>Nhật ký ({maintenanceRecords.length})</span>
            </button>
          </div>

          {/* Quick Actions */}
          <div className="flex items-center gap-2 flex-wrap">
            {onNavigateToTab && (
              <button
                type="button"
                onClick={() => onNavigateToTab('fleet-drivers')}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-colors shadow-2xs cursor-pointer"
                title="Chuyển sang Quản lý danh sách Tài xế & Hồ sơ Xe"
              >
                <Users size={14} className="text-sky-600 dark:text-sky-400" />
                <span>Tài Xế & Hồ Sơ Xe</span>
              </button>
            )}
            {/* Proactive Notification Bell (COO & Dispatch Center) */}
            <button
              onClick={() => setIsProactiveAlertOpen(true)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all shadow-2xs cursor-pointer ${
                proactiveUrgentCount > 0 
                  ? 'bg-rose-600 hover:bg-rose-700 text-white' 
                  : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300'
              }`}
              title="Trung tâm cảnh báo sớm: Xe cận hạn đăng kiểm & quá hạn bảo dưỡng"
            >
              <Bell size={14} className={proactiveUrgentCount > 0 ? 'text-white' : 'text-slate-500'} />
              <span className="hidden sm:inline">Cảnh Báo</span>
              {proactiveUrgentCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] font-black bg-white text-rose-700 tabular-nums">
                  {proactiveUrgentCount}
                </span>
              )}
            </button>

            {/* Pre-trip Inspection Checklist Button */}
            <button
              onClick={() => {
                setInspectionTargetPlate(vehicles[0]?.plate);
                setIsPreTripInspectionOpen(true);
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-bold transition-colors shadow-2xs cursor-pointer"
              title="Phiếu bàn giao & kiểm tra kỹ thuật trước khi xe xuất bãi (chuẩn ISO / HACCP)"
            >
              <ClipboardCheck size={14} className="text-emerald-600" />
              <span className="hidden md:inline">Phiếu Bàn Giao</span>
            </button>
            {vehicles.length > 0 && (
              <button
                onClick={() => setIsClearAllModalOpen(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/60 dark:hover:bg-rose-900/80 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 text-xs font-bold rounded-lg transition-colors shadow-2xs"
                title="Xóa toàn bộ data xe mẫu để bắt đầu nhập dữ liệu thực tế của bạn"
              >
                <Trash2 size={14} className="text-rose-600 dark:text-rose-400" />
                <span className="hidden sm:inline">Xóa Data Mẫu</span>
                <span className="sm:hidden">Xóa Mẫu</span>
              </button>
            )}

            {vehicles.length === 0 && (
              <button
                onClick={() => setIsRestoreModalOpen(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/60 dark:hover:bg-amber-900/80 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-800 text-xs font-bold rounded-lg transition-colors shadow-2xs"
                title="Khôi phục dữ liệu xe mẫu mặc định của hệ thống"
              >
                <RotateCcw size={14} className="text-amber-600 dark:text-amber-400" />
                <span>Khôi Phục Mẫu</span>
              </button>
            )}

            <button
              onClick={handleOpenAddVehicle}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-primary-600 hover:bg-primary-700 text-white text-xs font-bold rounded-lg transition-colors shadow-2xs"
            >
              <Plus size={15} /> Thêm Xe
            </button>
          </div>
        </div>
      </div>

      {/* Category Bar & Tonnage Filter (Streamlined 1-Row Bar) */}
      <div className="bg-white dark:bg-slate-900 p-2 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xs flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          {/* Main Category Buttons */}
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
            <button
              onClick={() => { setSelectedVehicleCategory('all'); setTruckTonnageFilter('all'); }}
              className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                selectedVehicleCategory === 'all'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs font-black'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
              }`}
            >
              <span>Tất Cả</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                selectedVehicleCategory === 'all' ? 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200' : 'bg-slate-200/80 dark:bg-slate-700'
              }`}>
                {vehicles.length}
              </span>
            </button>

            <button
              onClick={() => setSelectedVehicleCategory('truck')}
              className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                selectedVehicleCategory === 'truck'
                  ? 'bg-blue-600 text-white shadow-xs font-black ring-2 ring-blue-400/30'
                  : 'text-slate-600 dark:text-slate-300 hover:text-blue-600'
              }`}
            >
              <Truck size={14} />
              <span>🚚 Xe Tải</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                selectedVehicleCategory === 'truck' ? 'bg-white/20' : 'bg-slate-200/80 dark:bg-slate-700'
              }`}>
                {truckCount}
              </span>
            </button>

            <button
              onClick={() => { setSelectedVehicleCategory('container'); setTruckTonnageFilter('all'); }}
              className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                selectedVehicleCategory === 'container'
                  ? 'bg-purple-600 text-white shadow-xs font-black ring-2 ring-purple-400/30'
                  : 'text-slate-600 dark:text-slate-300 hover:text-purple-600'
              }`}
            >
              <Truck size={14} className="scale-x-[-1]" />
              <span>🚛 Xe Cont</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                selectedVehicleCategory === 'container' ? 'bg-white/20' : 'bg-slate-200/80 dark:bg-slate-700'
              }`}>
                {containerCount}
              </span>
            </button>

            <button
              onClick={() => { setSelectedVehicleCategory('passenger'); setTruckTonnageFilter('all'); }}
              className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                selectedVehicleCategory === 'passenger'
                  ? 'bg-emerald-600 text-white shadow-xs font-black ring-2 ring-emerald-400/30'
                  : 'text-slate-600 dark:text-slate-300 hover:text-emerald-600'
              }`}
            >
              <Car size={14} />
              <span>🚗 Du Lịch</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                selectedVehicleCategory === 'passenger' ? 'bg-white/20' : 'bg-slate-200/80 dark:bg-slate-700'
              }`}>
                {passengerCount}
              </span>
            </button>
          </div>

          {/* Sub-filter by Tonnage Group: ONLY visible when "Xe Tải" is selected */}
          {selectedVehicleCategory === 'truck' && (
            <div className="flex items-center gap-1.5 pl-2 border-l-2 border-slate-200 dark:border-slate-700">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider hidden sm:inline mr-1">
                Tải trọng:
              </span>
              <button
                onClick={() => setTruckTonnageFilter('all')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  truckTonnageFilter === 'all'
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-2xs font-black'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                }`}
              >
                <span>Tất cả</span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full font-mono bg-black/10 dark:bg-white/20">
                  {truckCount}
                </span>
              </button>
              <button
                onClick={() => setTruckTonnageFilter('light')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  truckTonnageFilter === 'light'
                    ? 'bg-teal-600 text-white shadow-xs ring-2 ring-teal-400/40 font-black'
                    : 'bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 hover:bg-teal-100'
                }`}
                title="Xe tải dưới 3 tấn (2.35T, 2.55T) - Màu Xanh Lơ"
              >
                <span>🪶 &lt; 3T</span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full font-mono bg-teal-200/60 dark:bg-teal-800 text-teal-900 dark:text-teal-100">
                  {lightTruckCount}
                </span>
              </button>
              <button
                onClick={() => setTruckTonnageFilter('medium')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  truckTonnageFilter === 'medium'
                    ? 'bg-blue-600 text-white shadow-xs ring-2 ring-blue-400/40 font-black'
                    : 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 hover:bg-blue-100'
                }`}
                title="Xe tải từ 3T đến dưới 8T (4.65T, 5.2T, 6.8T, 7.7T) - Màu Xanh Dương"
              >
                <span>📦 3 - 8T</span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full font-mono bg-blue-200/60 dark:bg-blue-800 text-blue-900 dark:text-blue-100">
                  {mediumTruckCount}
                </span>
              </button>
              <button
                onClick={() => setTruckTonnageFilter('heavy')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  truckTonnageFilter === 'heavy'
                    ? 'bg-indigo-600 text-white shadow-xs ring-2 ring-indigo-400/40 font-black'
                    : 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100'
                }`}
                title="Xe tải từ 8T trở lên (8T, 14T 3 chân) - Màu Xanh Tím"
              >
                <span>🛡️ ≥ 8T</span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full font-mono bg-indigo-200/60 dark:bg-indigo-800 text-indigo-900 dark:text-indigo-100">
                  {heavyTruckCount}
                </span>
              </button>
            </div>
          )}
        </div>

        {/* Quick Summary Counter */}
        <div className="text-[11px] text-slate-500 font-medium px-2 flex items-center gap-2">
          {selectedVehicleCategory === 'truck' ? (
            <span className="hidden md:inline text-slate-400">
              Quy ước: <span className="text-teal-600 font-bold">&lt;3T</span> • <span className="text-blue-600 font-bold">3-8T</span> • <span className="text-indigo-600 font-bold">&ge;8T</span>
            </span>
          ) : (
            <span className="text-slate-400">Tổng số: <b className="text-slate-700 dark:text-slate-200">{filteredForecasts.length} xe</b></span>
          )}
        </div>
      </div>

      {/* KPI Cards Strip - Collapsible */}
      {!isKpiCollapsed ? (
        <div className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <span className="text-[11px] font-black text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
              <TrendingUp size={13} className="text-primary-600" />
              <span>Chỉ Số Trọng Yếu Đội Xe</span>
            </span>
            <button
              onClick={() => setIsKpiCollapsed(true)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              title="Thu gọn dải chỉ số để tăng diện tích hiển thị danh sách xe"
            >
              <ChevronUp size={13} />
              <span>Thu gọn chỉ số</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
            {/* Overdue */}
            <div 
              onClick={() => { setActiveTab('forecast'); setUrgencyFilter('overdue'); }}
              className={`p-3.5 rounded-xl border transition-all cursor-pointer shadow-xs ${
                fleetForecast.overdueCount > 0 
                  ? 'bg-rose-50/70 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900/60 ring-2 ring-rose-500/20' 
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
              }`}
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-rose-700 dark:text-rose-400">QUÁ HẠN HÃNG</span>
                <div className="p-1.5 bg-rose-100 dark:bg-rose-900/50 rounded-lg text-rose-600">
                  <AlertTriangle size={15} />
                </div>
              </div>
              <div className="text-2xl font-black text-rose-600 mt-2">
                {fleetForecast.overdueCount} <span className="text-xs font-semibold text-rose-500">xe</span>
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Odometer đã vượt mốc định mức
              </div>
            </div>

            {/* Critical / Urgent (<= 5 days) */}
            <div 
              onClick={() => { setActiveTab('forecast'); setUrgencyFilter('critical'); }}
              className={`p-3.5 rounded-xl border transition-all cursor-pointer shadow-xs ${
                fleetForecast.criticalCount > 0 
                  ? 'bg-amber-50/70 dark:bg-amber-950/40 border-amber-200 dark:border-amber-900/60' 
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
              }`}
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-amber-700 dark:text-amber-400">CẬN HẠN KHẨN CẤP</span>
                <div className="p-1.5 bg-amber-100 dark:bg-amber-900/50 rounded-lg text-amber-600">
                  <Clock size={15} />
                </div>
              </div>
              <div className="text-2xl font-black text-amber-600 mt-2">
                {fleetForecast.criticalCount} <span className="text-xs font-semibold text-amber-500">xe</span>
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Dự kiến đến hạn trong ≤ 5 ngày
              </div>
            </div>

            {/* Warning (<= 14 days) */}
            <div 
              onClick={() => { setActiveTab('forecast'); setUrgencyFilter('warning'); }}
              className="p-3.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs cursor-pointer hover:border-slate-300"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-700 dark:text-slate-300">SẮP ĐẾN HẠN</span>
                <div className="p-1.5 bg-blue-50 dark:bg-blue-950/50 rounded-lg text-blue-600">
                  <Calendar size={15} />
                </div>
              </div>
              <div className="text-2xl font-black text-slate-800 dark:text-slate-100 mt-2">
                {fleetForecast.warningCount} <span className="text-xs font-semibold text-slate-500">xe</span>
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Dự kiến trong 6 - 14 ngày tới
              </div>
            </div>

            {/* Fleet Run Rate */}
            <div className="p-3.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-700 dark:text-slate-300">TỐC ĐỘ CHẠY TB</span>
                <div className="p-1.5 bg-purple-50 dark:bg-purple-950/50 rounded-lg text-purple-600">
                  <TrendingUp size={15} />
                </div>
              </div>
              <div className="text-2xl font-black text-purple-600 mt-2">
                ~{fleetForecast.fleetAvgDailyKm} <span className="text-xs font-semibold text-purple-500">km/ngày</span>
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Căn cứ tính toán ngày dự báo
              </div>
            </div>

            {/* Budget estimate */}
            <div className="p-3.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs col-span-2 sm:col-span-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-700 dark:text-slate-300">DỰ TOÁN NGÂN SÁCH</span>
                <div className="p-1.5 bg-emerald-50 dark:bg-emerald-950/50 rounded-lg text-emerald-600">
                  <DollarSign size={15} />
                </div>
              </div>
              <div className="text-xl font-black text-emerald-600 mt-2 truncate" title={`${fleetForecast.totalEstimatedMaintenanceBudgetVnd.toLocaleString()} đ`}>
                {(fleetForecast.totalEstimatedMaintenanceBudgetVnd / 1000000).toFixed(1)} <span className="text-xs font-semibold text-emerald-500">triệu đ</span>
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Phụ tùng & công hãng sắp tới
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Mini Collapsed KPI Strip */
        <div className="bg-white dark:bg-slate-900 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xs flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-black text-slate-500 text-[11px] uppercase tracking-wider mr-1">Chỉ số nhanh:</span>
            <button
              onClick={() => { setActiveTab('forecast'); setUrgencyFilter('overdue'); }}
              className={`px-2 py-0.5 rounded-md font-bold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                fleetForecast.overdueCount > 0 ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
              }`}
              title="Lọc xe quá hạn"
            >
              <AlertTriangle size={12} className={fleetForecast.overdueCount > 0 ? 'text-rose-600' : 'text-slate-400'} />
              <span>Quá hạn: <b>{fleetForecast.overdueCount} xe</b></span>
            </button>

            <button
              onClick={() => { setActiveTab('forecast'); setUrgencyFilter('critical'); }}
              className={`px-2 py-0.5 rounded-md font-bold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                fleetForecast.criticalCount > 0 ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
              }`}
              title="Lọc xe khẩn cấp"
            >
              <Clock size={12} className={fleetForecast.criticalCount > 0 ? 'text-amber-600' : 'text-slate-400'} />
              <span>Khẩn cấp ≤5 ngày: <b>{fleetForecast.criticalCount} xe</b></span>
            </button>

            <button
              onClick={() => { setActiveTab('forecast'); setUrgencyFilter('warning'); }}
              className="px-2 py-0.5 rounded-md font-bold bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300 inline-flex items-center gap-1 cursor-pointer hover:bg-blue-100"
              title="Lọc xe sắp đến hạn"
            >
              <Calendar size={12} className="text-blue-500" />
              <span>Sắp đến hạn: <b>{fleetForecast.warningCount} xe</b></span>
            </button>

            <span className="px-2 py-0.5 rounded-md font-bold bg-purple-50 text-purple-700 dark:bg-purple-950 dark:text-purple-300 inline-flex items-center gap-1">
              <TrendingUp size={12} className="text-purple-500" />
              <span>TB: ~{fleetForecast.fleetAvgDailyKm} km/ngày</span>
            </span>

            <span className="px-2 py-0.5 rounded-md font-bold bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 inline-flex items-center gap-1">
              <DollarSign size={12} className="text-emerald-500" />
              <span>Dự toán: ~{(fleetForecast.totalEstimatedMaintenanceBudgetVnd / 1000000).toFixed(1)} triệu đ</span>
            </span>
          </div>

          <button
            onClick={() => setIsKpiCollapsed(false)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold text-primary-600 hover:text-primary-700 bg-primary-50 hover:bg-primary-100 dark:bg-primary-950/60 dark:hover:bg-primary-900/60 transition-colors cursor-pointer"
            title="Mở rộng đầy đủ 5 thẻ chỉ số thống kê"
          >
            <ChevronDown size={13} />
            <span>Mở rộng chỉ số KPI</span>
          </button>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 1: FORECAST - DỰ BÁO LỊCH BẢO TRÌ THEO ĐỊNH MỨC HÃNG */}
      {/* ======================================================== */}
      {activeTab === 'forecast' && (
        <div className="space-y-4">
          {/* Action and Filter Toolbar (Streamlined Flat 1-Row Toolbar) */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 bg-white dark:bg-slate-900 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
            {/* Left: Search, Urgency, Brand, Sort */}
            <div className="flex flex-wrap items-center gap-2">
              {/* Search box */}
              <div className="flex items-center px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 w-44 sm:w-52">
                <Search size={13} className="text-slate-400 mr-1.5 shrink-0" />
                <input
                  type="text"
                  value={forecastSearch}
                  onChange={e => setForecastSearch(e.target.value)}
                  placeholder="Tìm biển số, tài xế..."
                  className="bg-transparent text-xs font-medium text-slate-800 dark:text-slate-100 outline-none w-full"
                />
              </div>

              {/* Urgency Filter */}
              <select
                value={urgencyFilter}
                onChange={e => setUrgencyFilter(e.target.value as any)}
                className="px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-semibold outline-none cursor-pointer"
              >
                <option value="all">Mọi cấp thiết ({fleetForecast.forecasts.length})</option>
                <option value="overdue">🔴 Quá hạn ({fleetForecast.overdueCount})</option>
                <option value="critical">🟠 Cận hạn ≤5 ngày ({fleetForecast.criticalCount})</option>
                <option value="warning">🟡 Sắp đến ≤14 ngày ({fleetForecast.warningCount})</option>
                <option value="normal">🟢 An toàn ({fleetForecast.normalCount})</option>
              </select>

              {/* Brand Filter */}
              <select
                value={brandFilter}
                onChange={e => setBrandFilter(e.target.value)}
                className="px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-semibold outline-none cursor-pointer"
              >
                <option value="all">Tất cả hãng xe</option>
                <option value="Hino">Hãng Hino</option>
                <option value="Isuzu">Hãng Isuzu</option>
                <option value="Hyundai">Hãng Hyundai</option>
                <option value="Thaco">Hãng Thaco</option>
              </select>

              {/* Sort Order Indicator Compact */}
              <span 
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900 text-xs font-bold whitespace-nowrap cursor-default"
                title="Đội xe được sắp xếp tự động: Xe cận hạn xét xe / đăng kiểm nhất luôn lên đầu danh sách"
              >
                <Clock size={12} className="text-rose-500 shrink-0" />
                <span>Xét xe gần nhất (↓)</span>
              </span>
            </div>

            {/* Right: View mode toggle & Quick Actions */}
            <div className="flex flex-wrap items-center gap-2">
              {/* View mode toggle */}
              <div className="flex rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 bg-slate-100 dark:bg-slate-800 text-xs font-bold">
                <button
                  onClick={() => setForecastViewMode('table')}
                  className={`px-3 py-1.5 rounded-md transition-all flex items-center gap-1.5 cursor-pointer ${
                    forecastViewMode === 'table' ? 'bg-white dark:bg-slate-900 text-primary-600 shadow-2xs font-black ring-1 ring-primary-500/30' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                  }`}
                  title="Chế độ Bảng tổng hợp tinh gọn: Xem toàn bộ 15-20 xe trên một khung hình"
                >
                  <LayoutList size={14} />
                  <span>Bảng (15-20 xe)</span>
                </button>
                <button
                  onClick={() => setForecastViewMode('cards')}
                  className={`px-2.5 py-1.5 rounded-md transition-all flex items-center gap-1.5 cursor-pointer ${
                    forecastViewMode === 'cards' ? 'bg-white dark:bg-slate-900 text-primary-600 shadow-2xs font-black ring-1 ring-primary-500/30' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                  }`}
                  title="Chế độ Thẻ chi tiết trực quan"
                >
                  <LayoutGrid size={14} />
                  <span>Dạng Thẻ</span>
                </button>
                <button
                  onClick={() => setForecastViewMode('timeline')}
                  className={`px-2.5 py-1.5 rounded-md transition-all flex items-center gap-1.5 cursor-pointer ${
                    forecastViewMode === 'timeline' ? 'bg-white dark:bg-slate-900 text-primary-600 shadow-2xs font-black' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                  }`}
                  title="Dòng thời gian dự báo lịch"
                >
                  <Calendar size={14} />
                  <span>Lịch Trình</span>
                </button>
              </div>

              {/* Handbook Button */}
              <button
                onClick={() => {
                  setHandbookBrand(brandFilter !== 'all' ? brandFilter : 'Hino');
                  setIsHandbookOpen(true);
                }}
                className="flex items-center gap-1 px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg text-xs font-bold transition-colors cursor-pointer"
                title="Xem sổ tay định mức 5 cấp độ bảo dưỡng của hãng"
              >
                <BookOpen size={13} className="text-primary-600" />
                <span className="hidden xl:inline">Sổ Tay Hãng</span>
              </button>

              {/* Export Excel */}
              <button
                onClick={handleExportExcel}
                className="flex items-center gap-1 px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-all shadow-2xs cursor-pointer"
                title="Xuất file Excel kế hoạch dự báo bảo trì"
              >
                <FileSpreadsheet size={13} />
                <span>Excel</span>
              </button>

              {/* Export CSV */}
              <button
                onClick={handleExportCSV}
                className="flex items-center gap-1 px-2.5 py-1.5 bg-slate-700 hover:bg-slate-800 text-white rounded-lg text-xs font-bold transition-all shadow-2xs cursor-pointer"
                title="Xuất file CSV"
              >
                <span>CSV</span>
              </button>
            </div>
          </div>

          {/* Alert Banner if any vehicle is overdue */}
          {fleetForecast.overdueCount > 0 && (
            <div className="p-4 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-xl flex items-start gap-3 text-xs">
              <ShieldAlert className="text-rose-600 shrink-0 mt-0.5" size={18} />
              <div className="flex-1">
                <div className="font-black text-rose-800 dark:text-rose-200 text-sm">
                  CẢNH BÁO QUAN TRỌNG: Có {fleetForecast.overdueCount} xe đã chạy vượt quá số KM định mức bảo dưỡng của hãng!
                </div>
                <p className="text-rose-700 dark:text-rose-300 mt-1">
                  Việc tiếp tục vận hành xe quá hạn định mức có nguy cơ gây đóng cặn bẩn động cơ, nghẹt kim phun Common Rail hoặc mòn má phanh tang trống. Hãy ưu tiên sắp xếp đưa xe vào xưởng ngay hôm nay.
                </p>
              </div>
            </div>
          )}

          {/* VIEW MODE 1: CARDS */}
          {forecastViewMode === 'cards' && (
            <>
              {filteredForecasts.length === 0 ? (
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 text-center space-y-3">
                  <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto">
                    <Truck size={24} />
                  </div>
                  <h3 className="text-base font-bold text-slate-800 dark:text-slate-100">
                    {vehicles.length === 0 ? 'Chưa có phương tiện nào trong danh sách' : 'Không tìm thấy xe phù hợp bộ lọc'}
                  </h3>
                  <p className="text-xs text-slate-500 max-w-md mx-auto">
                    {vehicles.length === 0
                      ? 'Bạn đã xóa toàn bộ xe mẫu. Hãy nhấn nút "+ Thêm Xe" để bắt đầu nhập dữ liệu đội xe thực tế của bạn, hoặc bấm "Khôi Phục Mẫu" nếu muốn xem lại số liệu gợi ý.'
                      : 'Vui lòng thay đổi từ khóa tìm kiếm hoặc điều chỉnh lại bộ lọc mức độ cấp thiết / hãng xe.'}
                  </p>
                  <div className="flex items-center justify-center gap-2 pt-2">
                    {vehicles.length === 0 && (
                      <button
                        onClick={() => setIsRestoreModalOpen(true)}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs font-bold hover:bg-slate-50"
                      >
                        Khôi Phục Xe Mẫu
                      </button>
                    )}
                    <button
                      onClick={handleOpenAddVehicle}
                      className="px-4 py-1.5 rounded-lg bg-primary-600 hover:bg-primary-700 text-white text-xs font-bold shadow-2xs"
                    >
                      + Thêm Xe Mới
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {filteredForecasts.map(f => {
                    const v = f.vehicle;
                    const pkg = f.targetPackage;
                    const isOverdue = f.urgency === 'overdue';
                    const isCritical = f.urgency === 'critical';
                    const isWarning = f.urgency === 'warning';
                    const isExpanded = expandedMilestonesVehicleId === v.id;

                    // Expiry calculations
                    const todayTime = new Date().setHours(0,0,0,0);
                    const regDays = v.registrationExpiryDate 
                      ? Math.ceil((new Date(v.registrationExpiryDate).getTime() - todayTime) / 86400000) 
                      : null;
                    const roadFeeDays = v.roadFeeExpiryDate 
                      ? Math.ceil((new Date(v.roadFeeExpiryDate).getTime() - todayTime) / 86400000) 
                      : null;
                    const kmSinceTire = v.tireChangeKm ? Math.max(0, f.currentOdometerKm - v.tireChangeKm) : null;

                    // Registration urgency calculation requested by user
                    const isRegOverdue = regDays !== null && regDays <= 0;
                    const isRegRed = regDays !== null && regDays > 0 && regDays <= 15;
                    const isRegOrange = regDays !== null && regDays > 15 && regDays <= 30;

                    // Compute badge text & styling based on registration urgency requested by user:
                    // <= 15 days is RED, <= 30 days is ORANGE, > 30 days is GREEN
                    let statusBadgeText = '🟢 AN TOÀN';
                    let statusBadgeColor = 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border-emerald-300';
                    let cardBorderClass = 'border-slate-200 dark:border-slate-800 hover:border-primary-300';

                    if (isRegOverdue) {
                      statusBadgeText = '🔴 QUÁ HẠN XÉT XE';
                      statusBadgeColor = 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border-rose-300 font-black';
                      cardBorderClass = 'border-rose-400 dark:border-rose-800 shadow-rose-100/60 ring-2 ring-rose-400/30';
                    } else if (isRegRed) {
                      statusBadgeText = `🔴 KHẨN CẤP (CÒN ${regDays} NGÀY)`;
                      statusBadgeColor = 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border-rose-300 font-black';
                      cardBorderClass = 'border-rose-400 dark:border-rose-800 shadow-rose-100/60 ring-2 ring-rose-400/30';
                    } else if (isRegOrange) {
                      statusBadgeText = `🟠 CẦN XÉT XE (CÒN ${regDays} NGÀY)`;
                      statusBadgeColor = 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border-amber-300 font-bold';
                      cardBorderClass = 'border-amber-400 dark:border-amber-800 shadow-amber-100/40 ring-1 ring-amber-300';
                    } else if (isOverdue) {
                      statusBadgeText = '🔴 QUÁ HẠN BẢO DƯỠNG';
                      statusBadgeColor = 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border-rose-300 font-black';
                      cardBorderClass = 'border-rose-300 dark:border-rose-800 shadow-rose-100/40';
                    } else if (isCritical) {
                      statusBadgeText = '🟠 KHẨN CẤP (KM)';
                      statusBadgeColor = 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border-amber-300 font-bold';
                      cardBorderClass = 'border-amber-300 dark:border-amber-800';
                    } else {
                      statusBadgeText = regDays !== null ? `🟢 AN TOÀN (${regDays} NGÀY)` : '🟢 AN TOÀN';
                      statusBadgeColor = 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border-emerald-300 font-bold';
                      cardBorderClass = 'border-slate-200 dark:border-slate-800 hover:border-primary-300';
                    }

                    const groupInfo = getVehicleDisplayGroup(v);

                    const progressBarColor = (isOverdue || isRegRed || isRegOverdue)
                      ? 'bg-rose-600'
                      : ((isCritical || isRegOrange) ? 'bg-amber-500' : (isWarning ? 'bg-blue-500' : 'bg-emerald-500'));

                    // Calculate progress to next milestone
                    const prevMilestoneKm = f.nextMilestoneKm - pkg.intervalKm;
                    const kmRunInCurrentCycle = Math.max(0, f.currentOdometerKm - prevMilestoneKm);
                    const progressPercent = Math.min(100, Math.max(0, Math.round((kmRunInCurrentCycle / pkg.intervalKm) * 100)));

                    return (
                      <div
                        key={v.id}
                        className={`bg-white dark:bg-slate-900 rounded-xl border p-4 shadow-xs transition-all flex flex-col justify-between ${cardBorderClass} ${groupInfo.borderLeftClass}`}
                      >
                        <div>
                          {/* Card Header */}
                          <div className="flex items-start justify-between">
                            <div className="flex items-center gap-2.5">
                              <div className={`p-2.5 rounded-xl font-black ${
                                (isRegRed || isRegOverdue || isOverdue) 
                                  ? 'bg-rose-100 dark:bg-rose-950 text-rose-600' 
                                  : (isRegOrange ? 'bg-amber-100 dark:bg-amber-950 text-amber-600' : groupInfo.iconBgClass)
                              }`}>
                                {v.vehicleCategory === 'passenger' ? (
                                  <Car size={20} />
                                ) : (
                                  <Truck size={20} className={v.vehicleCategory === 'container' ? 'scale-x-[-1]' : ''} />
                                )}
                              </div>
                              <div>
                                <div className="text-base font-black text-slate-900 dark:text-slate-100 flex items-center gap-1.5 flex-wrap">
                                  <span>{v.plate}</span>
                                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${groupInfo.badgeClass}`}>
                                    {groupInfo.badgeLabel}
                                  </span>
                                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                                    {v.brand || f.brandStandard.brandKey}
                                  </span>
                                  {v.status && v.status !== 'active' && (
                                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                                      v.status === 'maintenance' ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-600'
                                    }`}>
                                      {v.status === 'maintenance' ? 'Đang sửa' : (v.status === 'idle' ? 'Tạm dừng' : 'Ngưng dùng')}
                                    </span>
                                  )}
                                </div>
                                <div className="text-xs text-slate-500 dark:text-slate-400 font-medium flex items-center gap-1.5 mt-0.5">
                                  <span>Tài xế: <b className="text-slate-700 dark:text-slate-200">{v.driverName || 'Chưa gán'}</b></span>
                                  <span>•</span>
                                  <span className={`text-[11px] font-bold px-1.5 py-0.2 rounded border ${groupInfo.pillClass}`}>
                                    {v.tonnageTon ? `${v.tonnageTon} Tấn` : ''} • {groupInfo.shortName}
                                  </span>
                                </div>
                              </div>
                            </div>

                            {/* Urgency Badge strictly linked to registration expiry */}
                            <span className={`px-2.5 py-1 rounded-full text-[11px] uppercase border whitespace-nowrap ${statusBadgeColor}`}>
                              {statusBadgeText}
                            </span>
                          </div>

                          {/* Cumulative KM stats box */}
                          <div className="mt-3.5 p-2.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-100 dark:border-slate-800 text-xs space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <div>
                                <div className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-semibold flex items-center gap-1">
                                  <Wrench size={11} className="text-amber-500 shrink-0" />
                                  ODO bảo dưỡng gần nhất
                                </div>
                                <div className="text-sm font-black text-slate-800 dark:text-slate-100 mt-0.5">
                                  {f.lastServiceKm > 0 ? (
                                    <>
                                      {f.lastServiceKm.toLocaleString()} km
                                      {f.lastServiceDate && (
                                        <span className="text-[10px] font-normal text-slate-400 ml-1.5">
                                          ({formatDateVi(f.lastServiceDate)})
                                        </span>
                                      )}
                                    </>
                                  ) : (
                                    <span className="text-xs font-semibold text-slate-400">Chưa ghi nhận</span>
                                  )}
                                </div>
                              </div>
                              {f.lastServiceKm > 0 && f.currentOdometerKm >= f.lastServiceKm && (
                                <div className="text-right shrink-0">
                                  <span className="text-[11px] font-bold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 px-2 py-0.5 rounded-md border border-amber-200/60">
                                    +{(f.currentOdometerKm - f.lastServiceKm).toLocaleString()} km đã chạy
                                  </span>
                                </div>
                              )}
                            </div>

                            <div className="pt-2 border-t border-slate-200/70 dark:border-slate-700/70 flex items-center justify-between gap-2 text-[11px]">
                              <span className="text-slate-500 dark:text-slate-400 font-medium">
                                Odometer hiện tại:
                              </span>
                              <div className="flex items-center gap-1.5">
                                <span className="font-bold text-slate-700 dark:text-slate-200">
                                  {f.currentOdometerKm.toLocaleString()} km
                                </span>
                                <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-1.5 py-0.5 rounded border border-blue-200/50">
                                  +{f.totalTripsKm.toLocaleString()} km chuyến
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Legal Compliance & Maintenance Details Strip */}
                          <div className="mt-3 p-2.5 bg-slate-50/70 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-800 space-y-1.5 text-[11px]">
                            {/* Registration expiry */}
                            <div className="flex items-center justify-between">
                              <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
                                <ShieldCheck size={12} className={regDays !== null && regDays <= 15 ? 'text-rose-500' : 'text-emerald-500'} />
                                Đăng kiểm:
                              </span>
                              <span className={`font-semibold ${
                                regDays !== null && regDays <= 15 ? 'text-rose-600 font-bold' : 'text-slate-700 dark:text-slate-200'
                              }`}>
                                {v.registrationExpiryDate ? formatDateVi(v.registrationExpiryDate) : 'Chưa nhập'}
                                {regDays !== null && (
                                  <span className="text-[10px] ml-1 font-normal text-slate-400">
                                    ({regDays <= 0 ? 'Hết hạn!' : `còn ${regDays} ngày`})
                                  </span>
                                )}
                              </span>
                            </div>

                            {/* Road Fee Expiry */}
                            {v.roadFeeExpiryDate && (
                              <div className="flex items-center justify-between">
                                <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
                                  <Calendar size={12} className="text-blue-500" />
                                  Phí đường bộ:
                                </span>
                                <span className="font-semibold text-slate-700 dark:text-slate-200">
                                  {formatDateVi(v.roadFeeExpiryDate)}
                                  {roadFeeDays !== null && (
                                    <span className="text-[10px] ml-1 font-normal text-slate-400">
                                      ({roadFeeDays <= 0 ? 'Hết hạn!' : `còn ${roadFeeDays} ngày`})
                                    </span>
                                  )}
                                </span>
                              </div>
                            )}

                            {/* Tires */}
                            <div className="flex items-center justify-between">
                              <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
                                <Disc size={12} className="text-sky-500" />
                                Vỏ lốp xe:
                              </span>
                              <span className="font-semibold text-slate-700 dark:text-slate-200">
                                {kmSinceTire !== null ? (
                                  <>
                                    <span>Đã chạy {kmSinceTire.toLocaleString()} km</span>
                                    {kmSinceTire >= 60000 && (
                                      <span className="text-[10px] font-bold text-amber-600 ml-1">
                                        (Cần kiểm tra)
                                      </span>
                                    )}
                                  </>
                                ) : (
                                  <span className="text-slate-400">Chưa ghi nhận</span>
                                )}
                              </span>
                            </div>

                            {/* Preferred Garage */}
                            {v.preferredGarage && (
                              <div className="flex items-center justify-between">
                                <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
                                  <Building2 size={12} className="text-slate-400" />
                                  Gara quen:
                                </span>
                                <span className="font-semibold text-slate-700 dark:text-slate-200 truncate max-w-[170px]" title={v.preferredGarage}>
                                  {v.preferredGarage}
                                </span>
                              </div>
                            )}
                          </div>

                          {/* Forecast Milestone Box */}
                          <div className="mt-3.5 space-y-2">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1">
                                <Wrench size={13} className="text-amber-500" />
                                Mốc kế tiếp: <b className="text-primary-600 font-black">{f.nextMilestoneKm.toLocaleString()} km</b>
                              </span>
                              <span className={isOverdue ? 'text-rose-600 font-black' : (isCritical ? 'text-amber-600 font-black' : 'text-slate-500 font-semibold')}>
                                {isOverdue ? `Quá hạn ${Math.abs(f.remainingKm).toLocaleString()} km` : `Còn ${f.remainingKm.toLocaleString()} km`}
                              </span>
                            </div>

                            {/* Progress Bar */}
                            <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all ${progressBarColor}`}
                                style={{ width: `${progressPercent}%` }}
                              />
                            </div>

                            {/* Predicted Date - Dự báo đến hạn đăng kiểm (xét xe) */}
                            <div className={`p-2.5 rounded-lg border flex items-center justify-between text-xs transition-colors ${
                              regDays !== null && regDays <= 15
                                ? 'bg-rose-50/90 dark:bg-rose-950/40 border-rose-300 dark:border-rose-900/60'
                                : (regDays !== null && regDays <= 30
                                  ? 'bg-amber-50/90 dark:bg-amber-950/40 border-amber-300 dark:border-amber-900/60'
                                  : 'bg-emerald-50/60 dark:bg-emerald-950/30 border-emerald-200/80 dark:border-emerald-900/40')
                            }`}>
                              <div className="flex items-center gap-1.5 text-slate-800 dark:text-slate-200">
                                <CalendarDays size={15} className={
                                  regDays !== null && regDays <= 15
                                    ? 'text-rose-600'
                                    : (regDays !== null && regDays <= 30 ? 'text-amber-600' : 'text-emerald-600')
                                } />
                                <span className="font-bold">Dự báo đến hạn đăng kiểm (xét xe):</span>
                              </div>
                              <div className="text-right">
                                <div className={`font-black text-xs ${
                                  regDays !== null && regDays <= 15
                                    ? 'text-rose-700 dark:text-rose-300'
                                    : (regDays !== null && regDays <= 30 ? 'text-amber-800 dark:text-amber-300' : 'text-slate-900 dark:text-slate-100')
                                }`}>
                                  {v.registrationExpiryDate ? formatDateVi(v.registrationExpiryDate) : 'Chưa có ngày xét'}
                                </div>
                                <div className={`text-[10px] font-bold ${
                                  regDays === null
                                    ? 'text-slate-400'
                                    : (regDays <= 0
                                      ? 'text-rose-600 dark:text-rose-400 font-black uppercase'
                                      : (regDays <= 15
                                        ? 'text-rose-600 dark:text-rose-400'
                                        : (regDays <= 30
                                          ? 'text-amber-700 dark:text-amber-400'
                                          : 'text-emerald-700 dark:text-emerald-400')))
                                }`}>
                                  {regDays === null
                                    ? 'Chưa nhập hạn'
                                    : (regDays <= 0
                                      ? 'Đã quá hạn xét xe!'
                                      : (regDays <= 15
                                        ? `(Còn ~${regDays} ngày - GẤP)`
                                        : `(Còn ~${regDays} ngày)`))}
                                </div>
                              </div>
                            </div>

                            {/* Service Package & Cost estimate */}
                            <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-1.5 text-xs">
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-slate-800 dark:text-slate-200">{pkg.levelName.split(' - ')[0]}</span>
                                <div className="text-right flex items-center gap-1.5">
                                  <span className="font-black text-xs text-primary-700 dark:text-primary-300">
                                    ~{pkg.totalEstimatedCostVnd.toLocaleString('vi-VN')} đ
                                  </span>
                                  <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-100/80 dark:bg-emerald-950 px-1.5 py-0.5 rounded border border-emerald-300/50">
                                    ~{formatVndTextSummary(pkg.totalEstimatedCostVnd)}
                                  </span>
                                </div>
                              </div>
                              <div className="text-[11px] text-slate-600 dark:text-slate-400 line-clamp-2">
                                {pkg.summaryTitle}
                              </div>
                              <div className="text-[10px] text-slate-500 dark:text-slate-400 flex items-center justify-between pt-1 border-t border-slate-200/60 dark:border-slate-700/60">
                                <span>Dự kiến đạt mốc km bảo dưỡng:</span>
                                <span className="font-semibold text-slate-700 dark:text-slate-300">
                                  {formatDateVi(f.forecastDateStr)} (sau {f.forecastDays} ngày)
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Expandable upcoming milestones view */}
                          {isExpanded && (
                            <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                              <div className="text-[10px] font-bold text-slate-400 uppercase">
                                Các mốc bảo dưỡng định mức tiếp theo của hãng:
                              </div>
                              {f.upcomingMilestones.slice(0, 4).map((m, idx) => (
                                <div 
                                  key={idx}
                                  className={`p-2 rounded-lg flex items-center justify-between text-[11px] ${
                                    m.isNext ? 'bg-primary-50 dark:bg-primary-950/40 border border-primary-200 dark:border-primary-800 font-bold' : 'bg-slate-50 dark:bg-slate-800/30 text-slate-600 dark:text-slate-400'
                                  }`}
                                >
                                  <div>
                                    <span className="font-mono">{m.milestoneKm.toLocaleString()} km</span>
                                    <span className="text-[10px] text-slate-400 ml-1">({m.pkg.levelName.split(' - ')[0]})</span>
                                  </div>
                                  <div className="text-right">
                                    <div>{formatDateVi(m.forecastDateStr)}</div>
                                    <div className="text-[10px] text-slate-400">còn {m.remainingKm.toLocaleString()} km</div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Card Actions Footer */}
                        <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => handleOpenMaintenanceForForecast(f)}
                              className="flex-1 flex items-center justify-center gap-1 py-2 text-xs font-bold rounded-lg bg-primary-600 hover:bg-primary-700 text-white transition-colors shadow-2xs"
                            >
                              <Wrench size={13} />
                              <span>Ghi Nhận Bảo Trì</span>
                            </button>

                            <button
                              onClick={() => setProposalForecast(f)}
                              className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors"
                              title="In phiếu đề xuất bảo dưỡng (A4)"
                            >
                              <Printer size={15} />
                            </button>

                            <button
                              onClick={() => setExpandedMilestonesVehicleId(isExpanded ? null : v.id)}
                              className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors"
                              title="Xem các mốc tương lai"
                            >
                              <Eye size={15} />
                            </button>

                            <button
                              onClick={() => handleOpenEditVehicle(v)}
                              className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors"
                              title="Chỉnh sửa thông tin xe"
                            >
                              <Edit2 size={15} />
                            </button>

                            <button
                              onClick={() => setDeletingVehicle(v)}
                              className="p-2 rounded-lg bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/60 dark:hover:bg-rose-900/80 text-rose-600 dark:text-rose-400 transition-colors"
                              title="Xóa xe khỏi hệ thống (không tự động hiện lại)"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {/* VIEW MODE 2: COMPACT TABLE (BẢNG TỔNG HỢP TINH GỌN - 15-20 XE TRÊN 1 MÀN HÌNH) */}
          {forecastViewMode === 'table' && (
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
              {/* Table header bar */}
              <div className="px-3 py-2 bg-slate-50/80 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-black text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                    <LayoutList size={14} className="text-primary-600" />
                    <span>Bảng Tổng Hợp Phương Tiện & Hạn Đăng Kiểm</span>
                  </span>
                  <span className="text-[11px] font-bold text-slate-500 bg-white dark:bg-slate-900 px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-700">
                    Hiển thị {filteredForecasts.length}/{vehicles.length} xe
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 hidden sm:flex items-center gap-2">
                  <span className="text-rose-600 font-bold">● &le; 15 ngày: Đỏ</span>
                  <span className="text-amber-600 font-bold">● 16-30 ngày: Cam</span>
                  <span className="text-emerald-600 font-bold">● &gt; 30 ngày: Xanh</span>
                </div>
              </div>

              <div className="w-full overflow-hidden max-h-[640px] overflow-y-auto" onClick={() => setActiveActionMenuVehicleId(null)}>
                <table className="w-full text-left text-xs table-fixed">
                  <thead className="sticky top-0 z-10 bg-slate-100/95 dark:bg-slate-800/95 backdrop-blur-xs text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700 text-[11px] uppercase tracking-wider shadow-2xs">
                    <tr>
                      <th className="py-2.5 px-3 w-[30%]">
                        <div className="flex items-center gap-1.5">
                          <input
                            type="checkbox"
                            checked={selectedVehiclePlates.length > 0 && selectedVehiclePlates.length === filteredForecasts.length}
                            onChange={handleToggleSelectAll}
                            className="rounded text-primary-600 cursor-pointer w-3.5 h-3.5 shrink-0"
                            title="Chọn tất cả xe đang hiển thị"
                          />
                          <span>Biển Số · Nhóm Tải · Tài Xế</span>
                        </div>
                      </th>
                      <th className="py-2.5 px-3 w-[15%]">Odo Thực Tế</th>
                      <th className="py-2.5 px-3 w-[22%] text-rose-600 dark:text-rose-400">
                        Hạn Đăng Kiểm (Xét Xe) ↓
                      </th>
                      <th className="py-2.5 px-3 w-[23%]">Dự Báo Bảo Dưỡng Hãng</th>
                      <th className="py-2.5 px-3 text-center w-[10%]">Thao Tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredForecasts.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-10 text-center text-slate-400">
                          {vehicles.length === 0 ? 'Chưa có phương tiện nào. Bấm "+ Thêm Xe" để bắt đầu.' : 'Không tìm thấy dữ liệu phù hợp với bộ lọc.'}
                        </td>
                      </tr>
                    ) : (
                      filteredForecasts.map((f, idx) => {
                        const v = f.vehicle;
                        const pkg = f.targetPackage;
                        const isOverdue = f.urgency === 'overdue';
                        const groupInfo = getVehicleDisplayGroup(v);
                        const isSelected = selectedVehiclePlates.includes(v.plate);

                        // Registration days calculation
                        const todayTime = new Date().setHours(0,0,0,0);
                        const regDays = v.registrationExpiryDate 
                          ? Math.ceil((new Date(v.registrationExpiryDate).getTime() - todayTime) / 86400000) 
                          : null;
                        const isRegOverdue = regDays !== null && regDays <= 0;
                        const isRegRed = regDays !== null && regDays > 0 && regDays <= 15;
                        const isRegOrange = regDays !== null && regDays > 15 && regDays <= 30;

                        return (
                          <tr 
                            key={v.id} 
                            className={`h-11 transition-colors ${
                              isSelected 
                                ? 'bg-primary-50/70 dark:bg-primary-950/40' 
                                : 'hover:bg-slate-50/90 dark:hover:bg-slate-800/60'
                            } ${groupInfo.borderLeftClass}`}
                          >
                            {/* CỘT 1: Checkbox + STT + Biển số + Nhóm tải + Tài xế (Đúng 1 hàng ngang phẳng) */}
                            <td className="py-2.5 px-3 whitespace-nowrap overflow-hidden">
                              <div className="flex items-center gap-1.5 overflow-hidden">
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  onChange={() => handleToggleSelectPlate(v.plate)}
                                  className="rounded text-primary-600 cursor-pointer w-3.5 h-3.5 shrink-0"
                                />
                                <span className="font-mono font-bold text-slate-400 text-[11px] w-4 shrink-0 text-center">
                                  {idx + 1}
                                </span>
                                <span className="font-mono font-black text-slate-900 dark:text-slate-100 text-xs tracking-tight shrink-0">
                                  {v.plate}
                                </span>
                                <span className={`text-[10px] px-1.5 py-0.2 rounded font-bold border shrink-0 ${groupInfo.badgeClass}`}>
                                  {groupInfo.badgeLabel.replace('Tải ', '')}
                                </span>
                                <span className="text-slate-300 dark:text-slate-600 shrink-0">·</span>
                                <span className="font-bold text-slate-700 dark:text-slate-300 text-xs truncate" title={`Lái xe: ${v.driverName || 'Chưa gán'} (${v.brand || 'Xe'} ${v.model || ''})`}>
                                  {v.driverName || <span className="text-slate-400 font-normal">Chưa gán</span>}
                                </span>
                              </div>
                            </td>

                            {/* CỘT 2: Odometer thực tế (Sửa nhanh Inline - Đúng 1 hàng ngang) */}
                            <td className="py-2.5 px-3 whitespace-nowrap">
                              {inlineEditingPlate === v.plate ? (
                                <div className="flex items-center gap-1" onClick={e => e.stopPropagation()}>
                                  <input
                                    type="number"
                                    value={inlineOdoValue}
                                    onChange={(e) => setInlineOdoValue(Number(e.target.value))}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') handleSaveInlineOdo(v, f);
                                      if (e.key === 'Escape') setInlineEditingPlate(null);
                                    }}
                                    className="w-20 px-1 py-0.5 text-xs font-mono font-black border border-primary-500 rounded bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 outline-none"
                                    autoFocus
                                  />
                                  <button
                                    onClick={() => handleSaveInlineOdo(v, f)}
                                    className="p-1 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 rounded cursor-pointer"
                                    title="Lưu (Enter)"
                                  >
                                    <Check size={13} />
                                  </button>
                                  <button
                                    onClick={() => setInlineEditingPlate(null)}
                                    className="p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded cursor-pointer"
                                    title="Hủy (Esc)"
                                  >
                                    <X size={13} />
                                  </button>
                                </div>
                              ) : (
                                <div 
                                  className="flex items-center gap-1.5 group/odo font-mono font-black text-slate-800 dark:text-slate-100 text-xs cursor-pointer"
                                  onClick={() => {
                                    setInlineEditingPlate(v.plate);
                                    setInlineOdoValue(f.currentOdometerKm);
                                  }}
                                  title={`Odometer thực tế: ${f.currentOdometerKm.toLocaleString()} km (Chuyến tích lũy: +${f.totalTripsKm.toLocaleString()} km). Bấm để sửa nhanh.`}
                                >
                                  <span>{f.currentOdometerKm.toLocaleString()} km</span>
                                  <button
                                    className="opacity-0 group-hover/odo:opacity-100 p-0.5 text-slate-400 hover:text-primary-600 transition-opacity rounded cursor-pointer"
                                    title="Sửa nhanh Odo"
                                  >
                                    <Edit2 size={11} />
                                  </button>
                                </div>
                              )}
                            </td>

                            {/* CỘT 3: Hạn Đăng Kiểm (Xét xe - Đúng 1 hàng ngang phẳng) */}
                            <td className="py-2.5 px-3 whitespace-nowrap">
                              <div className="flex items-center gap-1.5">
                                <span className="font-mono text-xs font-bold text-slate-700 dark:text-slate-300 shrink-0">
                                  {v.registrationExpiryDate ? formatDateVi(v.registrationExpiryDate) : '-'}
                                </span>
                                {regDays !== null && (
                                  <>
                                    {isRegOverdue ? (
                                      <span className="px-1.5 py-0.2 rounded text-[10px] font-black bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border border-rose-300 shrink-0">
                                        Quá hạn!
                                      </span>
                                    ) : isRegRed ? (
                                      <span className="px-1.5 py-0.2 rounded text-[10px] font-black bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border border-rose-300 shrink-0">
                                        Còn {regDays}n (GẤP)
                                      </span>
                                    ) : isRegOrange ? (
                                      <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300 shrink-0">
                                        Còn {regDays}n
                                      </span>
                                    ) : (
                                      <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300 shrink-0">
                                        Còn {regDays}n
                                      </span>
                                    )}
                                  </>
                                )}
                              </div>
                            </td>

                            {/* CỘT 4: Dự Báo Bảo Dưỡng Hãng (Đúng 1 hàng ngang phẳng) */}
                            <td className="py-2.5 px-3 whitespace-nowrap overflow-hidden text-ellipsis" title={`${pkg.levelName}: ${pkg.summaryTitle} - Chi phí: ~${pkg.totalEstimatedCostVnd.toLocaleString('vi-VN')} đ`}>
                              <div className="flex items-center gap-1.5 text-xs truncate">
                                <span className="font-bold text-primary-600 dark:text-primary-400 font-mono shrink-0">
                                  {f.nextMilestoneKm.toLocaleString()} km
                                </span>
                                <span className="text-[11px] text-slate-500 font-mono shrink-0">
                                  (~{pkg.totalEstimatedCostVnd.toLocaleString('vi-VN')} đ)
                                </span>
                                <span className="text-slate-300 dark:text-slate-600 shrink-0">·</span>
                                <span className={`font-mono text-[11px] font-bold truncate ${isOverdue ? 'text-rose-600' : 'text-slate-600 dark:text-slate-400'}`}>
                                  {isOverdue ? `Quá ${Math.abs(f.remainingKm).toLocaleString()} km` : `Còn ${f.remainingKm.toLocaleString()} km`}
                                </span>
                              </div>
                            </td>

                            {/* CỘT 5: Thao Tác (2 Nút Chính + Menu 3 Chấm ⋮) */}
                            <td className="py-2.5 px-3 text-center whitespace-nowrap">
                              <div className="flex items-center justify-center gap-1 relative" onClick={e => e.stopPropagation()}>
                                <button
                                  onClick={() => handleOpenMaintenanceForForecast(f)}
                                  className="p-1.5 bg-primary-50 text-primary-700 hover:bg-primary-100 dark:bg-primary-950 dark:text-primary-300 rounded-md font-bold transition-colors cursor-pointer"
                                  title="Ghi nhận bảo trì thực tế"
                                >
                                  <Wrench size={13} />
                                </button>
                                <button
                                  onClick={() => {
                                    setInspectionTargetPlate(v.plate);
                                    setIsPreTripInspectionOpen(true);
                                  }}
                                  className="p-1.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950 dark:text-emerald-300 rounded-md font-bold transition-colors cursor-pointer"
                                  title="Phiếu bàn giao & kiểm tra kỹ thuật trước khi xuất bãi"
                                >
                                  <ClipboardCheck size={13} />
                                </button>
                                <div className="relative">
                                  <button
                                    onClick={() => setActiveActionMenuVehicleId(activeActionMenuVehicleId === v.id ? null : v.id)}
                                    className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                                      activeActionMenuVehicleId === v.id 
                                        ? 'bg-slate-200 dark:bg-slate-700 text-slate-900 dark:text-slate-100' 
                                        : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                                    }`}
                                    title="Tác vụ khác (In đề xuất, Sửa, Xóa)"
                                  >
                                    <MoreVertical size={13} />
                                  </button>

                                  {/* Dropdown Menu */}
                                  {activeActionMenuVehicleId === v.id && (
                                    <div 
                                      className="absolute right-0 top-full mt-1 w-44 bg-white dark:bg-slate-900 rounded-xl shadow-xl border border-slate-200 dark:border-slate-800 py-1 z-30 text-left animate-in fade-in zoom-in-95 duration-100"
                                    >
                                      <button
                                        onClick={() => {
                                          setProposalForecast(f);
                                          setActiveActionMenuVehicleId(null);
                                        }}
                                        className="w-full px-3 py-1.5 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
                                      >
                                        <Printer size={13} className="text-slate-400" />
                                        <span>In phiếu đề xuất A4</span>
                                      </button>
                                      <button
                                        onClick={() => {
                                          handleOpenEditVehicle(v);
                                          setActiveActionMenuVehicleId(null);
                                        }}
                                        className="w-full px-3 py-1.5 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
                                      >
                                        <Edit2 size={13} className="text-slate-400" />
                                        <span>Sửa thông tin xe</span>
                                      </button>
                                      <div className="border-t border-slate-100 dark:border-slate-800 my-1" />
                                      <button
                                        onClick={() => {
                                          setDeletingVehicle(v);
                                          setActiveActionMenuVehicleId(null);
                                        }}
                                        className="w-full px-3 py-1.5 text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center gap-2 cursor-pointer"
                                      >
                                        <Trash2 size={13} />
                                        <span>Xóa xe</span>
                                      </button>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* Floating Bulk Action Bar (Hiển thị khi tích chọn >= 1 xe) */}
              {selectedVehiclePlates.length > 0 && (
                <div className="p-3 bg-slate-900 dark:bg-slate-950 text-white border-t border-slate-800 flex flex-wrap items-center justify-between gap-3 animate-in fade-in slide-in-from-bottom-2">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="px-2 py-0.5 bg-primary-600 rounded-md font-bold font-mono text-white">
                      {selectedVehiclePlates.length}
                    </span>
                    <span className="font-medium text-slate-200">xe đang được chọn để xử lý hàng loạt</span>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      onClick={handleOpenInspectionForSelected}
                      className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 shadow-2xs"
                    >
                      <ClipboardCheck size={13} />
                      <span>In Phiếu Kiểm Tra Kỹ Thuật (A4)</span>
                    </button>
                    <button
                      onClick={handleExportSelectedForRegistry}
                      className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 shadow-2xs"
                    >
                      <FileSpreadsheet size={13} />
                      <span>Xuất Danh Sách Gửi Trạm Đăng Kiểm</span>
                    </button>
                    <button
                      onClick={() => setSelectedVehiclePlates([])}
                      className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-lg text-xs font-bold transition-colors cursor-pointer"
                    >
                      Bỏ chọn
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* VIEW MODE 3: TIMELINE GANTT */}
          {forecastViewMode === 'timeline' && (
            <div className="space-y-4">
              {/* Group forecasts into 4 timeline buckets */}
              {(() => {
                const overdueList = filteredForecasts.filter(f => f.urgency === 'overdue');
                const week1List = filteredForecasts.filter(f => f.urgency !== 'overdue' && f.forecastDays <= 7);
                const week2List = filteredForecasts.filter(f => f.forecastDays > 7 && f.forecastDays <= 14);
                const monthList = filteredForecasts.filter(f => f.forecastDays > 14);

                return (
                  <div className="space-y-4">
                    {/* Bucket 1: Overdue */}
                    {overdueList.length > 0 && (
                      <div className="bg-rose-50/70 dark:bg-rose-950/30 rounded-xl border border-rose-200 dark:border-rose-900 p-4 space-y-3">
                        <div className="flex items-center justify-between text-rose-800 dark:text-rose-200">
                          <h4 className="font-black text-sm flex items-center gap-2">
                            <AlertTriangle size={16} /> CẦN BẢO TRÌ NGAY HÔM NAY (ĐÃ QUÁ HẠN KM HÃNG) — {overdueList.length} xe
                          </h4>
                          <span className="text-xs font-bold">Khẩn cấp cấp độ 1</span>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                          {overdueList.map(f => (
                            <div key={f.vehicle.id} className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-rose-200 shadow-2xs flex items-center justify-between">
                              <div>
                                <div className="font-black text-slate-900 dark:text-slate-100">{f.vehicle.plate} ({f.vehicle.driverName})</div>
                                <div className="text-[11px] text-rose-600 font-bold">Vượt quá {Math.abs(f.remainingKm).toLocaleString()} km</div>
                                <div className="text-[10px] text-slate-400">{f.targetPackage.levelName}</div>
                              </div>
                              <button
                                onClick={() => handleOpenMaintenanceForForecast(f)}
                                className="px-2.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold"
                              >
                                Đưa xe vào xưởng
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Bucket 2: Next 7 days */}
                    <div className="bg-amber-50/60 dark:bg-amber-950/20 rounded-xl border border-amber-200 dark:border-amber-900/50 p-4 space-y-3">
                      <div className="flex items-center justify-between text-amber-900 dark:text-amber-200">
                        <h4 className="font-black text-sm flex items-center gap-2">
                          <Clock size={16} /> KẾ HOẠCH BẢO TRÌ TRONG 7 NGÀY TỚI — {week1List.length} xe
                        </h4>
                        <span className="text-xs font-bold">Cần liên hệ đặt hẹn gara</span>
                      </div>
                      {week1List.length === 0 ? (
                        <div className="text-xs text-slate-500 italic">Không có xe nào đến hạn trong tuần này.</div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                          {week1List.map(f => (
                            <div key={f.vehicle.id} className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-amber-200 shadow-2xs flex items-center justify-between">
                              <div>
                                <div className="font-black text-slate-900 dark:text-slate-100">{f.vehicle.plate} ({f.vehicle.driverName})</div>
                                <div className="text-[11px] text-amber-700 font-bold">Dự kiến: {formatDateVi(f.forecastDateStr)} (sau {f.forecastDays} ngày)</div>
                                <div className="text-[10px] text-slate-500">Còn {f.remainingKm.toLocaleString()} km nữa</div>
                              </div>
                              <button
                                onClick={() => setProposalForecast(f)}
                                className="px-2.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold"
                              >
                                In đề xuất
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Bucket 3: 8 - 14 days */}
                    <div className="bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                      <div className="flex items-center justify-between text-slate-800 dark:text-slate-200">
                        <h4 className="font-black text-sm flex items-center gap-2">
                          <Calendar size={16} /> KẾ HOẠCH BẢO TRÌ TRONG 2 TUẦN TỚI (8 - 14 NGÀY) — {week2List.length} xe
                        </h4>
                        <span className="text-xs text-slate-500">Chuẩn bị vật tư</span>
                      </div>
                      {week2List.length === 0 ? (
                        <div className="text-xs text-slate-500 italic">Không có xe nào đến hạn trong khoảng thời gian này.</div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                          {week2List.map(f => (
                            <div key={f.vehicle.id} className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 shadow-2xs flex items-center justify-between">
                              <div>
                                <div className="font-black text-slate-900 dark:text-slate-100">{f.vehicle.plate} ({f.vehicle.driverName})</div>
                                <div className="text-[11px] text-slate-700 dark:text-slate-300 font-medium">Dự kiến: {formatDateVi(f.forecastDateStr)}</div>
                                <div className="text-[10px] text-slate-500">{f.targetPackage.levelName}</div>
                              </div>
                              <span className="text-xs font-bold text-slate-500">~{f.targetPackage.totalEstimatedCostVnd.toLocaleString()} đ</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>
          )}
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 2: VEHICLES - QUẢN LÝ PHƯƠNG TIỆN & ODOMETER          */}
      {/* ======================================================== */}
      {activeTab === 'vehicles' && (
        <div className="space-y-4">
          {/* Search bar & Sorting status */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center px-3 py-2 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 max-w-md w-full sm:w-80 gap-2 shadow-2xs">
              <Search size={16} className="text-slate-400" />
              <input 
                type="text"
                value={forecastSearch}
                onChange={e => setForecastSearch(e.target.value)}
                placeholder="Tìm theo biển số, tài xế, hãng xe..."
                className="bg-transparent text-xs font-medium text-slate-800 dark:text-slate-100 outline-none flex-1"
              />
            </div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200/80 dark:border-rose-900 text-xs font-semibold">
              <Clock size={13} className="text-rose-500" />
              <span>Sắp xếp ưu tiên: Hạn đăng kiểm gần nhất lên đầu (↓)</span>
            </div>
          </div>

          {/* Vehicle Cards Grid */}
          {filteredVehicles.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto">
                <Truck size={24} />
              </div>
              <h3 className="text-base font-bold text-slate-800 dark:text-slate-100">
                {vehicles.length === 0 ? 'Chưa có phương tiện nào trong danh sách' : 'Không tìm thấy xe phù hợp'}
              </h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                {vehicles.length === 0
                  ? 'Toàn bộ dữ liệu xe mẫu đã được xóa trắng. Bấm "+ Thêm Xe" để tạo xe của bạn hoặc bấm "Khôi Phục Mẫu" nếu muốn xem dữ liệu mẫu.'
                  : 'Vui lòng kiểm tra lại từ khóa tìm kiếm theo biển số hoặc tên tài xế.'}
              </p>
              <div className="flex items-center justify-center gap-2 pt-2">
                {vehicles.length === 0 && (
                  <button
                    onClick={() => setIsRestoreModalOpen(true)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs font-bold hover:bg-slate-50"
                  >
                    Khôi Phục Xe Mẫu
                  </button>
                )}
                <button
                  onClick={handleOpenAddVehicle}
                  className="px-4 py-1.5 rounded-lg bg-primary-600 hover:bg-primary-700 text-white text-xs font-bold shadow-2xs"
                >
                  + Thêm Xe Mới
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredVehicles.map(veh => {
                const isOilUrgent = veh.kmRemainingOil <= 0;
                const isOilWarning = veh.kmRemainingOil <= 500 && !isOilUrgent;
                const isRegUrgent = veh.registrationDaysRemaining <= 15;
                const isRegWarning = veh.registrationDaysRemaining <= 30 && !isRegUrgent;

                const kmSinceTire = veh.tireChangeKm ? Math.max(0, veh.currentOdometerKm - veh.tireChangeKm) : null;

                const groupInfo = getVehicleDisplayGroup(veh);

                return (
                  <div 
                    key={veh.id}
                    className={`bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs hover:border-primary-300 transition-all flex flex-col justify-between ${groupInfo.borderLeftClass}`}
                  >
                    <div>
                      {/* Card Top */}
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-2.5">
                          <div className={`p-2.5 rounded-xl font-black ${groupInfo.iconBgClass}`}>
                            {veh.vehicleCategory === 'passenger' ? (
                              <Car size={20} />
                            ) : (
                              <Truck size={20} className={veh.vehicleCategory === 'container' ? 'scale-x-[-1]' : ''} />
                            )}
                          </div>
                          <div>
                            <div className="text-base font-black text-slate-900 dark:text-slate-100 flex items-center gap-1.5 flex-wrap">
                              <span>{veh.plate}</span>
                              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${groupInfo.badgeClass}`}>
                                {groupInfo.badgeLabel}
                              </span>
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600">
                                {veh.brand || 'Xe tải'}
                              </span>
                              {veh.status && veh.status !== 'active' && (
                                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                                  veh.status === 'maintenance' ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-600'
                                }`}>
                                  {veh.status === 'maintenance' ? 'Đang sửa' : (veh.status === 'idle' ? 'Tạm dừng' : 'Ngưng dùng')}
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-slate-500 font-medium flex items-center gap-1.5 mt-0.5">
                              <span>Tài xế: <b className="text-slate-700 dark:text-slate-200">{veh.driverName || 'Chưa gán'}</b></span>
                              <span>•</span>
                              <span className={`text-[11px] font-bold px-1.5 py-0.2 rounded border ${groupInfo.pillClass}`}>
                                {veh.tonnageTon ? `${veh.tonnageTon} Tấn` : ''} • {groupInfo.shortName}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => handleOpenEditVehicle(veh)}
                            className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-400 hover:text-slate-600"
                            title="Sửa thông tin xe"
                          >
                            <Edit2 size={15} />
                          </button>
                          <button
                            onClick={() => setDeletingVehicle(veh)}
                            className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-400 hover:text-rose-600"
                            title="Xóa xe vĩnh viễn"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>

                      {/* Odometer stat */}
                      <div className="mt-4 p-2.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                        <span className="text-slate-500 font-medium">Odometer thực tế:</span>
                        <span className="font-black text-slate-800 dark:text-slate-100 text-sm">
                          {veh.currentOdometerKm.toLocaleString()} km
                        </span>
                      </div>

                      {/* Engine Oil Progress Bar */}
                      <div className="mt-3 space-y-1.5">
                        <div className="flex items-center justify-between text-xs font-semibold">
                          <span className="text-slate-600 dark:text-slate-300 flex items-center gap-1">
                            <Fuel size={13} className="text-amber-500" />
                            Tiến trình thay nhớt ({veh.oilPercent}%)
                          </span>
                          <span className={isOilUrgent ? 'text-rose-600 font-bold' : (isOilWarning ? 'text-amber-600 font-bold' : 'text-slate-500')}>
                            {isOilUrgent ? `Quá hạn ${Math.abs(veh.kmRemainingOil)} km` : `Còn ${veh.kmRemainingOil} km`}
                          </span>
                        </div>
                        <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div 
                            className={`h-full rounded-full transition-all ${
                              isOilUrgent 
                                ? 'bg-rose-500' 
                                : (isOilWarning ? 'bg-amber-500' : 'bg-emerald-500')
                            }`}
                            style={{ width: `${veh.oilPercent}%` }}
                          />
                        </div>
                      </div>

                      {/* Legal Expiry & Details */}
                      <div className="mt-4 space-y-1.5 text-xs bg-slate-50/70 dark:bg-slate-800/40 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800">
                        <div className="flex items-center justify-between">
                          <span className="text-slate-500 flex items-center gap-1">
                            <ShieldCheck size={13} className="text-emerald-500" /> Hạn đăng kiểm:
                          </span>
                          <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                            isRegUrgent 
                              ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300' 
                              : (isRegWarning ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300' : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300')
                          }`}>
                            {veh.registrationExpiryDate.split('-').reverse().join('/')} ({veh.registrationDaysRemaining} ngày)
                          </span>
                        </div>

                        {veh.insuranceExpiryDate && (
                          <div className="flex items-center justify-between">
                            <span className="text-slate-500 flex items-center gap-1">
                              <Calendar size={13} /> Hạn bảo hiểm:
                            </span>
                            <span className="text-slate-700 dark:text-slate-300 font-medium">
                              {veh.insuranceExpiryDate.split('-').reverse().join('/')}
                            </span>
                          </div>
                        )}

                        {veh.roadFeeExpiryDate && (
                          <div className="flex items-center justify-between">
                            <span className="text-slate-500 flex items-center gap-1">
                              <Calendar size={13} className="text-blue-500" /> Phí đường bộ:
                            </span>
                            <span className="text-slate-700 dark:text-slate-300 font-medium">
                              {veh.roadFeeExpiryDate.split('-').reverse().join('/')}
                            </span>
                          </div>
                        )}

                        {kmSinceTire !== null && (
                          <div className="flex items-center justify-between">
                            <span className="text-slate-500 flex items-center gap-1">
                              <Disc size={13} className="text-sky-500" /> Lốp xe đã chạy:
                            </span>
                            <span className="text-slate-700 dark:text-slate-300 font-medium">
                              {kmSinceTire.toLocaleString()} km
                            </span>
                          </div>
                        )}

                        {veh.preferredGarage && (
                          <div className="flex items-center justify-between">
                            <span className="text-slate-500 flex items-center gap-1">
                              <Building2 size={13} className="text-slate-400" /> Gara quen:
                            </span>
                            <span className="text-slate-700 dark:text-slate-300 font-medium truncate max-w-[170px]" title={veh.preferredGarage}>
                              {veh.preferredGarage}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Action button */}
                    <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                      <button
                        onClick={() => {
                          setQuickMaintVehicle(veh);
                          setMaintForm({
                            type: 'oil_change',
                            serviceLevel: 'level_1',
                            odometerKm: veh.currentOdometerKm,
                            costVnd: 1350000,
                            description: 'Thay nhớt máy định kỳ + lọc dầu chính hãng',
                            performedBy: veh.preferredGarage || 'Gara Thành Đạt',
                            partsDetails: '',
                            invoiceNumber: ''
                          });
                        }}
                        className="w-full flex items-center justify-center gap-1.5 py-2 text-xs font-bold rounded-lg bg-slate-100 hover:bg-primary-50 hover:text-primary-700 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors"
                      >
                        <Wrench size={14} /> Ghi nhận bảo dưỡng / Thay nhớt
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 3: STANDARDS - SỔ TAY ĐỊNH MỨC HÃNG                   */}
      {/* ======================================================== */}
      {activeTab === 'standards' && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 space-y-6 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <BookOpen className="text-primary-600" />
                Quy Chuẩn Định Mức Bảo Dưỡng Khuyến Nghị Của Các Hãng Xe Tải
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Tài liệu kỹ thuật định kỳ chuẩn hóa: Hino Care, Isuzu Blue Power, Hyundai Commercial, Thaco Truck
              </p>
            </div>
            <button
              onClick={() => setIsHandbookOpen(true)}
              className="px-3.5 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg text-xs font-bold transition-all shadow-2xs self-start sm:self-auto"
            >
              Mở Cửa Sổ Tra Cứu Toàn Màn Hình
            </button>
          </div>

          {/* Standard Brands Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {Object.entries(STANDARDS_MAP).map(([brandKey, std]) => (
              <div 
                key={brandKey}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-black text-sm text-slate-900 dark:text-slate-100">{std.brandName}</h4>
                    <div className="text-[11px] text-primary-600 font-semibold">{std.standardName}</div>
                  </div>
                  <span className="px-2 py-0.5 bg-primary-100 text-primary-800 rounded text-[11px] font-bold">
                    {brandKey} Standard
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 text-[11px] pt-1">
                  <div className="p-2 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700">
                    <div className="text-slate-400 font-semibold text-[10px]">Dầu nhớt máy</div>
                    <div className="font-bold text-slate-800 dark:text-slate-200 mt-0.5">{std.recommendedOilViscosity.split(' ')[0]} 15W40</div>
                  </div>
                  <div className="p-2 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700">
                    <div className="text-slate-400 font-semibold text-[10px]">Nước làm mát</div>
                    <div className="font-bold text-slate-800 dark:text-slate-200 mt-0.5">LLC 50/50</div>
                  </div>
                  <div className="p-2 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700">
                    <div className="text-slate-400 font-semibold text-[10px]">Dầu cầu & số</div>
                    <div className="font-bold text-slate-800 dark:text-slate-200 mt-0.5">GL-5 85W140</div>
                  </div>
                </div>

                {/* 5 Milestone Badges */}
                <div className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-slate-700">
                  <div className="text-[11px] font-bold text-slate-600 dark:text-slate-300">5 Mốc bảo dưỡng định kỳ chính hãng:</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px]">
                    <div className="p-1.5 bg-white dark:bg-slate-900 rounded border border-slate-200 dark:border-slate-700 flex justify-between">
                      <span>• Cấp 1 (5.000 km): Thay nhớt máy</span>
                      <b className="text-primary-600">~1.3tr</b>
                    </div>
                    <div className="p-1.5 bg-white dark:bg-slate-900 rounded border border-slate-200 dark:border-slate-700 flex justify-between">
                      <span>• Cấp 2 (10.000 km): Nhớt + Lọc + Mỡ</span>
                      <b className="text-primary-600">~2.4tr</b>
                    </div>
                    <div className="p-1.5 bg-white dark:bg-slate-900 rounded border border-slate-200 dark:border-slate-700 flex justify-between">
                      <span>• Cấp 3 (20.000 km): Lọc dầu + Phanh</span>
                      <b className="text-primary-600">~4.8tr</b>
                    </div>
                    <div className="p-1.5 bg-white dark:bg-slate-900 rounded border border-slate-200 dark:border-slate-700 flex justify-between">
                      <span>• Cấp 4 (40.000 km): Dầu số + Dầu cầu</span>
                      <b className="text-primary-600">~8.2tr</b>
                    </div>
                  </div>
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    onClick={() => {
                      setHandbookBrand(brandKey);
                      setIsHandbookOpen(true);
                    }}
                    className="text-xs font-bold text-primary-600 hover:text-primary-700 flex items-center gap-1"
                  >
                    <span>Xem toàn bộ phụ tùng & quy trình {brandKey}</span>
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 4: HISTORY - NHẬT KÝ BẢO TRÌ & SỬA CHỮA              */}
      {/* ======================================================== */}
      {activeTab === 'history' && (
        <div className="space-y-4">
          {/* History KPI Summary Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xs flex items-center justify-between">
              <div>
                <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Số lượt bảo trì</div>
                <div className="text-xl font-black text-slate-900 dark:text-slate-100 mt-1">
                  {filteredHistoryRecords.length} <span className="text-xs font-normal text-slate-500">/ {maintenanceRecords.length} lượt</span>
                </div>
              </div>
              <div className="p-2.5 bg-blue-50 dark:bg-blue-950/60 text-blue-600 rounded-xl">
                <Clock size={20} />
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xs flex items-center justify-between">
              <div>
                <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Tổng chi phí bảo dưỡng</div>
                <div className="text-xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
                  {historyTotalCost.toLocaleString()} <span className="text-xs font-normal">đ</span>
                </div>
              </div>
              <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 rounded-xl">
                <DollarSign size={20} />
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xs flex items-center justify-between">
              <div>
                <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Chi phí trung bình / lượt</div>
                <div className="text-xl font-black text-primary-600 dark:text-primary-400 mt-1">
                  {filteredHistoryRecords.length > 0 ? Math.round(historyTotalCost / filteredHistoryRecords.length).toLocaleString() : 0} <span className="text-xs font-normal">đ</span>
                </div>
              </div>
              <div className="p-2.5 bg-primary-50 dark:bg-primary-950/60 text-primary-600 rounded-xl">
                <Wrench size={20} />
              </div>
            </div>
          </div>

          {/* Filter & Sort Control Panel */}
          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Filter size={16} className="text-primary-600" />
                <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                  Bộ Lọc & Sắp Xếp Nhật Ký Bảo Trì
                </h3>
              </div>
              <div className="flex items-center gap-2">
                {(historyFromDate || historyToDate || historyPlateFilter !== 'all' || historyTypeFilter !== 'all' || historyCategoryFilter !== 'all' || historySearchText) && (
                  <button
                    onClick={handleResetHistoryFilters}
                    className="flex items-center gap-1 px-2.5 py-1 text-xs text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg transition-colors font-medium"
                  >
                    <X size={13} />
                    <span>Xóa lọc</span>
                  </button>
                )}
                <button
                  onClick={handleExportHistoryCSV}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-2xs transition-colors"
                  title="Xuất danh sách nhật ký đang lọc ra file CSV"
                >
                  <FileSpreadsheet size={14} />
                  <span>Xuất CSV</span>
                </button>
              </div>
            </div>

            {/* Filter controls row 1: Date Range, Vehicle Plate, Vehicle Category, Maintenance Type */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
              {/* Date range from - to */}
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">
                  Khoảng ngày (Từ ngày → Đến ngày):
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    type="date"
                    value={historyFromDate}
                    onChange={e => setHistoryFromDate(e.target.value)}
                    className="w-full px-2 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs outline-none focus:border-primary-500"
                    placeholder="Từ ngày"
                    title="Từ ngày"
                  />
                  <input
                    type="date"
                    value={historyToDate}
                    onChange={e => setHistoryToDate(e.target.value)}
                    className="w-full px-2 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs outline-none focus:border-primary-500"
                    placeholder="Đến ngày"
                    title="Đến ngày"
                  />
                </div>
              </div>

              {/* Vehicle Plate Filter */}
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">
                  Biển số xe:
                </label>
                <select
                  value={historyPlateFilter}
                  onChange={e => setHistoryPlateFilter(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-semibold outline-none focus:border-primary-500"
                >
                  <option value="all">Tất cả biển số ({availablePlates.length} xe)</option>
                  {availablePlates.map(plate => (
                    <option key={plate} value={plate}>{plate}</option>
                  ))}
                </select>
              </div>

              {/* Vehicle Category Filter (Loại Xe: Tải, Cont, Du Lịch) */}
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">
                  Loại xe (Tải, Cont, Du Lịch):
                </label>
                <select
                  value={historyCategoryFilter}
                  onChange={e => setHistoryCategoryFilter(e.target.value as any)}
                  className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-bold outline-none focus:border-primary-500 text-primary-700 dark:text-primary-300"
                >
                  <option value="all">Tất cả loại xe</option>
                  <option value="truck">🚚 Xe Tải</option>
                  <option value="container">🚛 Xe Cont (Đầu Kéo)</option>
                  <option value="passenger">🚗 Xe Du Lịch</option>
                </select>
              </div>

              {/* Maintenance Category/Type Filter */}
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">
                  Hạng mục bảo dưỡng:
                </label>
                <select
                  value={historyTypeFilter}
                  onChange={e => setHistoryTypeFilter(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-semibold outline-none focus:border-primary-500"
                >
                  <option value="all">Tất cả hạng mục</option>
                  <option value="oil_change">Thay nhớt máy & lọc</option>
                  <option value="level_1">Bảo dưỡng Cấp 1</option>
                  <option value="level_2">Bảo dưỡng Cấp 2</option>
                  <option value="level_3">Bảo dưỡng Cấp 3</option>
                  <option value="level_4">Bảo dưỡng Cấp 4</option>
                  <option value="inspection">Đăng kiểm (xét xe)</option>
                  <option value="tire">Thay vỏ / lốp</option>
                  <option value="repair">Sửa chữa phụ tùng</option>
                  <option value="other">Hạng mục khác</option>
                </select>
              </div>
            </div>

            {/* Filter controls row 2: Search text & Sort by */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs pt-1">
              {/* Text search: Nội dung & Gara thực hiện */}
              <div className="relative">
                <label className="block text-[11px] font-bold text-slate-500 mb-1">
                  Tìm kiếm nội dung & Gara thực hiện:
                </label>
                <div className="relative">
                  <Search size={14} className="absolute left-3 top-2.5 text-slate-400" />
                  <input
                    type="text"
                    value={historySearchText}
                    onChange={e => setHistorySearchText(e.target.value)}
                    placeholder="Nhập tên gara, nội dung sửa, số hóa đơn, tên phụ tùng..."
                    className="w-full pl-9 pr-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs outline-none focus:border-primary-500"
                  />
                  {historySearchText && (
                    <button
                      onClick={() => setHistorySearchText('')}
                      className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
                    >
                      <X size={13} />
                    </button>
                  )}
                </div>
              </div>

              {/* Sort By Dropdown */}
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1 flex items-center gap-1">
                  <ArrowUpDown size={12} className="text-primary-600" />
                  Sắp xếp thứ tự danh sách:
                </label>
                <select
                  value={historySortBy}
                  onChange={e => setHistorySortBy(e.target.value as any)}
                  className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-bold outline-none focus:border-primary-500"
                >
                  <option value="date_desc">📅 Ngày thực hiện: Mới nhất trước (Mặc định)</option>
                  <option value="date_asc">📅 Ngày thực hiện: Cũ nhất trước</option>
                  <option value="cost_desc">💰 Chi phí: Cao nhất → Thấp nhất</option>
                  <option value="cost_asc">💰 Chi phí: Thấp nhất → Cao nhất</option>
                  <option value="garage">🏢 Gara thực hiện (A → Z)</option>
                  <option value="description">📝 Nội dung sửa chữa (A → Z)</option>
                  <option value="plate">🔢 Biển số xe (A → Z)</option>
                </select>
              </div>
            </div>
          </div>

          {/* History Data Table */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="p-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Hiển thị <b>{filteredHistoryRecords.length}</b> lượt bảo dưỡng phù hợp
              </div>
              <div className="text-xs text-slate-500">
                Tổng chi phí bảng này: <b className="text-emerald-600 dark:text-emerald-400 font-black">{historyTotalCost.toLocaleString()} đ</b>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 font-bold border-b border-slate-100 dark:border-slate-800">
                  <tr>
                    <th className="py-3 px-3 w-12 text-center">STT</th>
                    <th className="py-3 px-3">Ngày</th>
                    <th className="py-3 px-3">Biển số & Loại xe</th>
                    <th className="py-3 px-3">Hạng mục / Cấp độ</th>
                    <th className="py-3 px-3">Số KM lúc làm</th>
                    <th className="py-3 px-3 text-right">Chi phí (VNĐ)</th>
                    <th className="py-3 px-4">Nội dung sửa chữa</th>
                    <th className="py-3 px-3">Gara thực hiện</th>
                    <th className="py-3 px-3 text-center w-16">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredHistoryRecords.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-12 text-center text-slate-400">
                        <div className="max-w-md mx-auto space-y-2">
                          <p className="font-semibold text-slate-600 dark:text-slate-300">
                            Không tìm thấy nhật ký bảo trì phù hợp với điều kiện lọc.
                          </p>
                          <p className="text-xs text-slate-400">
                            Hãy thử nới lỏng khoảng ngày, chọn lại biển số hoặc bấm nút "Xóa lọc" ở trên.
                          </p>
                          <button
                            onClick={handleResetHistoryFilters}
                            className="mt-2 px-3 py-1.5 bg-primary-50 dark:bg-primary-950 text-primary-600 rounded-lg text-xs font-bold hover:bg-primary-100"
                          >
                            Xóa bộ lọc để xem toàn bộ
                          </button>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredHistoryRecords.map((rec, index) => {
                      const targetVeh = vehicles.find(v => v.plate === rec.vehiclePlate);
                      const cat = rec.vehicleCategory || targetVeh?.vehicleCategory || 'truck';
                      const catBadge = cat === 'container' 
                        ? { label: '🚛 Cont', bg: 'bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300' }
                        : (cat === 'passenger' 
                          ? { label: '🚗 Du Lịch', bg: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' }
                          : { label: '🚚 Tải', bg: 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300' });

                      return (
                        <tr key={rec.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                          <td className="py-3 px-3 text-center text-slate-400 font-mono">
                            {index + 1}
                          </td>
                          <td className="py-3 px-3 font-semibold text-slate-700 dark:text-slate-300 whitespace-nowrap">
                            {formatDateVi(rec.date)}
                          </td>
                          <td className="py-3 px-3">
                            <div className="font-black text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                              <span>{rec.vehiclePlate}</span>
                              <span className={`text-[10px] px-1.5 py-0.2 rounded font-bold ${catBadge.bg}`}>
                                {catBadge.label}
                              </span>
                            </div>
                            {targetVeh?.driverName && (
                              <div className="text-[10px] text-slate-400">Tài xế: {targetVeh.driverName}</div>
                            )}
                          </td>
                          <td className="py-3 px-3">
                            <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300 border border-blue-200/50 dark:border-blue-800">
                              {rec.type === 'oil_change' 
                                ? 'Thay nhớt máy' 
                                : (rec.type === 'inspection' 
                                  ? 'Đăng kiểm (xét xe)' 
                                  : (rec.type === 'tire' 
                                    ? 'Thay vỏ/lốp' 
                                    : (rec.serviceLevel ? `Bảo dưỡng ${rec.serviceLevel.replace('level_', 'Cấp ')}` : 'Sửa chữa')))}
                            </span>
                          </td>
                          <td className="py-3 px-3 font-mono font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                            {rec.odometerKm.toLocaleString()} km
                          </td>
                          <td className="py-3 px-3 text-right whitespace-nowrap">
                            <div className="font-black text-xs text-emerald-600 dark:text-emerald-400">
                              {rec.costVnd.toLocaleString('vi-VN')} đ
                            </div>
                            <div className="text-[10px] font-semibold text-slate-400 dark:text-slate-500">
                              {formatVndTextSummary(rec.costVnd)}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-slate-700 dark:text-slate-300 max-w-sm">
                            <div className="font-medium">{rec.description}</div>
                            {rec.partsDetails && (
                              <div className="text-[10px] text-slate-400 mt-0.5">
                                Phụ tùng: {rec.partsDetails}
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-3 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                            <div className="font-semibold">{rec.performedBy || rec.garageName || 'Gara ngoài'}</div>
                            {rec.invoiceNumber && (
                              <div className="text-[10px] text-slate-400">HĐ: {rec.invoiceNumber}</div>
                            )}
                          </td>
                          <td className="py-3 px-3 text-center">
                            <button
                              onClick={() => setDeletingRecordConfirm(rec)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/60 rounded-lg transition-colors"
                              title="Xóa dòng nhật ký này"
                            >
                              <Trash2 size={14} />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Delete Record Confirmation Modal */}
          {deletingRecordConfirm && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
              <div className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-2xl p-5 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-rose-100 dark:bg-rose-950 text-rose-600 rounded-xl">
                    <Trash2 size={22} />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                      Xác nhận xóa nhật ký?
                    </h4>
                    <p className="text-xs text-slate-500">
                      Xe: <b className="text-slate-800 dark:text-slate-200">{deletingRecordConfirm.vehiclePlate}</b> ({formatDateVi(deletingRecordConfirm.date)})
                    </p>
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 text-xs text-slate-600 dark:text-slate-300 space-y-1">
                  <div>Nội dung: <b>{deletingRecordConfirm.description}</b></div>
                  <div>Chi phí: <b className="text-emerald-600 dark:text-emerald-400">{deletingRecordConfirm.costVnd.toLocaleString('vi-VN')} đ ({formatVndTextSummary(deletingRecordConfirm.costVnd)})</b></div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    onClick={() => setDeletingRecordConfirm(null)}
                    className="px-3.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100"
                  >
                    Hủy bỏ
                  </button>
                  <button
                    onClick={() => handleDeleteMaintenanceRecord(deletingRecordConfirm)}
                    className="px-4 py-1.5 text-xs font-bold rounded-lg bg-rose-600 hover:bg-rose-700 text-white shadow-xs"
                  >
                    Xác nhận xóa
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL 1: ADD / EDIT VEHICLE                              */}
      {/* ======================================================== */}
      {isAddVehicleOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in overflow-y-auto">
          <div 
            className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col my-auto"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-primary-600 text-white">
              <h3 className="font-bold text-base">
                {editingVehicle ? `Sửa Thông Tin Xe ${editingVehicle.plate}` : 'Thêm Xe Mới Vào Đội Quản Lý'}
              </h3>
              <button onClick={() => setIsAddVehicleOpen(false)} className="text-white hover:opacity-80">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveVehicle} className="p-6 space-y-4 text-xs font-semibold">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-600 dark:text-slate-300 mb-1 block">Biển số xe *</label>
                  <input 
                    type="text" 
                    required
                    value={vehicleForm.plate || ''}
                    onChange={e => setVehicleForm({ ...vehicleForm, plate: e.target.value })}
                    placeholder="VD: 60C-284.19"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg outline-none focus:border-primary-500 uppercase font-black"
                  />
                </div>
                <div>
                  <label className="text-slate-600 dark:text-slate-300 mb-1 block">Tài xế phụ trách</label>
                  <input 
                    type="text" 
                    value={vehicleForm.driverName || ''}
                    onChange={e => setVehicleForm({ ...vehicleForm, driverName: e.target.value })}
                    placeholder="VD: Thắng"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg outline-none focus:border-primary-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="text-slate-600 dark:text-slate-300 mb-1 block">Phân loại xe *</label>
                  <select
                    value={vehicleForm.vehicleCategory || 'truck'}
                    onChange={e => setVehicleForm({ ...vehicleForm, vehicleCategory: e.target.value as any })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg outline-none font-bold text-primary-700 dark:text-primary-300"
                  >
                    <option value="truck">🚚 Xe Tải</option>
                    <option value="container">🚛 Xe Cont (Đầu Kéo)</option>
                    <option value="passenger">🚗 Xe Du Lịch</option>
                  </select>
                </div>
                <div>
                  <label className="text-slate-600 dark:text-slate-300 mb-1 block">Hãng xe</label>
                  <select
                    value={vehicleForm.brand || 'Hino'}
                    onChange={e => setVehicleForm({ ...vehicleForm, brand: e.target.value as any })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg outline-none font-bold"
                  >
                    <option value="Hino">Hino Motors</option>
                    <option value="Isuzu">Isuzu</option>
                    <option value="Hyundai">Hyundai</option>
                    <option value="Thaco">Thaco / Ollin</option>
                    <option value="Fuso">Fuso / Mitsubishi</option>
                    <option value="Khác">Hãng khác</option>
                  </select>
                </div>
                <div>
                  <label className="text-slate-600 dark:text-slate-300 mb-1 block">Dòng xe / Model</label>
                  <input 
                    type="text" 
                    value={vehicleForm.model || ''}
                    onChange={e => setVehicleForm({ ...vehicleForm, model: e.target.value })}
                    placeholder="VD: Hino 500 FG 8T"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg outline-none focus:border-primary-500"
                  />
                </div>
                <div>
                  <label className="text-slate-600 dark:text-slate-300 mb-1 block">Trạng thái xe</label>
                  <select
                    value={vehicleForm.status || 'active'}
                    onChange={e => setVehicleForm({ ...vehicleForm, status: e.target.value as any })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg outline-none font-bold text-slate-800 dark:text-slate-100"
                  >
                    <option value="active">🟢 Hoạt động</option>
                    <option value="maintenance">🟠 Đang bảo dưỡng</option>
                    <option value="idle">🟡 Tạm dừng</option>
                    <option value="inactive">⚪ Ngưng dùng</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-600 dark:text-slate-300 mb-1 block">Tải trọng xe (tấn)</label>
                  <input 
                    type="number" 
                    step="0.5"
                    value={vehicleForm.tonnageTon || 8}
                    onChange={e => setVehicleForm({ ...vehicleForm, tonnageTon: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg outline-none focus:border-primary-500"
                  />
                </div>
                <div>
                  <label className="text-slate-600 dark:text-slate-300 mb-1 block">Định mức dầu (L/100km)</label>
                  <input 
                    type="number" 
                    step="0.5"
                    value={vehicleForm.fuelRateLitersPer100Km || 14.5}
                    onChange={e => setVehicleForm({ ...vehicleForm, fuelRateLitersPer100Km: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg outline-none focus:border-primary-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-600 dark:text-slate-300 mb-1 block">Số KM hiện tại (Odometer)</label>
                  <input 
                    type="number" 
                    value={vehicleForm.initialOdometerKm || 0}
                    onChange={e => setVehicleForm({ ...vehicleForm, initialOdometerKm: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg outline-none focus:border-primary-500 font-bold"
                  />
                </div>
                <div>
                  <label className="text-slate-600 dark:text-slate-300 mb-1 block">KM lần bảo dưỡng gần nhất</label>
                  <input 
                    type="number" 
                    value={vehicleForm.lastOilChangeKm || 0}
                    onChange={e => setVehicleForm({ ...vehicleForm, lastOilChangeKm: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg outline-none focus:border-primary-500 font-bold"
                  />
                </div>
              </div>

              {/* Legal & Expiry Dates */}
              <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3">
                <span className="text-[11px] font-black uppercase text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <ShieldCheck size={14} className="text-emerald-600" /> Hồ sơ pháp lý & thời hạn định kỳ
                </span>
                
                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="text-slate-600 dark:text-slate-400 mb-1 block text-[11px]">Hạn đăng kiểm *</label>
                    <input 
                      type="date" 
                      required
                      value={vehicleForm.registrationExpiryDate || ''}
                      onChange={e => setVehicleForm({ ...vehicleForm, registrationExpiryDate: e.target.value })}
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg outline-none focus:border-primary-500 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-slate-600 dark:text-slate-400 mb-1 block text-[11px]">Hạn bảo hiểm TNDS</label>
                    <input 
                      type="date" 
                      value={vehicleForm.insuranceExpiryDate || ''}
                      onChange={e => setVehicleForm({ ...vehicleForm, insuranceExpiryDate: e.target.value })}
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg outline-none focus:border-primary-500 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-slate-600 dark:text-slate-400 mb-1 block text-[11px]">Hạn phí đường bộ</label>
                    <input 
                      type="date" 
                      value={vehicleForm.roadFeeExpiryDate || ''}
                      onChange={e => setVehicleForm({ ...vehicleForm, roadFeeExpiryDate: e.target.value })}
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg outline-none focus:border-primary-500 text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Tires & Garage */}
              <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3">
                <span className="text-[11px] font-black uppercase text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <Disc size={14} className="text-sky-600" /> Quản lý lốp xe & Gara bảo dưỡng
                </span>

                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="text-slate-600 dark:text-slate-400 mb-1 block text-[11px]">KM thay vỏ lốp</label>
                    <input 
                      type="number" 
                      value={vehicleForm.tireChangeKm || ''}
                      onChange={e => setVehicleForm({ ...vehicleForm, tireChangeKm: Number(e.target.value) })}
                      placeholder="VD: 120000"
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg outline-none focus:border-primary-500 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-slate-600 dark:text-slate-400 mb-1 block text-[11px]">Ngày thay vỏ lốp</label>
                    <input 
                      type="date" 
                      value={vehicleForm.tireChangeDate || ''}
                      onChange={e => setVehicleForm({ ...vehicleForm, tireChangeDate: e.target.value })}
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg outline-none focus:border-primary-500 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-slate-600 dark:text-slate-400 mb-1 block text-[11px]">Gara ưu tiên</label>
                    <input 
                      type="text" 
                      value={vehicleForm.preferredGarage || ''}
                      onChange={e => setVehicleForm({ ...vehicleForm, preferredGarage: e.target.value })}
                      placeholder="VD: Hino Sóng Thần"
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg outline-none focus:border-primary-500 text-xs"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="text-slate-600 dark:text-slate-300 mb-1 block">Ghi chú phương tiện</label>
                <input 
                  type="text" 
                  value={vehicleForm.notes || ''}
                  onChange={e => setVehicleForm({ ...vehicleForm, notes: e.target.value })}
                  placeholder="VD: Xe chuyên chạy KCN Biên Hòa, bảo dưỡng chính hãng Hino Sóng Thần"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg outline-none focus:border-primary-500"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddVehicleOpen(false)}
                  className="px-4 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-primary-600 text-white font-bold hover:bg-primary-700 shadow-xs"
                >
                  {editingVehicle ? 'Lưu Thay Đổi' : 'Tạo Xe'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL 2: QUICK MAINTENANCE RECORD FORM                  */}
      {/* ======================================================== */}
      {quickMaintVehicle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in overflow-y-auto">
          <div 
            className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col my-auto"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-800 text-white">
              <h3 className="font-bold text-base flex items-center gap-2">
                <Wrench size={18} className="text-amber-400" />
                Ghi Nhận Bảo Dưỡng Thực Tế: {quickMaintVehicle.plate}
              </h3>
              <button onClick={() => setQuickMaintVehicle(null)} className="text-white hover:opacity-80">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleRecordMaintenance} className="p-6 space-y-4 text-xs font-semibold">
              <div>
                <label className="text-slate-600 dark:text-slate-300 mb-1 block">Loại hình / Cấp độ bảo dưỡng</label>
                <select
                  value={maintForm.type}
                  onChange={e => {
                    const val = e.target.value as any;
                    setMaintForm({ ...maintForm, type: val });
                  }}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg outline-none font-bold"
                >
                  <option value="oil_change">Cấp 1 - Thay nhớt máy & lọc dầu (5.000 km)</option>
                  <option value="level_2">Cấp 2 - Trung tu nhỏ (10.000 km)</option>
                  <option value="level_3">Cấp 3 - Trung tu lớn (20.000 km)</option>
                  <option value="level_4">Cấp 4 - Đại tu truyền động (40.000 km)</option>
                  <option value="level_5">Cấp 5 - Mốc lớn kiểm định kim phun (80.000 km)</option>
                  <option value="inspection">Đăng kiểm định kỳ</option>
                  <option value="tire">Thay vỏ / đảo lốp xe</option>
                  <option value="repair">Sửa chữa đột xuất</option>
                  <option value="other">Bảo dưỡng khác</option>
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-slate-700 dark:text-slate-200 font-bold block text-xs">
                      Số KM lúc làm (Odometer) *
                    </label>
                  </div>
                  <div className="relative flex items-center">
                    <input 
                      type="text" 
                      inputMode="numeric"
                      required
                      value={maintForm.odometerKm !== undefined && maintForm.odometerKm !== null ? maintForm.odometerKm.toLocaleString('vi-VN') : ''}
                      onChange={e => {
                        const raw = e.target.value.replace(/\D/g, '');
                        setMaintForm({ ...maintForm, odometerKm: raw ? parseInt(raw, 10) : 0 });
                      }}
                      placeholder="0"
                      className="w-full pl-3 pr-10 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl outline-none font-black text-sm text-slate-900 dark:text-slate-100 focus:border-primary-500 shadow-2xs"
                    />
                    <span className="absolute right-3 font-bold text-xs text-slate-400 pointer-events-none">
                      km
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-400 mt-1">
                    Odometer hiện tại của xe: <b className="text-slate-700 dark:text-slate-300 font-bold">{(fleetForecast.forecasts.find(f => f.vehicle.id === quickMaintVehicle.id)?.currentOdometerKm ?? quickMaintVehicle.initialOdometerKm).toLocaleString('vi-VN')} km</b>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-slate-700 dark:text-slate-200 font-bold block text-xs">
                      Chi phí thực tế (VNĐ) *
                    </label>
                    <span className="text-[11px] font-black text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950 px-2 py-0.5 rounded border border-emerald-300/60 dark:border-emerald-800 shadow-2xs">
                      {formatVndTextSummary(maintForm.costVnd)}
                    </span>
                  </div>

                  <div className="relative flex items-center">
                    <input 
                      type="text" 
                      inputMode="numeric"
                      value={maintForm.costVnd ? maintForm.costVnd.toLocaleString('vi-VN') : ''}
                      onChange={e => {
                        const raw = e.target.value.replace(/\D/g, '');
                        setMaintForm({ ...maintForm, costVnd: raw ? parseInt(raw, 10) : 0 });
                      }}
                      placeholder="0"
                      className="w-full pl-3 pr-10 py-2.5 bg-emerald-50/40 dark:bg-slate-800 border-2 border-emerald-500 rounded-xl outline-none font-black text-base text-emerald-700 dark:text-emerald-300 tracking-wider text-right shadow-2xs focus:ring-2 focus:ring-emerald-400/40"
                    />
                    <span className="absolute right-3 font-black text-xs text-emerald-600 dark:text-emerald-400 pointer-events-none bg-emerald-100 dark:bg-emerald-950 px-1 py-0.5 rounded">
                      VNĐ
                    </span>
                  </div>

                  {/* Chi tiết số tiền bằng chữ & Nút cộng nhanh */}
                  <div className="mt-1.5 p-2 bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/60 rounded-lg space-y-1">
                    <div className="flex items-start justify-between gap-1 text-[11px]">
                      <span className="text-slate-500 font-semibold shrink-0">Bằng chữ:</span>
                      <span className="font-bold text-emerald-800 dark:text-emerald-200 text-right">
                        {numberToVietnameseWords(maintForm.costVnd)}
                      </span>
                    </div>

                    <div className="flex items-center justify-end gap-1 pt-1 border-t border-emerald-200/50 dark:border-emerald-800/40">
                      <span className="text-[10px] text-slate-400 mr-1">Cộng nhanh:</span>
                      {[100000, 200000, 500000, 1000000].map(addVal => (
                        <button
                          key={addVal}
                          type="button"
                          onClick={() => setMaintForm(prev => ({ ...prev, costVnd: (prev.costVnd || 0) + addVal }))}
                          className="px-1.5 py-0.5 text-[10px] font-bold bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded border border-slate-200 dark:border-slate-700 hover:bg-emerald-100 hover:text-emerald-800 transition-colors shadow-2xs cursor-pointer"
                        >
                          +{addVal >= 1000000 ? `${addVal / 1000000}tr` : `${addVal / 1000}k`}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => setMaintForm(prev => ({ ...prev, costVnd: 0 }))}
                        className="px-1.5 py-0.5 text-[10px] font-medium text-slate-400 hover:text-rose-600 transition-colors ml-1 cursor-pointer"
                      >
                        Xóa
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-600 dark:text-slate-300 mb-1 block">Gara / Đơn vị thực hiện</label>
                  <input 
                    type="text" 
                    value={maintForm.performedBy}
                    onChange={e => setMaintForm({ ...maintForm, performedBy: e.target.value })}
                    placeholder="VD: Hino Sóng Thần / Gara Thành Đạt"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg outline-none"
                  />
                </div>
                <div>
                  <label className="text-slate-600 dark:text-slate-300 mb-1 block">Số hóa đơn / Biên lai thanh toán</label>
                  <input 
                    type="text" 
                    value={maintForm.invoiceNumber}
                    onChange={e => setMaintForm({ ...maintForm, invoiceNumber: e.target.value })}
                    placeholder="VD: HD-2026-8812"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg outline-none font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-600 dark:text-slate-300 mb-1 block">Nội dung công việc đã làm</label>
                <input 
                  type="text" 
                  value={maintForm.description}
                  onChange={e => setMaintForm({ ...maintForm, description: e.target.value })}
                  placeholder="VD: Thay nhớt động cơ Hino 15W40 + lọc dầu chính hãng"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg outline-none"
                />
              </div>

              <div>
                <label className="text-slate-600 dark:text-slate-300 mb-1 block">Chi tiết phụ tùng thay thế</label>
                <textarea 
                  rows={2}
                  value={maintForm.partsDetails}
                  onChange={e => setMaintForm({ ...maintForm, partsDetails: e.target.value })}
                  placeholder="VD: 15L dầu nhớt Besco 15W-40, 1 lọc nhớt Hino 15607-2190, 1 lọc nhiên liệu thô..."
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg outline-none text-xs"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setQuickMaintVehicle(null)}
                  className="px-4 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-primary-600 text-white font-bold hover:bg-primary-700 shadow-xs"
                >
                  Lưu & Cập Nhật Odometer Xe
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL 3: MAINTENANCE PROPOSAL TICKET (PRINT A4)          */}
      {/* ======================================================== */}
      <MaintenanceProposalModal
        forecast={proposalForecast}
        onClose={() => setProposalForecast(null)}
        onApproveAndRecord={f => handleOpenMaintenanceForForecast(f)}
      />

      {/* ======================================================== */}
      {/* MODAL 4: MANUFACTURER STANDARDS HANDBOOK                 */}
      {/* ======================================================== */}
      <ManufacturerHandbookModal
        isOpen={isHandbookOpen}
        onClose={() => setIsHandbookOpen(false)}
        defaultBrandKey={handbookBrand}
      />

      {/* ======================================================== */}
      {/* MODAL 5: DELETE SINGLE VEHICLE CONFIRMATION              */}
      {/* ======================================================== */}
      {deletingVehicle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
          <div 
            className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden p-6 space-y-4"
            onClick={e => e.stopPropagation()}
          >
            <div className="w-12 h-12 rounded-full bg-rose-100 dark:bg-rose-950/80 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto shadow-2xs">
              <Trash2 size={24} />
            </div>

            <div className="text-center space-y-1.5">
              <h3 className="text-base font-black text-slate-900 dark:text-slate-100">
                Xác Nhận Xóa Phương Tiện?
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Bạn có chắc chắn muốn xóa xe <b className="text-slate-900 dark:text-white font-mono">{deletingVehicle.plate}</b> ({deletingVehicle.driverName || 'Chưa gán tài xế'}) khỏi hệ thống?
              </p>
              <div className="p-2.5 bg-rose-50 dark:bg-rose-950/40 rounded-xl text-[11px] text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900 text-left mt-2">
                ⚠️ Dữ liệu xe này sẽ bị xóa vĩnh viễn khỏi cơ sở dữ liệu và <b>không bao giờ tự động hiện lại</b> khi tải lại trang. Các chuyến xe đã thực hiện trong quá khứ vẫn được giữ nguyên biển số lịch sử.
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeletingVehicle(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition-colors"
              >
                Hủy Bỏ
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteVehicle}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white transition-colors shadow-2xs"
              >
                Xác Nhận Xóa Xe
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL 6: CLEAR ALL SAMPLE DATA CONFIRMATION              */}
      {/* ======================================================== */}
      {isClearAllModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
          <div 
            className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden p-6 space-y-4"
            onClick={e => e.stopPropagation()}
          >
            <div className="w-12 h-12 rounded-full bg-rose-100 dark:bg-rose-950/80 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto shadow-2xs">
              <AlertOctagon size={24} />
            </div>

            <div className="text-center space-y-1.5">
              <h3 className="text-base font-black text-slate-900 dark:text-slate-100">
                Xóa Toàn Bộ Dữ Liệu Xe Mẫu?
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Thao tác này sẽ xóa sạch tất cả <b>{vehicles.length} xe</b> hiện có để bạn bắt đầu tự tạo danh sách xe thực tế của doanh nghiệp mình.
              </p>
              <div className="p-2.5 bg-amber-50 dark:bg-amber-950/40 rounded-xl text-[11px] text-amber-800 dark:text-amber-200 border border-amber-200 dark:border-amber-900 text-left mt-2">
                🔒 Sau khi xóa trắng, hệ thống sẽ lưu trạng thái trống vào Firestore và <b>sẽ không bao giờ tự động nạp lại xe mẫu</b> nữa. Mọi xe bạn thêm mới sau này sẽ được lưu giữ cố định.
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsClearAllModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition-colors"
              >
                Giữ Lại
              </button>
              <button
                type="button"
                onClick={handleClearAllSampleVehicles}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white transition-colors shadow-2xs"
              >
                Xóa Trắng Tất Cả Data Mẫu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL 7: RESTORE SAMPLE DATA CONFIRMATION                */}
      {/* ======================================================== */}
      {isRestoreModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
          <div 
            className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden p-6 space-y-4"
            onClick={e => e.stopPropagation()}
          >
            <div className="w-12 h-12 rounded-full bg-amber-100 dark:bg-amber-950/80 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto shadow-2xs">
              <RotateCcw size={24} />
            </div>

            <div className="text-center space-y-1.5">
              <h3 className="text-base font-black text-slate-900 dark:text-slate-100">
                Khôi Phục Dữ Liệu Xe Mẫu?
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Nạp lại 7 xe mẫu chuẩn (Hino, Isuzu, Hyundai, Thaco) có sẵn các mốc bảo dưỡng định mức phục vụ trải nghiệm hệ thống.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsRestoreModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition-colors"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleRestoreSampleVehicles}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white transition-colors shadow-2xs"
              >
                Xác Nhận Khôi Phục
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL 8: PROACTIVE ALERT DRAWER (CHUÔNG THÔNG BÁO COO)  */}
      {/* ======================================================== */}
      <ProactiveAlertModal
        isOpen={isProactiveAlertOpen}
        onClose={() => setIsProactiveAlertOpen(false)}
        vehicles={vehicles}
        forecasts={fleetForecast.forecasts}
        onSelectVehicleForSearch={(plate: string) => {
          setForecastSearch(plate);
          setActiveTab('forecast');
          setForecastViewMode('table');
        }}
        onOpenMaintenanceModal={(forecast) => handleOpenMaintenanceForForecast(forecast)}
      />

      {/* ======================================================== */}
      {/* MODAL 9: PRE-TRIP VEHICLE INSPECTION SHEET (A4 CHECKLIST)*/}
      {/* ======================================================== */}
      <VehiclePreTripInspectionModal
        isOpen={isPreTripInspectionOpen}
        onClose={() => setIsPreTripInspectionOpen(false)}
        vehicles={vehicles}
        initialSelectedPlate={inspectionTargetPlate}
      />
    </div>
  );
}
