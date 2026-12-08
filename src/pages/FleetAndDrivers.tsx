import React, { useState, useMemo } from 'react';
import { Driver, Vehicle, Trip, Customer, ExternalCarrier } from '../types';
import { 
  Users, Truck, Plus, Search, Edit2, Trash2, Phone, 
  CreditCard, CheckCircle2, XCircle, AlertTriangle, ShieldCheck, 
  Calendar, Fuel, Wrench, ChevronRight, X, UserCheck, UserX,
  FileSpreadsheet, Filter, Check, Eye, ShieldAlert, Building2, Star, ExternalLink
} from 'lucide-react';
import toast from 'react-hot-toast';
import { calculateDriverKms } from '../utils/distance';
import { evaluateVehicleLegal, getUrgencyBadgeStyle, calculateFleetLegalSummary } from '../utils/vehicleLegalExpiryUtils';
import VehicleLegalAlertModal from '../components/VehicleLegalAlertModal';
import { getVehicleDisplayGroup } from '../utils/truckTonnageUtils';
import { calculateFleetMaintenanceForecast } from '../utils/maintenanceForecast';
import { getLocalDateString } from '../utils/date';

interface Props {
  drivers: Driver[];
  setDrivers: React.Dispatch<React.SetStateAction<Driver[]>>;
  vehicles: Vehicle[];
  setVehicles: React.Dispatch<React.SetStateAction<Vehicle[]>>;
  trips: Trip[];
  customers: Customer[];
  externalCarriers?: ExternalCarrier[];
  setExternalCarriers?: React.Dispatch<React.SetStateAction<ExternalCarrier[]>>;
  onNavigateToTab?: (tab: string) => void;
}

export default function FleetAndDrivers({
  drivers = [],
  setDrivers,
  vehicles = [],
  setVehicles,
  trips = [],
  customers = [],
  externalCarriers = [],
  setExternalCarriers,
  onNavigateToTab
}: Props) {
  const [activeTab, setActiveTab] = useState<'drivers' | 'vehicles' | 'external'>('drivers');
  const [isLegalModalOpen, setIsLegalModalOpen] = useState(false);

  // Legal expiry summary for fleet vehicles
  const legalSummary = useMemo(() => calculateFleetLegalSummary(vehicles), [vehicles]);

  // Filter & Search states
  const [driverSearch, setDriverSearch] = useState('');
  const [driverStatusFilter, setDriverStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  
  const [vehicleSearch, setVehicleSearch] = useState('');
  const [vehicleStatusFilter, setVehicleStatusFilter] = useState<'all' | 'active' | 'maintenance' | 'inactive'>('all');

  // Modal states for Drivers
  const [isDriverModalOpen, setIsDriverModalOpen] = useState(false);
  const [editingDriver, setEditingDriver] = useState<Driver | null>(null);
  const [driverFormData, setDriverFormData] = useState<Partial<Driver>>({
    name: '',
    phone: '',
    licenseNumber: '',
    defaultVehiclePlate: '',
    status: 'active',
    notes: ''
  });
  const [deletingDriverConfirm, setDeletingDriverConfirm] = useState<Driver | null>(null);

  // Modal states for Vehicles
  const [isVehicleModalOpen, setIsVehicleModalOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [vehicleFormData, setVehicleFormData] = useState<Partial<Vehicle>>({
    plate: '',
    brand: 'Isuzu',
    model: '',
    tonnageTon: 8,
    vehicleCategory: 'truck',
    initialOdometerKm: 0,
    lastOilChangeKm: 0,
    fuelRateLitersPer100Km: 15,
    registrationExpiryDate: getLocalDateString(new Date(Date.now() + 180 * 86400000)),
    insuranceExpiryDate: '',
    status: 'active',
    notes: ''
  });
  const [vehicleCategoryFilter, setVehicleCategoryFilter] = useState<'all' | 'truck' | 'container' | 'passenger'>('all');
  const [deletingVehicleConfirm, setDeletingVehicleConfirm] = useState<Vehicle | null>(null);

  // External satellite carriers state & modals
  const [extSearch, setExtSearch] = useState('');
  const [extTypeFilter, setExtTypeFilter] = useState<'all' | 'partner_fleet' | 'broker' | 'app'>('all');
  const [isExtModalOpen, setIsExtModalOpen] = useState(false);
  const [editingExtCarrier, setEditingExtCarrier] = useState<ExternalCarrier | null>(null);
  const [deletingExtConfirm, setDeletingExtConfirm] = useState<ExternalCarrier | null>(null);
  const [extForm, setExtForm] = useState<Partial<ExternalCarrier>>({
    name: '',
    carrierType: 'partner_fleet',
    contactName: '',
    phone: '',
    zaloPhone: '',
    minTonnageTon: 1,
    maxTonnageTon: 5,
    vehicleTypes: ['Xe tải 2.5T', 'Xe tải 5T'],
    routesCovered: '',
    referenceRateNote: '',
    portalUrl: '',
    rating: 5,
    isFavorite: true,
    status: 'active',
    notes: ''
  });
  const [extVehicleTypesText, setExtVehicleTypesText] = useState('Xe tải 2.5T, Xe tải 5T');

  const currentOdoMap = useMemo(() => {
    const forecast = calculateFleetMaintenanceForecast(vehicles, trips, customers, []);
    const map = new Map<string, number>();
    forecast.forecasts.forEach(f => map.set(f.vehicle.id, f.currentOdometerKm));
    return map;
  }, [vehicles, trips, customers]);

  // Stats calculation
  const driverKmsMap = useMemo(() => {
    return calculateDriverKms(trips, customers);
  }, [trips, customers]);

  const driverTripsMap = useMemo(() => {
    const map: Record<string, number> = {};
    trips.forEach(t => {
      const dName = t.driver || 'Chưa xếp xe';
      map[dName] = (map[dName] || 0) + 1;
    });
    return map;
  }, [trips]);

  // Filtered Drivers
  const filteredDrivers = useMemo(() => {
    return drivers.filter(d => {
      if (driverStatusFilter !== 'all' && d.status !== driverStatusFilter) return false;
      if (driverSearch.trim()) {
        const query = driverSearch.toLowerCase();
        const matchName = d.name.toLowerCase().includes(query);
        const matchPhone = (d.phone || '').toLowerCase().includes(query);
        const matchPlate = (d.defaultVehiclePlate || '').toLowerCase().includes(query);
        const matchNotes = (d.notes || '').toLowerCase().includes(query);
        if (!matchName && !matchPhone && !matchPlate && !matchNotes) return false;
      }
      return true;
    });
  }, [drivers, driverStatusFilter, driverSearch]);

  // Filtered Vehicles (Sắp xếp theo ngày hết hạn: càng gần sẽ càng lên đầu)
  const filteredVehicles = useMemo(() => {
    const list = vehicles.filter(v => {
      if (vehicleCategoryFilter !== 'all') {
        const cat = v.vehicleCategory || 'truck';
        if (cat !== vehicleCategoryFilter) return false;
      }
      if (vehicleStatusFilter !== 'all' && v.status !== vehicleStatusFilter) return false;
      if (vehicleSearch.trim()) {
        const query = vehicleSearch.toLowerCase();
        const matchPlate = v.plate.toLowerCase().includes(query);
        const matchBrand = v.brand.toLowerCase().includes(query);
        const matchModel = (v.model || '').toLowerCase().includes(query);
        if (!matchPlate && !matchBrand && !matchModel) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      const timeA = a.registrationExpiryDate ? new Date(a.registrationExpiryDate).getTime() : Infinity;
      const timeB = b.registrationExpiryDate ? new Date(b.registrationExpiryDate).getTime() : Infinity;
      return timeA - timeB;
    });
  }, [vehicles, vehicleCategoryFilter, vehicleStatusFilter, vehicleSearch]);

  // Handlers for Driver
  const handleOpenAddDriver = () => {
    setEditingDriver(null);
    setDriverFormData({
      name: '',
      phone: '',
      licenseNumber: '',
      defaultVehiclePlate: '',
      status: 'active',
      notes: ''
    });
    setIsDriverModalOpen(true);
  };

  const handleOpenEditDriver = (driver: Driver) => {
    setEditingDriver(driver);
    setDriverFormData({
      name: driver.name,
      phone: driver.phone || '',
      licenseNumber: driver.licenseNumber || '',
      defaultVehiclePlate: driver.defaultVehiclePlate || '',
      status: driver.status,
      notes: driver.notes || ''
    });
    setIsDriverModalOpen(true);
  };

  const handleSaveDriver = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = (driverFormData.name || '').trim();
    if (!trimmedName) {
      toast.error('Vui lòng nhập họ và tên tài xế!');
      return;
    }

    if (editingDriver) {
      // Update existing driver
      setDrivers(prev => prev.map(d => d.id === editingDriver.id ? {
        ...d,
        name: trimmedName,
        phone: driverFormData.phone?.trim() || undefined,
        licenseNumber: driverFormData.licenseNumber?.trim() || undefined,
        defaultVehiclePlate: driverFormData.defaultVehiclePlate?.trim() || undefined,
        status: driverFormData.status || 'active',
        notes: driverFormData.notes?.trim() || undefined
      } : d));
      toast.success(`Đã cập nhật thông tin tài xế ${trimmedName}`);
    } else {
      // Add new driver
      const newDriver: Driver = {
        id: `driver-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        name: trimmedName,
        phone: driverFormData.phone?.trim() || undefined,
        licenseNumber: driverFormData.licenseNumber?.trim() || undefined,
        defaultVehiclePlate: driverFormData.defaultVehiclePlate?.trim() || undefined,
        status: driverFormData.status || 'active',
        joinedDate: getLocalDateString(),
        notes: driverFormData.notes?.trim() || undefined
      };
      setDrivers(prev => [...prev, newDriver]);
      toast.success(`Đã thêm tài xế mới: ${trimmedName}`);
    }

    setIsDriverModalOpen(false);
  };

  const handleToggleDriverStatus = (driver: Driver) => {
    const nextStatus = driver.status === 'active' ? 'inactive' : 'active';
    setDrivers(prev => prev.map(d => d.id === driver.id ? { ...d, status: nextStatus } : d));
    toast.success(
      nextStatus === 'active' 
        ? `Đã kích hoạt lại tài xế ${driver.name}` 
        : `Đã chuyển tài xế ${driver.name} sang trạng thái Ngưng hợp tác (lịch sử cũ được giữ nguyên)`
    );
  };

  const handleConfirmDeleteDriver = () => {
    if (!deletingDriverConfirm) return;
    const driverName = deletingDriverConfirm.name;
    // Set to inactive (soft delete) to protect past history
    setDrivers(prev => prev.map(d => d.id === deletingDriverConfirm.id ? { ...d, status: 'inactive' } : d));
    toast.success(`Đã ngừng hợp tác tài xế ${driverName}. Toàn bộ các chuyến xe trước đây vẫn được lưu trữ nguyên vẹn!`);
    setDeletingDriverConfirm(null);
  };

  // Handlers for Vehicle
  const handleOpenAddVehicle = () => {
    setEditingVehicle(null);
    setVehicleFormData({
      plate: '',
      brand: 'Isuzu',
      model: '',
      tonnageTon: 8,
      vehicleCategory: 'truck',
      initialOdometerKm: 0,
      lastOilChangeKm: 0,
      fuelRateLitersPer100Km: 15,
      registrationExpiryDate: getLocalDateString(new Date(Date.now() + 180 * 86400000)),
      insuranceExpiryDate: '',
      roadFeeExpiryDate: '',
      tireChangeKm: undefined,
      tireChangeDate: '',
      preferredGarage: '',
      status: 'active',
      notes: ''
    });
    setIsVehicleModalOpen(true);
  };

  const handleOpenEditVehicle = (v: Vehicle) => {
    setEditingVehicle(v);
    const displayOdo = currentOdoMap.get(v.id) ?? (v.initialOdometerKm || 0);
    setVehicleFormData({
      plate: v.plate,
      brand: v.brand,
      model: v.model || '',
      tonnageTon: v.tonnageTon,
      vehicleCategory: v.vehicleCategory || 'truck',
      initialOdometerKm: displayOdo,
      lastOilChangeKm: v.lastOilChangeKm || 0,
      fuelRateLitersPer100Km: v.fuelRateLitersPer100Km || 15,
      registrationExpiryDate: v.registrationExpiryDate,
      insuranceExpiryDate: v.insuranceExpiryDate || '',
      roadFeeExpiryDate: v.roadFeeExpiryDate || '',
      tireChangeKm: v.tireChangeKm,
      tireChangeDate: v.tireChangeDate || '',
      preferredGarage: v.preferredGarage || '',
      status: v.status,
      notes: v.notes || ''
    });
    setIsVehicleModalOpen(true);
  };

  const handleSaveVehicle = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedPlate = (vehicleFormData.plate || '').trim().toUpperCase();
    if (!trimmedPlate) {
      toast.error('Vui lòng nhập biển số xe!');
      return;
    }

    const enteredOdo = Math.max(0, Math.round(Number(vehicleFormData.initialOdometerKm) || 0));
    const nowIso = new Date().toISOString();

    if (editingVehicle) {
      const prevDisplayOdo = currentOdoMap.get(editingVehicle.id) ?? (editingVehicle.initialOdometerKm || 0);
      const odoChanged = enteredOdo !== prevDisplayOdo || !editingVehicle.odometerUpdatedAt;

      setVehicles(prev => prev.map(v => v.id === editingVehicle.id ? {
        ...v,
        plate: trimmedPlate,
        brand: vehicleFormData.brand || 'Khác',
        model: vehicleFormData.model?.trim() || '',
        tonnageTon: Number(vehicleFormData.tonnageTon) || 8,
        vehicleCategory: vehicleFormData.vehicleCategory || v.vehicleCategory || 'truck',
        initialOdometerKm: odoChanged ? enteredOdo : v.initialOdometerKm,
        odometerUpdatedAt: odoChanged ? nowIso : v.odometerUpdatedAt,
        lastOilChangeKm: Number(vehicleFormData.lastOilChangeKm) || 0,
        fuelRateLitersPer100Km: Number(vehicleFormData.fuelRateLitersPer100Km) || 15,
        registrationExpiryDate: vehicleFormData.registrationExpiryDate || '',
        insuranceExpiryDate: vehicleFormData.insuranceExpiryDate || '',
        roadFeeExpiryDate: vehicleFormData.roadFeeExpiryDate || '',
        tireChangeKm: vehicleFormData.tireChangeKm ? Number(vehicleFormData.tireChangeKm) : undefined,
        tireChangeDate: vehicleFormData.tireChangeDate || '',
        preferredGarage: vehicleFormData.preferredGarage || '',
        status: vehicleFormData.status || 'active',
        notes: vehicleFormData.notes?.trim() || ''
      } : v));
      toast.success(`Đã cập nhật xe ${trimmedPlate}`);
    } else {
      const newV: Vehicle = {
        id: `veh-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        plate: trimmedPlate,
        brand: vehicleFormData.brand || 'Khác',
        model: vehicleFormData.model?.trim() || '',
        tonnageTon: Number(vehicleFormData.tonnageTon) || 8,
        vehicleCategory: vehicleFormData.vehicleCategory || 'truck',
        initialOdometerKm: enteredOdo,
        odometerUpdatedAt: nowIso,
        lastOilChangeKm: Number(vehicleFormData.lastOilChangeKm) || 0,
        oilChangeIntervalKm: 7000,
        registrationExpiryDate: vehicleFormData.registrationExpiryDate || '',
        insuranceExpiryDate: vehicleFormData.insuranceExpiryDate || '',
        roadFeeExpiryDate: vehicleFormData.roadFeeExpiryDate || '',
        tireChangeKm: vehicleFormData.tireChangeKm ? Number(vehicleFormData.tireChangeKm) : undefined,
        tireChangeDate: vehicleFormData.tireChangeDate || '',
        preferredGarage: vehicleFormData.preferredGarage || '',
        fuelRateLitersPer100Km: Number(vehicleFormData.fuelRateLitersPer100Km) || 15,
        status: vehicleFormData.status || 'active',
        notes: vehicleFormData.notes?.trim() || ''
      };
      setVehicles(prev => [...prev, newV]);
      toast.success(`Đã thêm xe mới: ${trimmedPlate}`);
    }

    setIsVehicleModalOpen(false);
  };

  const handleConfirmDeleteVehicle = () => {
    if (!deletingVehicleConfirm) return;
    setVehicles(prev => prev.filter(v => v.id !== deletingVehicleConfirm.id));
    toast.success(`Đã xóa xe ${deletingVehicleConfirm.plate} khỏi danh sách`);
    setDeletingVehicleConfirm(null);
  };

  // Filtered External Carriers
  const filteredExternalCarriers = useMemo(() => {
    const q = extSearch.trim().toLowerCase();
    return (externalCarriers || []).filter(c => {
      if (extTypeFilter !== 'all' && c.carrierType !== extTypeFilter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        (c.contactName || '').toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        (c.routesCovered || '').toLowerCase().includes(q) ||
        (c.vehicleTypes || []).some(v => v.toLowerCase().includes(q))
      );
    }).sort((a, b) => Number(Boolean(b.isFavorite)) - Number(Boolean(a.isFavorite)));
  }, [externalCarriers, extSearch, extTypeFilter]);

  const handleOpenAddExtCarrier = () => {
    setEditingExtCarrier(null);
    setExtForm({
      name: '',
      carrierType: 'partner_fleet',
      contactName: '',
      phone: '',
      zaloPhone: '',
      minTonnageTon: 1,
      maxTonnageTon: 5,
      vehicleTypes: ['Xe tải 2.5T', 'Xe tải 5T'],
      routesCovered: '',
      referenceRateNote: '',
      portalUrl: '',
      rating: 5,
      isFavorite: true,
      status: 'active',
      notes: ''
    });
    setExtVehicleTypesText('Xe tải 2.5T, Xe tải 5T');
    setIsExtModalOpen(true);
  };

  const handleOpenEditExtCarrier = (carrier: ExternalCarrier) => {
    setEditingExtCarrier(carrier);
    setExtForm({ ...carrier });
    setExtVehicleTypesText((carrier.vehicleTypes || []).join(', '));
    setIsExtModalOpen(true);
  };

  const handleSaveExtCarrier = (e: React.FormEvent) => {
    e.preventDefault();
    if (!setExternalCarriers) return;
    const trimmedName = (extForm.name || '').trim();
    const trimmedPhone = (extForm.phone || '').trim();
    if (!trimmedName || !trimmedPhone) {
      toast.error('Vui lòng nhập Tên nhà xe / Chành và Số điện thoại liên hệ!');
      return;
    }

    const parsedVehicleTypes = extVehicleTypesText
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);

    if (editingExtCarrier) {
      setExternalCarriers(prev =>
        prev.map(c =>
          c.id === editingExtCarrier.id
            ? {
                ...c,
                name: trimmedName,
                carrierType: extForm.carrierType || 'partner_fleet',
                contactName: extForm.contactName?.trim() || undefined,
                phone: trimmedPhone,
                zaloPhone: extForm.zaloPhone?.trim() || trimmedPhone,
                minTonnageTon: Number(extForm.minTonnageTon) || 0.5,
                maxTonnageTon: Number(extForm.maxTonnageTon) || 15,
                vehicleTypes: parsedVehicleTypes,
                routesCovered: extForm.routesCovered?.trim() || undefined,
                referenceRateNote: extForm.referenceRateNote?.trim() || undefined,
                portalUrl: extForm.portalUrl?.trim() || undefined,
                rating: Number(extForm.rating) || 5,
                isFavorite: Boolean(extForm.isFavorite),
                status: extForm.status || 'active',
                notes: extForm.notes?.trim() || undefined
              }
            : c
        )
      );
      toast.success(`Đã cập nhật đối tác ${trimmedName}`);
    } else {
      const created: ExternalCarrier = {
        id: `ext-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: trimmedName,
        carrierType: extForm.carrierType || 'partner_fleet',
        contactName: extForm.contactName?.trim() || undefined,
        phone: trimmedPhone,
        zaloPhone: extForm.zaloPhone?.trim() || trimmedPhone,
        minTonnageTon: Number(extForm.minTonnageTon) || 0.5,
        maxTonnageTon: Number(extForm.maxTonnageTon) || 15,
        vehicleTypes: parsedVehicleTypes,
        routesCovered: extForm.routesCovered?.trim() || undefined,
        referenceRateNote: extForm.referenceRateNote?.trim() || undefined,
        portalUrl: extForm.portalUrl?.trim() || undefined,
        rating: Number(extForm.rating) || 5,
        isFavorite: Boolean(extForm.isFavorite),
        status: extForm.status || 'active',
        notes: extForm.notes?.trim() || undefined,
        createdAt: new Date().toISOString()
      };
      setExternalCarriers(prev => [created, ...prev]);
      toast.success(`Đã thêm Nhà xe vệ tinh: ${trimmedName}`);
    }
    setIsExtModalOpen(false);
  };

  const handleToggleExtFavorite = (carrier: ExternalCarrier) => {
    if (!setExternalCarriers) return;
    setExternalCarriers(prev =>
      prev.map(c => (c.id === carrier.id ? { ...c, isFavorite: !c.isFavorite } : c))
    );
  };

  const handleConfirmDeleteExtCarrier = () => {
    if (!deletingExtConfirm || !setExternalCarriers) return;
    setExternalCarriers(prev => prev.filter(c => c.id !== deletingExtConfirm.id));
    toast.success(`Đã xóa ${deletingExtConfirm.name} khỏi Danh bạ nhà xe vệ tinh`);
    setDeletingExtConfirm(null);
  };

  return (
    <div className="space-y-4">
      {/* HEADER & TOP STATS CARDS (PASTEL STYLE) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {/* Total Drivers */}
        <div className="bg-emerald-50/70 dark:bg-emerald-950/40 p-3.5 rounded-2xl border border-emerald-200/90 dark:border-emerald-800/80 shadow-2xs flex items-center justify-between">
          <div>
            <span className="text-[10px] font-black uppercase text-emerald-800 dark:text-emerald-300 tracking-wider">Tổng Tài Xế</span>
            <div className="text-xl sm:text-2xl font-black text-emerald-950 dark:text-white font-mono mt-0.5">
              {drivers.length}
            </div>
          </div>
          <div className="w-9 h-9 rounded-full bg-emerald-100 dark:bg-emerald-900/80 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shadow-2xs">
            <Users size={18} />
          </div>
        </div>

        {/* Active Drivers */}
        <div className="bg-sky-50/70 dark:bg-sky-950/40 p-3.5 rounded-2xl border border-sky-200/90 dark:border-sky-800/80 shadow-2xs flex items-center justify-between">
          <div>
            <span className="text-[10px] font-black uppercase text-sky-800 dark:text-sky-300 tracking-wider">Đang Hoạt Động</span>
            <div className="text-xl sm:text-2xl font-black text-sky-950 dark:text-white font-mono mt-0.5">
              {drivers.filter(d => d.status === 'active').length}
            </div>
          </div>
          <div className="w-9 h-9 rounded-full bg-sky-100 dark:bg-sky-900/80 text-sky-700 dark:text-sky-300 flex items-center justify-center shadow-2xs">
            <UserCheck size={18} />
          </div>
        </div>

        {/* Inactive Drivers */}
        <div className="bg-slate-50 dark:bg-slate-800/60 p-3.5 rounded-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-2xs flex items-center justify-between">
          <div>
            <span className="text-[10px] font-black uppercase text-slate-600 dark:text-slate-300 tracking-wider">Ngưng Hợp Tác</span>
            <div className="text-xl sm:text-2xl font-black text-slate-800 dark:text-slate-200 font-mono mt-0.5">
              {drivers.filter(d => d.status === 'inactive').length}
            </div>
          </div>
          <div className="w-9 h-9 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center shadow-2xs">
            <UserX size={18} />
          </div>
        </div>

        {/* Total Vehicles */}
        <div className="bg-amber-50/70 dark:bg-amber-950/40 p-3.5 rounded-2xl border border-amber-200/90 dark:border-amber-800/80 shadow-2xs flex items-center justify-between">
          <div>
            <span className="text-[10px] font-black uppercase text-amber-800 dark:text-amber-300 tracking-wider">Đội Xe Vận Tải</span>
            <div className="text-xl sm:text-2xl font-black text-amber-950 dark:text-white font-mono mt-0.5">
              {vehicles.length} xe
            </div>
          </div>
          <div className="w-9 h-9 rounded-full bg-amber-100 dark:bg-amber-900/80 text-amber-700 dark:text-amber-300 flex items-center justify-center shadow-2xs">
            <Truck size={18} />
          </div>
        </div>
      </div>

      {/* 3-TAB SEGMENTED BAR */}
      <div className="flex items-center justify-between flex-wrap gap-3 bg-white dark:bg-slate-900 p-2 sm:p-2.5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs">
        <div className="flex items-center flex-wrap gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
          <button
            onClick={() => setActiveTab('drivers')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'drivers'
                ? 'bg-white dark:bg-slate-700 text-sky-700 dark:text-sky-300 shadow-2xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Users size={15} />
            <span>DANH SÁCH TÀI XẾ</span>
            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-sky-100 dark:bg-sky-900 text-sky-800 dark:text-sky-200 font-mono">
              {drivers.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('vehicles')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'vehicles'
                ? 'bg-white dark:bg-slate-700 text-amber-700 dark:text-amber-300 shadow-2xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Truck size={15} />
            <span>DANH SÁCH ĐỘI XE</span>
            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-amber-100 dark:bg-amber-900 text-amber-800 dark:text-amber-200 font-mono">
              {vehicles.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('external')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'external'
                ? 'bg-white dark:bg-slate-700 text-emerald-700 dark:text-emerald-300 shadow-2xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Building2 size={15} />
            <span>NHÀ XE VỆ TINH</span>
            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-emerald-100 dark:bg-emerald-900 text-emerald-800 dark:text-emerald-200 font-mono tabular-nums">
              {externalCarriers.length}
            </span>
          </button>
        </div>

        {/* Action Button & Cross-Link */}
        <div className="flex items-center gap-2 flex-wrap">
          {onNavigateToTab && (
            <button
              type="button"
              onClick={() => onNavigateToTab('fleet-maintenance')}
              className="px-3 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Chuyển sang Dự báo bảo trì & hạn đăng kiểm đội xe"
            >
              <Wrench size={14} className="text-amber-600 dark:text-amber-400" />
              <span>Dự Báo & Bảo Trì Xe</span>
              <ChevronRight size={14} className="text-slate-400" />
            </button>
          )}
          {activeTab === 'drivers' ? (
            <button
              onClick={handleOpenAddDriver}
              className="px-3.5 py-2 bg-primary-600 hover:bg-primary-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
            >
              <Plus size={15} />
              <span>THÊM TÀI XẾ MỚI</span>
            </button>
          ) : activeTab === 'vehicles' ? (
            <button
              onClick={handleOpenAddVehicle}
              className="px-3.5 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
            >
              <Plus size={15} />
              <span>THÊM XE MỚI</span>
            </button>
          ) : (
            <button
              onClick={handleOpenAddExtCarrier}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
            >
              <Plus size={15} />
              <span>THÊM NHÀ XE VỆ TINH</span>
            </button>
          )}
        </div>
      </div>

      {/* TAB 1: DANH SÁCH TÀI XẾ */}
      {activeTab === 'drivers' && (
        <div className="space-y-3">
          {/* Search & Filter Bar */}
          <div className="bg-white dark:bg-slate-900 p-3.5 rounded-2xl shadow-2xs border border-slate-200/90 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex-1 min-w-[220px] relative">
              <Search size={14} className="absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Tìm tên tài xế, số điện thoại, ghi chú..."
                value={driverSearch}
                onChange={e => setDriverSearch(e.target.value)}
                className="w-full pl-9 pr-3.5 py-1.5 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-xl text-xs outline-none focus:border-sky-500 transition-colors"
              />
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold text-slate-500 uppercase">Trạng thái:</span>
              <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold">
                <button
                  onClick={() => setDriverStatusFilter('all')}
                  className={`px-2.5 py-1 rounded-md text-[11px] transition-all cursor-pointer ${
                    driverStatusFilter === 'all'
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white font-bold shadow-2xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Tất cả ({drivers.length})
                </button>
                <button
                  onClick={() => setDriverStatusFilter('active')}
                  className={`px-2.5 py-1 rounded-md text-[11px] transition-all cursor-pointer ${
                    driverStatusFilter === 'active'
                      ? 'bg-white dark:bg-slate-700 text-emerald-700 dark:text-emerald-300 font-bold shadow-2xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Đang hoạt động ({drivers.filter(d => d.status === 'active').length})
                </button>
                <button
                  onClick={() => setDriverStatusFilter('inactive')}
                  className={`px-2.5 py-1 rounded-md text-[11px] transition-all cursor-pointer ${
                    driverStatusFilter === 'inactive'
                      ? 'bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold shadow-2xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Ngưng hợp tác ({drivers.filter(d => d.status === 'inactive').length})
                </button>
              </div>
            </div>
          </div>

          {/* Drivers Table */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xs border border-slate-200/90 dark:border-slate-800 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead className="bg-slate-50/90 dark:bg-slate-800/80 border-b border-slate-200/90 dark:border-slate-700 text-slate-700 dark:text-slate-300">
                  <tr>
                    <th className="px-3.5 py-3 font-black text-[11px] uppercase tracking-wider w-12 text-center">STT</th>
                    <th className="px-3.5 py-3 font-black text-[11px] uppercase tracking-wider">Họ & Tên Tài Xế</th>
                    <th className="px-3.5 py-3 font-black text-[11px] uppercase tracking-wider">Số Điện Thoại</th>
                    <th className="px-3.5 py-3 font-black text-[11px] uppercase tracking-wider">Bằng Lái</th>
                    <th className="px-3.5 py-3 font-black text-[11px] uppercase tracking-wider">Xe Hay Phụ Trách</th>
                    <th className="px-3.5 py-3 font-black text-[11px] uppercase tracking-wider text-center">Tổng Chuyến</th>
                    <th className="px-3.5 py-3 font-black text-[11px] uppercase tracking-wider text-right">Tổng KM Lũy Kế</th>
                    <th className="px-3.5 py-3 font-black text-[11px] uppercase tracking-wider text-center">Trạng Thái</th>
                    <th className="px-3.5 py-3 font-black text-[11px] uppercase tracking-wider text-right">Thao Tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredDrivers.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-8 text-center text-slate-400">
                        Không tìm thấy tài xế nào phù hợp với bộ lọc.
                      </td>
                    </tr>
                  ) : (
                    filteredDrivers.map((driver, index) => {
                      const totalTrips = driverTripsMap[driver.name] || 0;
                      const totalKm = driverKmsMap[driver.name] || 0;
                      const isActive = driver.status === 'active';

                      return (
                        <tr 
                          key={driver.id} 
                          className={`hover:bg-slate-50/80 dark:hover:bg-slate-800/60 transition-colors ${!isActive ? 'opacity-70 bg-slate-50/40 dark:bg-slate-900/40' : ''}`}
                        >
                          <td className="px-3.5 py-2.5 text-center text-slate-400 font-mono">
                            {index + 1}
                          </td>

                          <td className="px-3.5 py-2.5">
                            <div className="flex items-center gap-2">
                              <div className={`w-7 h-7 rounded-full flex items-center justify-center font-black text-xs shrink-0 ${
                                isActive 
                                  ? 'bg-sky-100 text-sky-800 dark:bg-sky-900/80 dark:text-sky-200' 
                                  : 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                              }`}>
                                {driver.name.charAt(0)}
                              </div>
                              <div>
                                <div className="font-black text-slate-900 dark:text-white text-xs">
                                  {driver.name}
                                </div>
                                {driver.notes && (
                                  <div className="text-[10px] text-slate-500 truncate max-w-xs">
                                    {driver.notes}
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>

                          <td className="px-3.5 py-2.5">
                            {driver.phone ? (
                              <a 
                                href={`tel:${driver.phone}`} 
                                className="inline-flex items-center gap-1 text-slate-700 dark:text-slate-300 hover:text-sky-600 font-mono"
                              >
                                <Phone size={12} className="text-slate-400" />
                                <span>{driver.phone}</span>
                              </a>
                            ) : (
                              <span className="text-slate-400">-</span>
                            )}
                          </td>

                          <td className="px-3.5 py-2.5">
                            {driver.licenseNumber ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-mono text-[11px]">
                                <CreditCard size={11} className="text-slate-400" />
                                <span>{driver.licenseNumber}</span>
                              </span>
                            ) : (
                              <span className="text-slate-400">-</span>
                            )}
                          </td>

                          <td className="px-3.5 py-2.5">
                            {driver.defaultVehiclePlate ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-50 dark:bg-amber-950/60 border border-amber-200/80 dark:border-amber-800 text-amber-800 dark:text-amber-300 font-mono font-bold text-[11px]">
                                <Truck size={11} className="text-amber-600" />
                                <span>{driver.defaultVehiclePlate}</span>
                              </span>
                            ) : (
                              <span className="text-slate-400">Tùy biến</span>
                            )}
                          </td>

                          <td className="px-3.5 py-2.5 text-center font-mono font-bold text-slate-700 dark:text-slate-300">
                            {totalTrips.toLocaleString()}
                          </td>

                          <td className="px-3.5 py-2.5 text-right font-mono font-black text-slate-900 dark:text-white">
                            {totalKm.toLocaleString()} <span className="text-[10px] text-slate-400 font-normal">km</span>
                          </td>

                          <td className="px-3.5 py-2.5 text-center">
                            {isActive ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                                Hoạt động
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200 dark:bg-slate-800 dark:text-slate-400">
                                Ngưng hợp tác
                              </span>
                            )}
                          </td>

                          <td className="px-3.5 py-2.5 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => handleOpenEditDriver(driver)}
                                className="p-1.5 rounded-lg text-slate-500 hover:text-sky-600 hover:bg-sky-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                                title="Chỉnh sửa thông tin tài xế"
                              >
                                <Edit2 size={13} />
                              </button>

                              <button
                                onClick={() => handleToggleDriverStatus(driver)}
                                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                                  isActive
                                    ? 'text-slate-500 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-slate-800'
                                    : 'text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-slate-800'
                                }`}
                                title={isActive ? 'Chuyển sang Ngưng hợp tác' : 'Kích hoạt lại tài xế'}
                              >
                                {isActive ? <UserX size={13} /> : <UserCheck size={13} />}
                              </button>

                              <button
                                onClick={() => setDeletingDriverConfirm(driver)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                                title="Ngừng hợp tác (giữ nguyên mọi chuyến xe lịch sử)"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: DANH SÁCH ĐỘI XE */}
      {activeTab === 'vehicles' && (
        <div className="space-y-3">
          {/* Search & Filter Bar */}
          <div className="bg-white dark:bg-slate-900 p-3.5 rounded-2xl shadow-2xs border border-slate-200/90 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex-1 min-w-[220px] relative">
              <Search size={14} className="absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Tìm biển số xe, hãng xe, model..."
                value={vehicleSearch}
                onChange={e => setVehicleSearch(e.target.value)}
                className="w-full pl-9 pr-3.5 py-1.5 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-xl text-xs outline-none focus:border-amber-500 transition-colors"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Category tabs: Tất cả, Xe Tải, Xe Cont, Xe Du Lịch */}
              <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold">
                <button
                  onClick={() => setVehicleCategoryFilter('all')}
                  className={`px-2.5 py-1 rounded-md text-[11px] transition-all cursor-pointer ${
                    vehicleCategoryFilter === 'all'
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white font-bold shadow-2xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Tất cả ({vehicles.length})
                </button>
                <button
                  onClick={() => setVehicleCategoryFilter('truck')}
                  className={`px-2.5 py-1 rounded-md text-[11px] transition-all cursor-pointer ${
                    vehicleCategoryFilter === 'truck'
                      ? 'bg-white dark:bg-slate-700 text-primary-700 dark:text-primary-300 font-bold shadow-2xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  🚚 Xe Tải ({vehicles.filter(v => (v.vehicleCategory || 'truck') === 'truck').length})
                </button>
                <button
                  onClick={() => setVehicleCategoryFilter('container')}
                  className={`px-2.5 py-1 rounded-md text-[11px] transition-all cursor-pointer ${
                    vehicleCategoryFilter === 'container'
                      ? 'bg-white dark:bg-slate-700 text-purple-700 dark:text-purple-300 font-bold shadow-2xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  🚛 Xe Cont ({vehicles.filter(v => v.vehicleCategory === 'container').length})
                </button>
                <button
                  onClick={() => setVehicleCategoryFilter('passenger')}
                  className={`px-2.5 py-1 rounded-md text-[11px] transition-all cursor-pointer ${
                    vehicleCategoryFilter === 'passenger'
                      ? 'bg-white dark:bg-slate-700 text-blue-700 dark:text-blue-300 font-bold shadow-2xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  🚗 Xe Du Lịch ({vehicles.filter(v => v.vehicleCategory === 'passenger').length})
                </button>
              </div>

              {/* Status tabs */}
              <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold">
                <button
                  onClick={() => setVehicleStatusFilter('all')}
                  className={`px-2 py-1 rounded-md text-[11px] transition-all cursor-pointer ${
                    vehicleStatusFilter === 'all'
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white font-bold shadow-2xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Mọi trạng thái
                </button>
                <button
                  onClick={() => setVehicleStatusFilter('active')}
                  className={`px-2 py-1 rounded-md text-[11px] transition-all cursor-pointer ${
                    vehicleStatusFilter === 'active'
                      ? 'bg-white dark:bg-slate-700 text-emerald-700 dark:text-emerald-300 font-bold shadow-2xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Hoạt động
                </button>
                <button
                  onClick={() => setVehicleStatusFilter('maintenance')}
                  className={`px-2 py-1 rounded-md text-[11px] transition-all cursor-pointer ${
                    vehicleStatusFilter === 'maintenance'
                      ? 'bg-white dark:bg-slate-700 text-amber-700 dark:text-amber-300 font-bold shadow-2xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Bảo dưỡng
                </button>
              </div>
            </div>
          </div>

          {/* Vehicles Table */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xs border border-slate-200/90 dark:border-slate-800 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead className="bg-slate-50/90 dark:bg-slate-800/80 border-b border-slate-200/90 dark:border-slate-700 text-slate-700 dark:text-slate-300">
                  <tr>
                    <th className="px-3.5 py-3 font-black text-[11px] uppercase tracking-wider w-12 text-center">STT</th>
                    <th className="px-3.5 py-3 font-black text-[11px] uppercase tracking-wider">Biển Số Xe</th>
                    <th className="px-3.5 py-3 font-black text-[11px] uppercase tracking-wider">Hãng & Dòng Xe</th>
                    <th className="px-3.5 py-3 font-black text-[11px] uppercase tracking-wider text-center">Tải Trọng (Tấn)</th>
                    <th className="px-3.5 py-3 font-black text-[11px] uppercase tracking-wider text-center">Định Mức Dầu</th>
                    <th className="px-3.5 py-3 font-black text-[11px] uppercase tracking-wider text-rose-600 dark:text-rose-400">
                      Hạn Đăng Kiểm (Gần nhất trước ↓)
                    </th>
                    <th className="px-3.5 py-3 font-black text-[11px] uppercase tracking-wider">Hạn Bảo Hiểm</th>
                    <th className="px-3.5 py-3 font-black text-[11px] uppercase tracking-wider text-center">Trạng Thái</th>
                    <th className="px-3.5 py-3 font-black text-[11px] uppercase tracking-wider text-right">Thao Tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredVehicles.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-8 text-center text-slate-400">
                        Không tìm thấy xe nào phù hợp.
                      </td>
                    </tr>
                  ) : (
                    filteredVehicles.map((vehicle, index) => {
                      const isTodayNearExpiry = vehicle.registrationExpiryDate && (new Date(vehicle.registrationExpiryDate).getTime() - Date.now() < 30 * 86400000);
                      const groupInfo = getVehicleDisplayGroup(vehicle);

                      return (
                        <tr key={vehicle.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/60 transition-colors">
                          <td className="px-3.5 py-2.5 text-center text-slate-400 font-mono">
                            {index + 1}
                          </td>

                          <td className="px-3.5 py-2.5 font-mono font-black text-slate-900 dark:text-white text-xs">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="inline-block px-2 py-0.5 bg-slate-100 dark:bg-slate-800 rounded border border-slate-200 dark:border-slate-700">
                                {vehicle.plate}
                              </span>
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${groupInfo.badgeClass}`}>
                                {groupInfo.badgeLabel}
                              </span>
                            </div>
                          </td>

                          <td className="px-3.5 py-2.5">
                            <div className="font-bold text-slate-800 dark:text-slate-200">
                              {vehicle.brand} {vehicle.model}
                            </div>
                            {vehicle.notes && (
                              <div className="text-[10px] text-slate-500 truncate max-w-xs">{vehicle.notes}</div>
                            )}
                          </td>

                          <td className="px-3.5 py-2.5 text-center font-mono">
                            <span className={`inline-block px-2.5 py-1 rounded-md text-[11px] font-bold border ${groupInfo.pillClass}`}>
                              {vehicle.tonnageTon ? `${vehicle.tonnageTon} Tấn` : '-'}
                              {vehicle.vehicleCategory === 'container' ? '' : (vehicle.vehicleCategory === 'passenger' ? '' : ` (${groupInfo.shortName})`)}
                            </span>
                          </td>

                          <td className="px-3.5 py-2.5 text-center font-mono text-slate-700 dark:text-slate-300">
                            {vehicle.fuelRateLitersPer100Km || 15} L/100km
                          </td>

                          <td className="px-3.5 py-2.5">
                            <span className={`font-mono text-[11px] ${isTodayNearExpiry ? 'text-rose-600 font-bold' : 'text-slate-600 dark:text-slate-400'}`}>
                              {vehicle.registrationExpiryDate || '-'}
                            </span>
                          </td>

                          <td className="px-3.5 py-2.5 font-mono text-slate-600 dark:text-slate-400 text-[11px]">
                            {vehicle.insuranceExpiryDate || '-'}
                          </td>

                          <td className="px-3.5 py-2.5 text-center">
                            {vehicle.status === 'active' ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300">
                                Sẵn sàng
                              </span>
                            ) : vehicle.status === 'maintenance' ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-950/60 dark:text-amber-300">
                                Bảo dưỡng
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200">
                                Ngưng chạy
                              </span>
                            )}
                          </td>

                          <td className="px-3.5 py-2.5 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => handleOpenEditVehicle(vehicle)}
                                className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                                title="Chỉnh sửa thông số xe"
                              >
                                <Edit2 size={13} />
                              </button>

                              <button
                                onClick={() => setDeletingVehicleConfirm(vehicle)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                                title="Xóa xe khỏi danh sách"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: DANH BẠ NHÀ XE VỆ TINH & ĐỐI TÁC XE NGOÀI */}
      {activeTab === 'external' && (
        <div className="space-y-3">
          <div className="bg-white dark:bg-slate-900 p-3.5 rounded-2xl border border-slate-200/90 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex-1 min-w-[220px] relative">
              <Search size={14} className="absolute left-3 top-3 text-slate-400" />
              <input
                type="text"
                placeholder="Tìm tên chành xe, số điện thoại, tuyến chạy, tải trọng..."
                value={extSearch}
                onChange={e => setExtSearch(e.target.value)}
                className="w-full min-h-[40px] pl-9 pr-3.5 py-1.5 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-xl text-xs outline-none focus:border-emerald-500 transition-colors"
              />
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              {(
                [
                  { id: 'all', label: 'Tất cả' },
                  { id: 'partner_fleet', label: 'Nhà xe vệ tinh' },
                  { id: 'broker', label: 'Chành / Điều phối' },
                  { id: 'app', label: 'App / Sàn tải' }
                ] as const
              ).map(f => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setExtTypeFilter(f.id)}
                  className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    extTypeFilter === f.id
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 overflow-hidden">
            {filteredExternalCarriers.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <Building2 size={28} className="mx-auto text-slate-300 dark:text-slate-600" />
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                  Chưa có nhà xe vệ tinh nào được lưu
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                  Lưu sẵn số Zalo / SĐT các chành xe quen, nhà xe tăng bo hoặc đội xe thuê ngoài để gọi xe 1-chạm khi đội xe công ty kín lịch.
                </p>
                <button
                  type="button"
                  onClick={handleOpenAddExtCarrier}
                  className="mt-2 inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                >
                  <Plus size={15} />
                  <span>Thêm Nhà Xe Vệ Tinh Đầu Tiên</span>
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                      <th className="px-4 py-3">Đơn Vị / Nhà Xe</th>
                      <th className="px-3 py-3">Liên Hệ</th>
                      <th className="px-3 py-3">Dải Tải &amp; Loại Xe</th>
                      <th className="px-3 py-3">Tuyến &amp; Giá Tham Khảo</th>
                      <th className="px-4 py-3 text-right">Thao Tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredExternalCarriers.map(carrier => (
                      <tr key={carrier.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleToggleExtFavorite(carrier)}
                              className="p-1 rounded hover:bg-amber-50 dark:hover:bg-slate-700 cursor-pointer"
                              title={carrier.isFavorite ? 'Bỏ ưu tiên' : 'Đánh dấu nhà xe ruột'}
                            >
                              <Star
                                size={15}
                                className={
                                  carrier.isFavorite
                                    ? 'text-amber-500 fill-amber-500'
                                    : 'text-slate-300 dark:text-slate-600'
                                }
                              />
                            </button>
                            <div>
                              <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                                <span>{carrier.name}</span>
                                <span
                                  className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                                    carrier.status === 'active'
                                      ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                                      : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                                  }`}
                                >
                                  {carrier.carrierType === 'app'
                                    ? 'App/Sàn'
                                    : carrier.carrierType === 'broker'
                                      ? 'Chành xe'
                                      : 'Nhà xe'}
                                </span>
                              </div>
                              {carrier.notes && (
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                                  {carrier.notes}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3 tabular-nums">
                          {carrier.contactName && (
                            <div className="font-semibold text-slate-800 dark:text-slate-200">
                              {carrier.contactName}
                            </div>
                          )}
                          <a
                            href={`tel:${carrier.phone.replace(/\s+/g, '')}`}
                            className="inline-flex items-center gap-1 text-sky-700 dark:text-sky-400 font-bold hover:underline"
                          >
                            <Phone size={12} />
                            <span>{carrier.phone}</span>
                          </a>
                        </td>
                        <td className="px-3 py-3">
                          <div className="font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                            {carrier.minTonnageTon} – {carrier.maxTonnageTon} Tấn
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            {(carrier.vehicleTypes || []).join(' · ') || 'Nhiều loại tải'}
                          </div>
                        </td>
                        <td className="px-3 py-3">
                          <div className="text-slate-800 dark:text-slate-200 font-medium">
                            {carrier.routesCovered || 'Toàn khu vực'}
                          </div>
                          {carrier.referenceRateNote && (
                            <div className="text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold tabular-nums">
                              {carrier.referenceRateNote}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {carrier.portalUrl && (
                              <a
                                href={carrier.portalUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="min-h-[36px] px-2.5 inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold"
                                title="Mở trang đặt xe"
                              >
                                <ExternalLink size={12} />
                                <span>Portal</span>
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() => handleOpenEditExtCarrier(carrier)}
                              className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-slate-800 cursor-pointer"
                              title="Chỉnh sửa nhà xe vệ tinh"
                            >
                              <Edit2 size={14} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingExtConfirm(carrier)}
                              className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-800 cursor-pointer"
                              title="Xóa nhà xe vệ tinh"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* DRIVER MODAL (ADD / EDIT) */}
      {isDriverModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden animate-in fade-in zoom-in-95">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-sky-50/50 dark:bg-sky-950/30">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-sky-100 dark:bg-sky-900 text-sky-700 dark:text-sky-300 flex items-center justify-center">
                  <Users size={16} />
                </div>
                <div>
                  <h3 className="font-black text-sm text-slate-900 dark:text-white uppercase tracking-tight">
                    {editingDriver ? 'Cập Nhật Thông Tin Tài Xế' : 'Thêm Tài Xế Mới'}
                  </h3>
                  <p className="text-[11px] text-slate-500">Được đưa vào đề xuất chọn nhanh khi tạo chuyến xe</p>
                </div>
              </div>
              <button
                onClick={() => setIsDriverModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveDriver} className="p-4 space-y-3.5">
              <div>
                <label className="block text-xs font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Họ và Tên Tài Xế <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="VD: Nguyễn Văn Thắng"
                  value={driverFormData.name || ''}
                  onChange={e => setDriverFormData(prev => ({ ...prev, name: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-xl text-xs outline-none focus:border-sky-500 font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                    Số Điện Thoại
                  </label>
                  <input
                    type="tel"
                    placeholder="VD: 0908 123 456"
                    value={driverFormData.phone || ''}
                    onChange={e => setDriverFormData(prev => ({ ...prev, phone: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-xl text-xs outline-none focus:border-sky-500 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                    Bằng Lái Xe
                  </label>
                  <input
                    type="text"
                    placeholder="Hạng C, FC, Số bằng..."
                    value={driverFormData.licenseNumber || ''}
                    onChange={e => setDriverFormData(prev => ({ ...prev, licenseNumber: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-xl text-xs outline-none focus:border-sky-500 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                    Xe Thường Phụ Trách
                  </label>
                  <select
                    value={driverFormData.defaultVehiclePlate || ''}
                    onChange={e => setDriverFormData(prev => ({ ...prev, defaultVehiclePlate: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-xl text-xs outline-none focus:border-sky-500 font-mono cursor-pointer"
                  >
                    <option value="">-- Không cố định --</option>
                    {vehicles.map(v => (
                      <option key={v.id} value={v.plate}>
                        {v.plate} ({v.brand} {v.tonnageTon}T)
                      </option>
                    ))}
                    <option value="Xe Ngoài">Xe Ngoài</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                    Trạng Thái
                  </label>
                  <select
                    value={driverFormData.status || 'active'}
                    onChange={e => setDriverFormData(prev => ({ ...prev, status: e.target.value as any }))}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-xl text-xs outline-none focus:border-sky-500 font-bold cursor-pointer"
                  >
                    <option value="active">Đang hoạt động</option>
                    <option value="inactive">Ngưng hợp tác</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Ghi Chú
                </label>
                <textarea
                  rows={2}
                  placeholder="Kinh nghiệm tuyến đường, ghi chú nội bộ..."
                  value={driverFormData.notes || ''}
                  onChange={e => setDriverFormData(prev => ({ ...prev, notes: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-xl text-xs outline-none focus:border-sky-500 resize-none"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsDriverModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  HỦY BỎ
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-xs font-black shadow-2xs transition-colors cursor-pointer"
                >
                  {editingDriver ? 'CẬP NHẬT' : 'THÊM MỚI'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DRIVER DELETE / INACTIVATE CONFIRMATION MODAL */}
      {deletingDriverConfirm && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-5 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center gap-3 text-rose-600">
              <div className="w-10 h-10 rounded-full bg-rose-100 dark:bg-rose-950 flex items-center justify-center shrink-0">
                <AlertTriangle size={20} />
              </div>
              <div>
                <h3 className="font-black text-sm text-slate-900 dark:text-white uppercase">
                  Xác Nhận Ngừng Hợp Tác Tài Xế
                </h3>
                <p className="text-xs text-slate-500">Tài xế: <b>{deletingDriverConfirm.name}</b></p>
              </div>
            </div>

            <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl border border-emerald-200/80 dark:border-emerald-800 text-xs text-emerald-900 dark:text-emerald-200 space-y-1">
              <div className="font-black flex items-center gap-1.5">
                <CheckCircle2 size={14} className="text-emerald-600" />
                <span>Bảo toàn 100% dữ liệu lịch sử</span>
              </div>
              <p className="text-[11px] leading-relaxed text-emerald-800 dark:text-emerald-300">
                Toàn bộ các chuyến xe trước đây của tài xế <b>{deletingDriverConfirm.name}</b> vẫn giữ nguyên vẹn trong lịch sử, biểu đồ doanh thu và đối soát cự ly. Tài xế này sẽ chỉ được ẩn khỏi danh sách đề xuất khi thêm chuyến xe mới.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setDeletingDriverConfirm(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                HỦY
              </button>
              <button
                onClick={handleConfirmDeleteDriver}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-black shadow-2xs transition-colors cursor-pointer"
              >
                XÁC NHẬN NGỪNG HỢP TÁC
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VEHICLE MODAL (ADD / EDIT) */}
      {isVehicleModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden animate-in fade-in zoom-in-95">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-amber-50/50 dark:bg-amber-950/30">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-amber-100 dark:bg-amber-900 text-amber-700 dark:text-amber-300 flex items-center justify-center">
                  <Truck size={16} />
                </div>
                <div>
                  <h3 className="font-black text-sm text-slate-900 dark:text-white uppercase tracking-tight">
                    {editingVehicle ? 'Cập Nhật Thông Tin Xe' : 'Thêm Xe Mới Vào Đội'}
                  </h3>
                  <p className="text-[11px] text-slate-500">Biển số xe này sẽ xuất hiện trong danh sách chọn xe khi thêm chuyến</p>
                </div>
              </div>
              <button
                onClick={() => setIsVehicleModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveVehicle} className="p-4 space-y-3.5">
              <div>
                <label className="block text-xs font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Biển Số Xe <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="VD: 60C-284.19"
                  value={vehicleFormData.plate || ''}
                  onChange={e => setVehicleFormData(prev => ({ ...prev, plate: e.target.value.toUpperCase() }))}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-xl text-xs outline-none focus:border-amber-500 font-mono font-black"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                    Hãng Xe
                  </label>
                  <select
                    value={vehicleFormData.brand || 'Isuzu'}
                    onChange={e => setVehicleFormData(prev => ({ ...prev, brand: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-xl text-xs outline-none focus:border-amber-500 font-bold cursor-pointer"
                  >
                    <option value="Isuzu">Isuzu</option>
                    <option value="Hino">Hino</option>
                    <option value="Hyundai">Hyundai</option>
                    <option value="Thaco">Thaco</option>
                    <option value="Dongfeng">Dongfeng</option>
                    <option value="Khác">Hãng khác</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                    Model / Dòng Xe
                  </label>
                  <input
                    type="text"
                    placeholder="VD: FVR 8T, HD120..."
                    value={vehicleFormData.model || ''}
                    onChange={e => setVehicleFormData(prev => ({ ...prev, model: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-xl text-xs outline-none focus:border-amber-500 font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                    Phân Loại Xe
                  </label>
                  <select
                    value={vehicleFormData.vehicleCategory || 'truck'}
                    onChange={e => setVehicleFormData(prev => ({ ...prev, vehicleCategory: e.target.value as any }))}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-xl text-xs outline-none focus:border-amber-500 font-bold"
                  >
                    <option value="truck">🚚 Xe Tải</option>
                    <option value="container">🚛 Xe Cont (Đầu Kéo)</option>
                    <option value="passenger">🚗 Xe Du Lịch</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                    Tải Trọng (Tấn)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    placeholder="VD: 5, 8, 15"
                    value={vehicleFormData.tonnageTon || ''}
                    onChange={e => setVehicleFormData(prev => ({ ...prev, tonnageTon: Number(e.target.value) }))}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-xl text-xs outline-none focus:border-amber-500 font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                    Định Mức Dầu (L/100km)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    placeholder="VD: 15"
                    value={vehicleFormData.fuelRateLitersPer100Km || ''}
                    onChange={e => setVehicleFormData(prev => ({ ...prev, fuelRateLitersPer100Km: Number(e.target.value) }))}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-xl text-xs outline-none focus:border-amber-500 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                    Số KM Hiện Tại (Odometer)
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder="VD: 190434"
                    value={vehicleFormData.initialOdometerKm ?? 0}
                    onChange={e => setVehicleFormData(prev => ({ ...prev, initialOdometerKm: Number(e.target.value) }))}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-xl text-xs outline-none focus:border-amber-500 font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                    KM Bảo Dưỡng Gần Nhất
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder="VD: 185000"
                    value={vehicleFormData.lastOilChangeKm ?? 0}
                    onChange={e => setVehicleFormData(prev => ({ ...prev, lastOilChangeKm: Number(e.target.value) }))}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-xl text-xs outline-none focus:border-amber-500 font-mono font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                    Hạn Đăng Kiểm *
                  </label>
                  <input
                    type="date"
                    required
                    value={vehicleFormData.registrationExpiryDate || ''}
                    onChange={e => setVehicleFormData(prev => ({ ...prev, registrationExpiryDate: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-xl text-xs outline-none focus:border-amber-500 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                    Hạn Bảo Hiểm TNDS
                  </label>
                  <input
                    type="date"
                    value={vehicleFormData.insuranceExpiryDate || ''}
                    onChange={e => setVehicleFormData(prev => ({ ...prev, insuranceExpiryDate: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-xl text-xs outline-none focus:border-amber-500 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                    Hạn Phí Đường Bộ
                  </label>
                  <input
                    type="date"
                    value={vehicleFormData.roadFeeExpiryDate || ''}
                    onChange={e => setVehicleFormData(prev => ({ ...prev, roadFeeExpiryDate: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-xl text-xs outline-none focus:border-amber-500 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                    KM Thay Lốp Gần Nhất
                  </label>
                  <input
                    type="number"
                    placeholder="VD: 90000"
                    value={vehicleFormData.tireChangeKm || ''}
                    onChange={e => setVehicleFormData(prev => ({ ...prev, tireChangeKm: Number(e.target.value) }))}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-xl text-xs outline-none focus:border-amber-500 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                    Gara Ưu Tiên
                  </label>
                  <input
                    type="text"
                    placeholder="VD: Gara Thành Đạt"
                    value={vehicleFormData.preferredGarage || ''}
                    onChange={e => setVehicleFormData(prev => ({ ...prev, preferredGarage: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-xl text-xs outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                    Trạng Thái Xe
                  </label>
                  <select
                    value={vehicleFormData.status || 'active'}
                    onChange={e => setVehicleFormData(prev => ({ ...prev, status: e.target.value as any }))}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-xl text-xs outline-none focus:border-amber-500 font-bold cursor-pointer"
                  >
                    <option value="active">Đang hoạt động</option>
                    <option value="maintenance">Đang bảo dưỡng</option>
                    <option value="idle">Tạm dừng điều động</option>
                    <option value="inactive">Ngưng chạy</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Ghi Chú Xe
                </label>
                <textarea
                  rows={2}
                  placeholder="Ghi chú về tình trạng thùng, xe chuyên chạy tuyến nào..."
                  value={vehicleFormData.notes || ''}
                  onChange={e => setVehicleFormData(prev => ({ ...prev, notes: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-xl text-xs outline-none focus:border-amber-500 resize-none"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsVehicleModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  HỦY BỎ
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-black shadow-2xs transition-colors cursor-pointer"
                >
                  {editingVehicle ? 'CẬP NHẬT XE' : 'THÊM XE'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VEHICLE DELETE CONFIRMATION MODAL */}
      {deletingVehicleConfirm && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-sm w-full p-5 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center gap-3 text-rose-600">
              <div className="w-10 h-10 rounded-full bg-rose-100 dark:bg-rose-950 flex items-center justify-center shrink-0">
                <AlertTriangle size={20} />
              </div>
              <div>
                <h3 className="font-black text-sm text-slate-900 dark:text-white uppercase">
                  Xóa Xe Khỏi Đội
                </h3>
                <p className="text-xs text-slate-500">Biển số: <b>{deletingVehicleConfirm.plate}</b></p>
              </div>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Bạn có chắc chắn muốn xóa xe <b>{deletingVehicleConfirm.plate}</b> khỏi danh sách đội xe không?
            </p>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setDeletingVehicleConfirm(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                HỦY
              </button>
              <button
                onClick={handleConfirmDeleteVehicle}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-black shadow-2xs transition-colors cursor-pointer"
              >
                XÁC NHẬN XÓA
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EXTERNAL CARRIER ADD / EDIT MODAL */}
      {isExtModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-900">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center">
                  <Building2 size={18} />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                    {editingExtCarrier ? 'Cập Nhật Nhà Xe Vệ Tinh' : 'Thêm Nhà Xe Vệ Tinh / Chành Xe'}
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Hiển thị gợi ý tự động trong màn hình Đặt Xe Ngoài
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsExtModalOpen(false)}
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveExtCarrier} className="p-4 space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Tên Nhà Xe / Chành Xe *
                  </label>
                  <input
                    type="text"
                    required
                    value={extForm.name || ''}
                    onChange={e => setExtForm(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="VD: Vận Tải Minh Phát"
                    className="w-full min-h-[40px] px-3 py-2 border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-xl outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Phân Loại Đơn Vị
                  </label>
                  <select
                    value={extForm.carrierType || 'partner_fleet'}
                    onChange={e => setExtForm(prev => ({ ...prev, carrierType: e.target.value as any }))}
                    className="w-full min-h-[40px] px-3 py-2 border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-xl outline-none focus:border-emerald-500"
                  >
                    <option value="partner_fleet">Nhà xe vệ tinh / Tư nhân</option>
                    <option value="broker">Chành xe / Môi giới</option>
                    <option value="app">App / Sàn vận tải</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Người Điều Phối / Chủ Xe
                  </label>
                  <input
                    type="text"
                    value={extForm.contactName || ''}
                    onChange={e => setExtForm(prev => ({ ...prev, contactName: e.target.value }))}
                    placeholder="VD: Anh Hùng"
                    className="w-full min-h-[40px] px-3 py-2 border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-xl outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Số Điện Thoại / Zalo *
                  </label>
                  <input
                    type="tel"
                    required
                    value={extForm.phone || ''}
                    onChange={e => setExtForm(prev => ({ ...prev, phone: e.target.value }))}
                    placeholder="VD: 0909 888 777"
                    className="w-full min-h-[40px] px-3 py-2 border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-xl outline-none focus:border-emerald-500 tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Tải Nhỏ Nhất (Tấn)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0.3"
                    value={extForm.minTonnageTon ?? 1}
                    onChange={e => setExtForm(prev => ({ ...prev, minTonnageTon: Number(e.target.value) }))}
                    className="w-full min-h-[40px] px-3 py-2 border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-xl outline-none focus:border-emerald-500 tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Tải Lớn Nhất (Tấn)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0.5"
                    value={extForm.maxTonnageTon ?? 15}
                    onChange={e => setExtForm(prev => ({ ...prev, maxTonnageTon: Number(e.target.value) }))}
                    className="w-full min-h-[40px] px-3 py-2 border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-xl outline-none focus:border-emerald-500 tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Các Loại Xe Sẵn Có (cách nhau dấu phẩy)
                </label>
                <input
                  type="text"
                  value={extVehicleTypesText}
                  onChange={e => setExtVehicleTypesText(e.target.value)}
                  placeholder="VD: Xe 2.5T, Xe 5T, Xe 8T mui bạt"
                  className="w-full min-h-[40px] px-3 py-2 border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-xl outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Tuyến Đường Chuyên Chạy
                  </label>
                  <input
                    type="text"
                    value={extForm.routesCovered || ''}
                    onChange={e => setExtForm(prev => ({ ...prev, routesCovered: e.target.value }))}
                    placeholder="VD: Bình Dương, Đồng Nai, Long An"
                    className="w-full min-h-[40px] px-3 py-2 border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-xl outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Bảng Giá Tham Khảo
                  </label>
                  <input
                    type="text"
                    value={extForm.referenceRateNote || ''}
                    onChange={e => setExtForm(prev => ({ ...prev, referenceRateNote: e.target.value }))}
                    placeholder="VD: ~18k/km xe 5T"
                    className="w-full min-h-[40px] px-3 py-2 border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-xl outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <label className="inline-flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(extForm.isFavorite)}
                    onChange={e => setExtForm(prev => ({ ...prev, isFavorite: e.target.checked }))}
                    className="w-4 h-4 rounded border-slate-300 text-amber-500"
                  />
                  <span>Đánh dấu nhà xe ưu tiên</span>
                </label>
                <select
                  value={extForm.status || 'active'}
                  onChange={e => setExtForm(prev => ({ ...prev, status: e.target.value as any }))}
                  className="px-2.5 py-1.5 border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg font-semibold"
                >
                  <option value="active">Đang hợp tác</option>
                  <option value="inactive">Tạm ngưng</option>
                </select>
              </div>

              <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsExtModalOpen(false)}
                  className="min-h-[40px] px-4 py-2 rounded-xl font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="min-h-[40px] px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold cursor-pointer"
                >
                  {editingExtCarrier ? 'Cập Nhật Nhà Xe' : 'Lưu Nhà Xe'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EXTERNAL CARRIER DELETE CONFIRM MODAL */}
      {deletingExtConfirm && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-sm w-full p-5 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center gap-3 text-rose-600">
              <div className="w-10 h-10 rounded-full bg-rose-100 dark:bg-rose-950 flex items-center justify-center shrink-0">
                <AlertTriangle size={20} />
              </div>
              <div>
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                  Xóa Nhà Xe Vệ Tinh
                </h3>
                <p className="text-xs text-slate-500">{deletingExtConfirm.name}</p>
              </div>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Bạn có chắc chắn muốn xóa <b>{deletingExtConfirm.name}</b> khỏi danh bạ? Các chuyến xe đã giao trước đây vẫn được giữ nguyên.
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeletingExtConfirm(null)}
                className="min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteExtCarrier}
                className="min-h-[40px] px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold cursor-pointer"
              >
                Xác Nhận Xóa
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
