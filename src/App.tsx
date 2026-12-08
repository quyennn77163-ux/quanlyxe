import React, { useState, useEffect, useRef, useMemo } from 'react';
import toast, { Toaster } from 'react-hot-toast';
import { useAppStore } from './store';
import { Move, Monitor, LayoutDashboard, Users, Truck, Calendar as CalendarIcon, Menu, X, History as HistoryIcon, BrainCircuit, Archive as ArchiveIcon, Moon, Sun, Focus, Settings, Navigation, Wrench, Search, Grid, PanelLeftClose, PanelLeftOpen, Minimize2, Palette, ChevronDown, Check } from 'lucide-react';
import Dashboard from './pages/Dashboard';
import Customers from './pages/Customers';
import Trips from './pages/Trips';
import HelpersSchedule from './pages/Helpers';
import DriverStats from './pages/DriverStats';
import History from './pages/History';
import AIAnalysis from './pages/AIAnalysis';
import TVTracking from './pages/TVTracking';
import DispatchBoard from './pages/DispatchBoard';
import AuditLogs from './pages/AuditLogs';
import Archive from './pages/Archive';
import SettingsPage from './pages/SettingsPage';
import FleetRouteMap from './pages/FleetRouteMap';
import FleetMaintenance from './pages/FleetMaintenance';
import FleetAndDrivers from './pages/FleetAndDrivers';
import CommandPaletteModal from './components/CommandPaletteModal';
import ZaloDispatchModal from './components/ZaloDispatchModal';
import SmartClusterModal from './components/SmartClusterModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';

import { calculateDriverKms } from './utils/distance';
import { getWeekRange, getLocalDateString } from './utils/date';
import { calculateFleetMaintenanceForecast } from './utils/maintenanceForecast';
import { sendEmailAlertNotification } from './utils/emailAlertService';
import { THEME_SKINS, normalizeTheme } from './utils/themeConfig';

const VALID_TABS = new Set([
  'dashboard', 'trips', 'dispatch', 'fleet-map', 'tv-tracking',
  'customers', 'fleet-drivers', 'helpers', 'driver-stats',
  'fleet-maintenance', 'history', 'audit-logs', 'archive', 'ai-analysis', 'settings'
]);

export default function App() {

  useEffect(() => {
    const todayStr = getLocalDateString();
    const lastReminder = localStorage.getItem('lastHelperReminder');
    if (lastReminder !== todayStr) {
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification('Nhắc nhở công việc', {
          body: 'Chào buổi sáng! Hãy nhớ kiểm tra và phân bổ lịch lơ xe cho ngày hôm nay nhé.',
          icon: '/pwa-192x192.png'
        });
      }
      localStorage.setItem('lastHelperReminder', todayStr);
    }
  }, []);

  const { 
    customers, setCustomers, 
    trips, setTrips, archivedTrips, setArchivedTrips, 
    helpers, setHelpers, 
    auditLogs, setAuditLogs, 
    distanceAuditLogs, setDistanceAuditLogs, recordDistanceChange,
    settings, setSettings, 
    vehicles, setVehicles,
    drivers, setDrivers,
    maintenanceRecords, setMaintenanceRecords,
    inspections, setInspections,
    externalCarriers, setExternalCarriers,
    loading 
  } = useAppStore();
  const [activeTab, setActiveTab] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const hash = window.location.hash.replace(/^#\/?/, '').trim();
      if (hash && VALID_TABS.has(hash)) return hash;
    }
    return 'dashboard';
  });
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isFocusMode, setIsFocusMode] = useState(false);
  const [isAppearanceMenuOpen, setIsAppearanceMenuOpen] = useState(false);
  const appearanceMenuRef = useRef<HTMLDivElement>(null);
  const [theme, setTheme] = useState(() => normalizeTheme(localStorage.getItem('fleet_theme')));
  const [isDarkMode, setIsDarkMode] = useState(localStorage.getItem('fleet_dark_mode') === 'true');
  const [density, setDensity] = useState<'compact' | 'standard'>(() => {
    return (localStorage.getItem('fleet_density') as 'compact' | 'standard') || 'compact';
  });

  const toggleDensity = () => {
    const next = density === 'compact' ? 'standard' : 'compact';
    setDensity(next);
    toast.success(next === 'compact' ? 'Đã bật chế độ Siêu Gọn (Tối đa độ phủ số liệu)' : 'Đã chuyển sang chế độ Tiêu Chuẩn');
  };
  const [globalFilterMode, setGlobalFilterMode] = useState<'day'|'week'|'month'|'year'|'range'|'all'>('day');
  const [globalFilterDateStr, setGlobalFilterDateStr] = useState(() => getLocalDateString());
  const [globalFilterStartDate, setGlobalFilterStartDate] = useState(() => getLocalDateString());
  const [globalFilterEndDate, setGlobalFilterEndDate] = useState(() => getLocalDateString());
  const [globalCargoFilter, setGlobalCargoFilter] = useState<'all'|'bao25'|'bao20'|'tui'>('all');
  
  // Modals for Command Palette, Zalo Dispatch, Smart Cluster
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isGlobalZaloOpen, setIsGlobalZaloOpen] = useState(false);
  const [globalZaloDriver, setGlobalZaloDriver] = useState<string | undefined>(undefined);
  const [globalZaloDate, setGlobalZaloDate] = useState<string | undefined>(undefined);
  const [isGlobalClusterOpen, setIsGlobalClusterOpen] = useState(false);
  // Tablet & Desktop responsive sidebar state: on tablet screens (<1024px), collapse by default for spacious content
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
    const saved = localStorage.getItem('fleet_sidebar_collapsed');
    if (saved !== null) return saved === 'true';
    if (typeof window !== 'undefined') {
      return window.innerWidth < 1024;
    }
    return false;
  });

  const toggleSidebarCollapse = () => {
    setIsSidebarCollapsed(prev => {
      const next = !prev;
      localStorage.setItem('fleet_sidebar_collapsed', String(next));
      return next;
    });
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('fleet_dark_mode', 'true');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('fleet_dark_mode', 'false');
    }
  }, [isDarkMode]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('fleet_theme', theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute('data-density', density);
    localStorage.setItem('fleet_density', density);
  }, [density]);



  useEffect(() => {
    const currentHash = window.location.hash.replace(/^#\/?/, '').trim();
    if (currentHash !== activeTab) {
      window.history.replaceState(null, '', `#${activeTab}`);
    }
  }, [activeTab]);

  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.replace(/^#\/?/, '').trim();
      if (hash && VALID_TABS.has(hash)) {
        setActiveTab(hash);
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (appearanceMenuRef.current && !appearanceMenuRef.current.contains(e.target as Node)) {
        setIsAppearanceMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsAppearanceMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const prevTripsRef = React.useRef<import('./types').Trip[]>([]);
  
  useEffect(() => {
    if (loading || prevTripsRef.current.length === 0) {
      prevTripsRef.current = trips;
      return;
    }
    
    // Check for new trips
    const oldIds = new Set(prevTripsRef.current.map(t => t.id));
    const newTrips = trips.filter(t => !oldIds.has(t.id));
    
    if (newTrips.length > 0 && Notification.permission === 'granted') {
      newTrips.forEach(t => {
        new Notification('Chuyến xe mới được phân bổ', {
          body: `Tài xế ${t.driver} vừa được phân bổ chuyến C${t.tripNumber} (${t.bags} bao)`
        });
        
        // Calculate KM today for this driver
        const todayTrips = trips.filter(trip => trip.date === t.date && trip.driver === t.driver);
        let totalKm = 0;
        todayTrips.forEach(trip => {
          const cust = customers.find(c => c.id === trip.customerId);
          if (cust) {
            totalKm += (cust.distanceKm * 2);
          }
        });
        
        // Threshold let's say 300km
        if (totalKm > 300) {
          setTimeout(() => {
            new Notification('Cảnh báo vượt định mức', {
              body: `Tài xế ${t.driver} đã chạy ${totalKm} km hôm nay (vượt 300km)`
            });
          }, 1000); // 1 sec later to prevent stacking too fast
        }
      });
    }
    
    prevTripsRef.current = trips;
  }, [trips, loading, customers]);

  const hasDedupedInitialRef = useRef(false);

  useEffect(() => {
    if (loading || customers.length === 0 || hasDedupedInitialRef.current) return;
    
    const deduped: import('./types').Customer[] = [];
    let changed = false;
    for (const c of customers) {
      const exists = deduped.find(d => d.code === c.code && d.name === c.name && d.address === c.address);
      if (exists) {
         changed = true;
         // Keep the max distance if duplicates found
         if (c.distanceKm > exists.distanceKm) {
             exists.distanceKm = c.distanceKm;
         }
      } else {
         deduped.push({...c});
      }
    }
    hasDedupedInitialRef.current = true;
    if (changed) {
      setCustomers(deduped);
    }
  }, [loading, customers, setCustomers]);

  const fleetForecast = useMemo(() => {
    return calculateFleetMaintenanceForecast(vehicles, trips, customers, maintenanceRecords);
  }, [vehicles, trips, customers, maintenanceRecords]);
  const urgentMaintenanceCount = fleetForecast.overdueCount + fleetForecast.criticalCount;

  // Automated Manager Email Alert via Firebase Cloud Functions
  const hasTriggeredAutoEmailRef = useRef(false);

  useEffect(() => {
    if (loading || vehicles.length === 0) return;

    const alertUrgent = settings?.alertOnUrgentMaintenance ?? true;
    const alertKm = settings?.alertOnKmThreshold ?? true;
    if (!alertUrgent && !alertKm) return;

    // Filter urgent vehicles
    const urgentVehicles = alertUrgent 
      ? fleetForecast.forecasts.filter(f => f.urgency === 'overdue' || f.urgency === 'critical')
      : [];

    // Filter drivers exceeding KM threshold
    const threshold = settings?.kmWarningThreshold || 300;
    const todayStr = getLocalDateString();
    const todayTrips = trips.filter(t => t.date === todayStr);
    const todayDriverKms = calculateDriverKms(todayTrips, customers);
    
    const kmExceededDrivers = alertKm 
      ? Object.entries(todayDriverKms)
          .filter(([_, km]) => km > threshold)
          .map(([driver, km]) => {
            const driverTrips = todayTrips.filter(t => t.driver === driver);
            const totalBags = driverTrips.reduce((acc, curr) => acc + (Number(curr.bags) || 0), 0);
            return {
              driver,
              km: Math.round(km),
              trips: driverTrips.length,
              threshold,
              bags: totalBags
            };
          })
      : [];

    const hasUrgentAlerts = urgentVehicles.length > 0 || kmExceededDrivers.length > 0;
    if (!hasUrgentAlerts) return;

    if (hasTriggeredAutoEmailRef.current) return;

    const lastSentStr = localStorage.getItem('fleet_last_auto_email_sent_time');
    const nowMs = Date.now();
    const cooldownMs = 6 * 60 * 60 * 1000; // 6 hours cooldown to avoid duplicate emails
    if (lastSentStr && nowMs - Number(lastSentStr) < cooldownMs) {
      return;
    }

    hasTriggeredAutoEmailRef.current = true;
    localStorage.setItem('fleet_last_auto_email_sent_time', String(nowMs));

    const recipient = settings?.managerEmail || 'ginqiqi77163@gmail.com';
    sendEmailAlertNotification({
      toEmail: recipient,
      urgentForecasts: urgentVehicles,
      kmExceededDrivers,
      customNote: 'Thông báo tự động phát hiện qua hệ thống giám sát vận tải và Firebase Cloud Functions.',
      triggeredBy: 'automatic'
    }).then(res => {
      if (res.success) {
        toast(`Đã gửi email cảnh báo tự động tới ${recipient} qua Firebase Cloud Functions`, {
          icon: '📧',
          duration: 5000
        });
        setSettings(prev => ({
          ...prev,
          lastEmailAlertSentAt: new Date().toISOString()
        }));
      }
    }).catch(err => {
      console.warn('Auto email alert failed:', err);
    });
  }, [loading, vehicles, trips, customers, fleetForecast, settings, setSettings]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-slate-500 font-bold flex flex-col items-center gap-4">
          <div className="w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full animate-spin"></div>
          Đang tải dữ liệu từ đám mây...
        </div>
      </div>
    );
  }

  // Calculate if any driver exceeds 20% of fleet average weekly mileage
  const { start: startOfWeek } = getWeekRange(getLocalDateString());

  const thisWeekTrips = trips.filter(t => t.date >= startOfWeek);
  const driverKms = calculateDriverKms(thisWeekTrips, customers);

  const totalKm = Object.values(driverKms).reduce((sum, km) => sum + km, 0);
  const activeDriversCount = Object.keys(driverKms).length;
  const avgKm = activeDriversCount > 0 ? totalKm / activeDriversCount : 0;
  const hasDriverExceedingAvg = Object.values(driverKms).some(km => avgKm > 0 && km > avgKm * 1.2);

  const menuItems = [
    { id: 'dashboard', label: 'Tổng quan', icon: LayoutDashboard },
    { id: 'trips', label: 'Quản lý Chuyến', icon: Truck },
    { id: 'dispatch', label: 'Xếp Xe (Kéo thả)', icon: Move },
    { id: 'fleet-map', label: 'Bản Đồ Lộ Trình', icon: Navigation },
    { id: 'tv-tracking', label: 'Theo dõi chuyến', icon: Monitor },
    { id: 'customers', label: 'Khách hàng', icon: Users },
    { id: 'fleet-drivers', label: 'Đội Xe & Tài Xế', icon: Truck },
    { id: 'helpers', label: 'Lịch Lơ xe', icon: CalendarIcon },
    { id: 'driver-stats', label: 'Đối Soát Tài Xế', icon: Truck },
    { id: 'fleet-maintenance', label: 'Dự Báo & Đội Xe', icon: Wrench },
    { id: 'history', label: 'Lịch sử', icon: HistoryIcon },
    { id: 'audit-logs', label: 'Nhật ký', icon: HistoryIcon },
    { id: 'archive', label: 'Kho Lưu Trữ', icon: ArchiveIcon },
    { id: 'ai-analysis', label: 'AI Phân Tích', icon: BrainCircuit },
    { id: 'settings', label: 'Cài đặt', icon: Settings },
  ];

  const currentTab = menuItems.find(m => m.id === activeTab) || menuItems[0];

  const menuCategories = [
    {
      title: 'VẬN HÀNH & ĐIỀU PHỐI',
      items: [
        { id: 'trips', label: 'Quản Lý Chuyến Xe', icon: Truck, desc: 'Thêm, sửa, tìm kiếm chuyến xe' },
        { id: 'dispatch', label: 'Xếp Xe (Kéo Thả)', icon: Move, desc: 'Điều phối xe trực quan' },
        { id: 'fleet-map', label: 'Bản Đồ Tuyến Một Mạch', icon: Navigation, desc: 'Lộ trình số & đo KM chính xác' },
        { id: 'helpers', label: 'Lịch Lơ Xe', icon: CalendarIcon, desc: 'Phân bổ phụ xe theo ngày' },
        { id: 'tv-tracking', label: 'Theo Dõi Chuyến TV', icon: Monitor, desc: 'Giám sát điều vận nhà kho' },
      ]
    },
    {
      title: 'QUẢN TRỊ ĐỘI XE & KHÁCH HÀNG',
      items: [
        { id: 'customers', label: 'Danh Bạ Khách Hàng', icon: Users, desc: `${customers.length} khách hàng` },
        { id: 'fleet-drivers', label: 'Quản Trị Đội Xe & Tài Xế', icon: Truck, desc: `${drivers.length} tài xế • ${vehicles.length} xe` },
        { id: 'driver-stats', label: 'Đối Soát Cự Ly Tài Xế', icon: Truck, desc: 'Kiểm tra vượt định mức KM', hasAlert: hasDriverExceedingAvg },
        { id: 'fleet-maintenance', label: 'Đội Xe & Bảo Trì', icon: Wrench, desc: 'Hạn đăng kiểm & thay nhớt', badge: urgentMaintenanceCount },
      ]
    },
    {
      title: 'BÁO CÁO & HỆ THỐNG',
      items: [
        { id: 'dashboard', label: 'Tổng Quan Dashboard', icon: LayoutDashboard, desc: 'Biểu đồ sản lượng & KPI' },
        { id: 'ai-analysis', label: 'AI Phân Tích Thông Minh', icon: BrainCircuit, desc: 'Trợ lý tối ưu điều vận' },
        { id: 'history', label: 'Lịch Sử Chuyến Hàng', icon: HistoryIcon, desc: 'Tra cứu dữ liệu cũ' },
        { id: 'audit-logs', label: 'Nhật Ký Audit', icon: HistoryIcon, desc: 'Theo dõi chỉnh sửa' },
        { id: 'archive', label: 'Kho Lưu Trữ Chuyến', icon: ArchiveIcon, desc: `${archivedTrips.length} chuyến đã lưu trữ` },
        { id: 'settings', label: 'Cài Đặt Hệ Thống', icon: Settings, desc: 'Cấu hình định mức & email' },
      ]
    }
  ];

  const mobileBottomTabs = [
    { id: 'dashboard', label: 'Tổng quan', icon: LayoutDashboard },
    { id: 'trips', label: 'Chuyến xe', icon: Truck },
    { id: 'dispatch', label: 'Xếp xe', icon: Move },
    { id: 'fleet-map', label: 'Bản đồ', icon: Navigation },
    { 
      id: '__more__', 
      label: 'Tất cả', 
      icon: Grid, 
      hasBadge: urgentMaintenanceCount > 0 || hasDriverExceedingAvg,
      isSubTabActive: !['dashboard', 'trips', 'dispatch', 'fleet-map'].includes(activeTab)
    },
  ];

  
  
  const getFilteredTripsForHeader = () => {
    return trips.filter(t => {
      if (globalCargoFilter !== 'all') {
        const uType = t.unitType || 'bao25';
        if (uType !== globalCargoFilter) return false;
      }
      if (globalFilterMode === 'day' && t.date !== globalFilterDateStr) return false;
      if (globalFilterMode === 'month' && t.date.substring(0, 7) !== globalFilterDateStr.substring(0, 7)) return false;
      if (globalFilterMode === 'year' && t.date.substring(0, 4) !== globalFilterDateStr.substring(0, 4)) return false;
      if (globalFilterMode === 'week') {
        const { start, end } = getWeekRange(globalFilterDateStr);
        if (t.date < start || t.date > end) return false;
      }
      if (globalFilterMode === 'range' && (t.date < globalFilterStartDate || t.date > globalFilterEndDate)) return false;
      return true;
    });
  };
  const filteredHeaderTrips = getFilteredTripsForHeader();

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard': return (
        <Dashboard 
          trips={trips} 
          customers={customers} 
          vehicles={vehicles}
          setVehicles={setVehicles}
          maintenanceRecords={maintenanceRecords}
          drivers={drivers}
          helpers={helpers}
          inspections={inspections}
          setInspections={setInspections}
          onNavigateToMaintenance={() => setActiveTab('fleet-maintenance')}
          onNavigateToTab={(tab) => setActiveTab(tab)}
          settings={settings} 
          setSettings={setSettings}
          globalFilterMode={globalFilterMode} 
          setGlobalFilterMode={setGlobalFilterMode} 
          globalFilterDateStr={globalFilterDateStr} 
          setGlobalFilterDateStr={setGlobalFilterDateStr} 
          globalFilterStartDate={globalFilterStartDate} 
          setGlobalFilterStartDate={setGlobalFilterStartDate} 
          globalFilterEndDate={globalFilterEndDate} 
          setGlobalFilterEndDate={setGlobalFilterEndDate} 
          globalCargoFilter={globalCargoFilter} 
          setGlobalCargoFilter={setGlobalCargoFilter} 
        />
      );
      case 'customers': return (
        <Customers 
          customers={customers} 
          setCustomers={setCustomers} 
          distanceAuditLogs={distanceAuditLogs}
          setDistanceAuditLogs={setDistanceAuditLogs}
          recordDistanceChange={recordDistanceChange}
          drivers={drivers}
        />
      );
      case 'fleet-drivers': return (
        <FleetAndDrivers 
          drivers={drivers} 
          setDrivers={setDrivers} 
          vehicles={vehicles} 
          setVehicles={setVehicles} 
          trips={trips} 
          customers={customers}
          externalCarriers={externalCarriers}
          setExternalCarriers={setExternalCarriers}
          onNavigateToTab={setActiveTab}
        />
      );
      case 'trips': return (
        <Trips 
          trips={trips} 
          setTrips={setTrips} 
          customers={customers} 
          setCustomers={setCustomers} 
          helpers={helpers} 
          setAuditLogs={setAuditLogs} 
          setArchivedTrips={setArchivedTrips} 
          globalFilterMode={globalFilterMode} 
          setGlobalFilterMode={setGlobalFilterMode} 
          globalFilterDateStr={globalFilterDateStr} 
          setGlobalFilterDateStr={setGlobalFilterDateStr} 
          globalFilterStartDate={globalFilterStartDate} 
          setGlobalFilterStartDate={setGlobalFilterStartDate} 
          globalFilterEndDate={globalFilterEndDate} 
          setGlobalFilterEndDate={setGlobalFilterEndDate} 
          globalCargoFilter={globalCargoFilter} 
          setGlobalCargoFilter={setGlobalCargoFilter} 
          drivers={drivers}
          vehicles={vehicles}
          externalCarriers={externalCarriers}
          setExternalCarriers={setExternalCarriers}
          onNavigateToTab={setActiveTab}
        />
      );
      case 'helpers': return <HelpersSchedule helpers={helpers} setHelpers={setHelpers} trips={trips} />;
      case 'driver-stats': return <DriverStats trips={trips} customers={customers} helpers={helpers} settings={settings} />;
      case 'history': return <History trips={trips} customers={customers} helpers={helpers} />;
      case 'audit-logs': return <AuditLogs auditLogs={auditLogs} />;
      case 'dispatch': return (
        <DispatchBoard 
          trips={trips} 
          setTrips={setTrips} 
          customers={customers} 
          helpers={helpers} 
          setAuditLogs={setAuditLogs} 
          settings={settings}
          onNavigateTab={setActiveTab}
          drivers={drivers}
          vehicles={vehicles}
          inspections={inspections}
          setInspections={setInspections}
          externalCarriers={externalCarriers}
          setExternalCarriers={setExternalCarriers}
        />
      );
      case 'fleet-map': return (
        <FleetRouteMap 
          trips={trips} 
          customers={customers} 
          setCustomers={setCustomers}
          helpers={helpers} 
          onOpenZaloDispatch={(driver, date) => {
            setGlobalZaloDriver(driver);
            setGlobalZaloDate(date);
            setIsGlobalZaloOpen(true);
          }}
        />
      );
      case 'fleet-maintenance': return (
        <FleetMaintenance 
          vehicles={vehicles} 
          setVehicles={setVehicles} 
          maintenanceRecords={maintenanceRecords} 
          setMaintenanceRecords={setMaintenanceRecords} 
          trips={trips} 
          customers={customers} 
          settings={settings}
          onNavigateToTab={setActiveTab}
        />
      );
      case 'ai-analysis': return <AIAnalysis trips={trips} customers={customers} helpers={helpers} />;
      case 'tv-tracking': return <TVTracking trips={trips} customers={customers} helpers={helpers} onBack={() => setActiveTab('dashboard')} />;
      case 'archive': return <Archive archivedTrips={archivedTrips} setArchivedTrips={setArchivedTrips} trips={trips} setTrips={setTrips} customers={customers} setAuditLogs={setAuditLogs} />;
      case 'settings': 
        return (
          <SettingsPage 
            settings={settings} 
            setSettings={setSettings} 
            currentTheme={theme}
            onSelectTheme={setTheme}
            isDarkMode={isDarkMode}
            onToggleDarkMode={() => setIsDarkMode(!isDarkMode)}
            density={density}
            onToggleDensity={toggleDensity}
            trips={trips}
            customers={customers}
            vehicles={vehicles}
            maintenanceRecords={maintenanceRecords}
            drivers={drivers}
            helpers={helpers}
          />
        );
      default: return (
        <Dashboard 
          trips={trips} 
          customers={customers} 
          vehicles={vehicles}
          setVehicles={setVehicles}
          maintenanceRecords={maintenanceRecords}
          drivers={drivers}
          helpers={helpers}
          inspections={inspections}
          setInspections={setInspections}
          onNavigateToMaintenance={() => setActiveTab('fleet-maintenance')}
          onNavigateToTab={(tab) => setActiveTab(tab)}
          settings={settings} 
          setSettings={setSettings}
          globalFilterMode={globalFilterMode} 
          setGlobalFilterMode={setGlobalFilterMode} 
          globalFilterDateStr={globalFilterDateStr} 
          setGlobalFilterDateStr={setGlobalFilterDateStr} 
          globalFilterStartDate={globalFilterStartDate} 
          setGlobalFilterStartDate={setGlobalFilterStartDate} 
          globalFilterEndDate={globalFilterEndDate} 
          setGlobalFilterEndDate={setGlobalFilterEndDate} 
          globalCargoFilter={globalCargoFilter} 
          setGlobalCargoFilter={setGlobalCargoFilter} 
        />
      );
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 font-sans flex flex-col lg:flex-row antialiased">
      <Toaster position="top-right" />

      {/* Modern Bright Executive Mobile & Tablet App Header */}
      <div className="lg:hidden bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 px-3 sm:px-4 py-2 sm:py-2.5 flex justify-between items-center shrink-0 border-b border-slate-200 dark:border-slate-800 shadow-2xs z-30 print:hidden">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-primary-600 text-white flex items-center justify-center shrink-0 shadow-2xs">
            <Truck size={15} />
          </div>
          <div>
            <h1 className="text-xs sm:text-sm font-black tracking-tight uppercase leading-tight text-slate-900 dark:text-white flex items-center gap-1.5">
              <span>Đội Xe System</span>
            </h1>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
              <span className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 font-bold truncate max-w-[130px] sm:max-w-[180px]">
                {currentTab.label}
              </span>
            </div>
          </div>
        </div>

        {/* Quick summary for tablet */}
        <div className="hidden sm:flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] text-slate-700 dark:text-slate-300">
          <span><b>{filteredHeaderTrips.length}</b> chuyến</span>
          <span className="opacity-40">·</span>
          <span><b>{filteredHeaderTrips.reduce((s, t) => s + t.bags, 0)}</b> bao</span>
        </div>

        <div className="flex items-center gap-1 sm:gap-1.5">
          {/* 1-click PWA Install Button */}
          <PWAInstallButton compact />

          {/* Quick Density Switcher */}
          <button
            onClick={toggleDensity}
            className={`p-1.5 rounded-lg border text-xs font-bold transition-all cursor-pointer ${
              density === 'compact'
                ? 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300'
                : 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300'
            }`}
            title="Đổi mật độ hiển thị (Siêu gọn / Tiêu chuẩn)"
          >
            <Minimize2 size={14} />
          </button>

          {/* Quick Search & Command Palette */}
          <button
            onClick={() => setIsCommandPaletteOpen(true)}
            className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            title="Tìm kiếm & lệnh (Ctrl+K)"
          >
            <Search size={16} />
          </button>

          {/* Theme/Dark Mode Toggle */}
          <button 
            onClick={() => setIsDarkMode(!isDarkMode)}
            className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            title={isDarkMode ? 'Chuyển sang nền sáng' : 'Chuyển sang nền tối'}
          >
            {isDarkMode ? <Sun size={16} className="text-amber-500" /> : <Moon size={16} className="text-blue-600" />}
          </button>

          {/* Mobile & Tablet Drawer Menu Button */}
          <button 
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} 
            className="p-1.5 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors relative cursor-pointer"
            title="Mở toàn bộ danh mục"
          >
            {isMobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
            {(urgentMaintenanceCount > 0 || hasDriverExceedingAvg) && (
              <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-amber-400" />
            )}
          </button>
        </div>
      </div>

      {/* Desktop Persistent Sidebar (Only on large screens >= 1024px) */}
      <div className={`hidden ${isFocusMode ? 'lg:hidden' : 'lg:flex'} flex-col ${isSidebarCollapsed ? 'w-20' : 'w-64'} bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 flex-shrink-0 border-r border-slate-200/90 dark:border-slate-800 transition-all duration-300 z-20 print:hidden shadow-2xs`}>
        {/* Sidebar Header */}
        <div className={`py-3.5 border-b border-slate-200/80 dark:border-slate-800 flex items-center ${isSidebarCollapsed ? 'px-2 flex-col gap-2 justify-center' : 'px-4 justify-between'}`}>
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-sky-50 dark:bg-sky-950/80 border border-sky-200 dark:border-sky-800/80 flex items-center justify-center text-sky-600 dark:text-sky-300 shrink-0 shadow-2xs">
              <Truck size={17} />
            </div>
            {!isSidebarCollapsed && (
              <div className="min-w-0">
                <h1 className="font-black text-xs tracking-tight text-slate-900 dark:text-white uppercase leading-none truncate">
                  Đội Xe System
                </h1>
                <p className="text-slate-500 dark:text-slate-400 text-[9px] mt-1 font-semibold uppercase tracking-wider truncate">Logistics & Vận Tải</p>
              </div>
            )}
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {/* Collapse/Expand Toggle Button */}
            <button
              onClick={toggleSidebarCollapse}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800 transition-colors cursor-pointer"
              title={isSidebarCollapsed ? "Mở rộng thanh menu" : "Thu gọn thanh menu"}
            >
              {isSidebarCollapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
            </button>
          </div>
        </div>

        {/* Navigation List Organized by 3 Clear Operational Groups */}
        <nav className={`flex-1 py-3 overflow-y-auto touch-scroll ${isSidebarCollapsed ? 'px-2 space-y-1' : 'px-3 space-y-4'}`}>
          {isSidebarCollapsed ? (
            <ul className="space-y-1">
              {menuItems.map(item => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <li key={`collapsed-${item.id}`}>
                    <button
                      onClick={() => {
                        setActiveTab(item.id);
                        setIsMobileMenuOpen(false);
                      }}
                      className={`w-full flex flex-col items-center justify-center py-2 px-1 rounded-xl text-center transition-all relative group cursor-pointer ${
                        isActive 
                          ? 'bg-sky-50 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300 font-black border border-sky-200 dark:border-sky-800 shadow-2xs' 
                          : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                      }`}
                      title={item.label}
                    >
                      <Icon size={18} className={isActive ? 'text-sky-600 dark:text-sky-400' : 'text-slate-500 group-hover:scale-110 transition-transform'} />
                      <span className="text-[10px] mt-1 font-semibold leading-none truncate max-w-[62px]">
                        {item.label.split(' ')[0]}
                      </span>

                      {item.id === 'driver-stats' && hasDriverExceedingAvg && (
                        <span className="absolute top-1.5 right-2 w-2 h-2 rounded-full bg-red-500"></span>
                      )}
                      {item.id === 'fleet-maintenance' && urgentMaintenanceCount > 0 && (
                        <span className="absolute top-1 right-1.5 px-1 py-0.2 rounded-full text-[9px] font-black bg-amber-500 text-white shadow-xs leading-none">
                          {urgentMaintenanceCount}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            menuCategories.map((cat, catIdx) => {
              // Accent tag colors based on category index matching user reference image
              const headerBadges = [
                'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800',
                'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
                'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800'
              ];
              const badgeClass = headerBadges[catIdx % headerBadges.length];

              return (
                <div key={`desktop-cat-${catIdx}`} className="space-y-1">
                  <div className="flex items-center gap-1.5 px-2 py-0.5 mb-1">
                    <span className={`text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded border ${badgeClass}`}>
                      {catIdx + 1}. {cat.title.split(' ')[0]}
                    </span>
                    <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider truncate">
                      {cat.title.replace(/^[^\s]+\s*/, '')}
                    </span>
                  </div>
                  <ul className="space-y-0.5">
                    {cat.items.map(item => {
                      const Icon = item.icon;
                      const isActive = activeTab === item.id;
                      return (
                        <li key={`desktop-item-${item.id}`}>
                          <button
                            onClick={() => {
                              setActiveTab(item.id);
                              setIsMobileMenuOpen(false);
                            }}
                            className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs transition-all duration-150 relative cursor-pointer ${
                              isActive 
                                ? 'bg-sky-50/90 dark:bg-sky-950/70 text-sky-800 dark:text-sky-200 font-bold border border-sky-200/90 dark:border-sky-800 shadow-2xs' 
                                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100/80 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className={`p-1 rounded-lg ${isActive ? 'text-sky-600 dark:text-sky-400 bg-white dark:bg-slate-900 shadow-2xs' : 'text-slate-400'}`}>
                                <Icon size={15} />
                              </div>
                              <span className="truncate">{item.label}</span>
                            </div>
                            {item.hasAlert && (
                              <span className="w-2 h-2 rounded-full bg-red-500 shrink-0"></span>
                            )}
                            {typeof item.badge === 'number' && item.badge > 0 && (
                              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-black bg-amber-500 text-white shadow-xs shrink-0 tabular-nums">
                                {item.badge}
                              </span>
                            )}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })
          )}
        </nav>
      </div>

      {/* Mobile & Tablet Slide-Over Sheet Drawer */}
      {isMobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          {/* Backdrop */}
          <div 
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs transition-opacity"
            onClick={() => setIsMobileMenuOpen(false)}
          />

          {/* Drawer Panel */}
          <div className="relative ml-auto w-full max-w-[320px] sm:max-w-[380px] bg-slate-900 text-white flex flex-col h-full shadow-2xl z-10 animate-fade-in">
            <div className="p-4 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-primary-600 flex items-center justify-center text-white">
                  <Truck size={18} />
                </div>
                <div>
                  <h3 className="font-extrabold text-sm text-white uppercase tracking-wider">Danh Mục Hệ Thống</h3>
                  <p className="text-[10px] text-slate-400">Đang xem: <b className="text-primary-300">{currentTab.label}</b></p>
                </div>
              </div>
              <button
                onClick={() => setIsMobileMenuOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-4 touch-scroll">
              {menuCategories.map((cat, idx) => (
                <div key={`mob-cat-${idx}`} className="space-y-1">
                  <span className="text-[10px] font-extrabold uppercase tracking-widest text-slate-500 block px-2.5 py-0.5">
                    {cat.title}
                  </span>
                  <div className="space-y-0.5">
                    {cat.items.map(item => {
                      const Icon = item.icon;
                      const isActive = activeTab === item.id;
                      return (
                        <button
                          key={`mob-item-${item.id}`}
                          onClick={() => {
                            setActiveTab(item.id);
                            setIsMobileMenuOpen(false);
                          }}
                          className={`w-full flex items-center justify-between p-2.5 rounded-xl text-left transition-all cursor-pointer ${
                            isActive 
                              ? 'bg-primary-600 text-white font-bold shadow-xs' 
                              : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <div className={`p-1.5 rounded-lg ${isActive ? 'bg-white/20' : 'bg-slate-800 text-slate-300'}`}>
                              <Icon size={16} />
                            </div>
                            <div>
                              <div className="text-xs font-bold leading-tight">{item.label}</div>
                              <div className={`text-[10px] ${isActive ? 'text-white/80' : 'text-slate-500'}`}>{item.desc}</div>
                            </div>
                          </div>
                          {item.hasAlert && (
                            <span className="w-2 h-2 rounded-full bg-red-500 shrink-0" />
                          )}
                          {typeof item.badge === 'number' && item.badge > 0 && (
                            <span className="px-1.5 py-0.5 rounded-full text-[9px] font-black bg-amber-500 text-white shrink-0 tabular-nums">
                              {item.badge}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}

              {/* Drawer Quick Controls */}
              <div className="p-3 bg-slate-800/90 rounded-xl border border-slate-700/80 space-y-2.5 mt-2">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-300">Skin Giao Diện</span>
                    <span className="text-[10px] text-primary-400 font-bold truncate max-w-[150px]">
                      {THEME_SKINS.find(s => s.id === normalizeTheme(theme))?.name}
                    </span>
                  </div>
                  <div className="grid grid-cols-5 gap-1.5 pt-1">
                    {THEME_SKINS.map(s => {
                      const isSel = normalizeTheme(theme) === s.id;
                      return (
                        <button
                          key={`drawer-theme-${s.id}`}
                          onClick={() => {
                            setTheme(s.id);
                            toast.success(`Đã chọn: ${s.name}`);
                          }}
                          className={`p-1.5 rounded-lg border flex flex-col items-center gap-1 transition-all cursor-pointer ${
                            isSel
                              ? 'border-primary-400 bg-slate-700/90 ring-2 ring-primary-500/30'
                              : 'border-slate-700 bg-slate-900/60 hover:bg-slate-700/40'
                          }`}
                          title={`${s.name} - ${s.tagline}`}
                        >
                          <span 
                            className="w-4 h-4 rounded-full border border-white/40 shadow-xs shrink-0"
                            style={{ backgroundColor: s.primaryColor }}
                          />
                          <span className="text-[8px] font-bold text-slate-300 truncate max-w-full leading-none">
                            {s.badge.split(' ')[0]}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-700/60">
                  <span className="text-[11px] font-bold text-slate-300">Chế độ hiển thị</span>
                  <button
                    onClick={() => setIsDarkMode(!isDarkMode)}
                    className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-900 rounded-lg text-[11px] font-bold text-slate-200 border border-slate-700 cursor-pointer"
                  >
                    {isDarkMode ? <Sun size={13} className="text-amber-400" /> : <Moon size={13} className="text-blue-400" />}
                    <span>{isDarkMode ? 'Nền sáng' : 'Nền tối'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 overflow-hidden flex flex-col h-screen print:h-auto print:overflow-visible">
        {/* Desktop Header (Only on screens >= 1024px) */}
        <header className={`bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 px-5 py-2.5 justify-between items-center shrink-0 hidden lg:flex border-b border-slate-200 dark:border-slate-800 shadow-2xs print:hidden ${isFocusMode ? 'h-12 py-1.5' : ''}`}>
          <div className="flex items-center gap-3 min-w-0">
            {/* Sidebar toggle button */}
            {!isFocusMode && (
              <button
                onClick={toggleSidebarCollapse}
                className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors shrink-0 cursor-pointer"
                title={isSidebarCollapsed ? "Mở rộng thanh menu" : "Thu gọn thanh menu để tăng diện tích hiển thị"}
              >
                {isSidebarCollapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
              </button>
            )}

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-black tracking-tight uppercase truncate text-slate-900 dark:text-white">
                  Hệ Thống Điều Phối Vận Tải
                </h1>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800">
                  {currentTab.label}
                </span>
              </div>
              {!isFocusMode && <p className="text-[11px] text-slate-500 dark:text-slate-400">Chu kỳ tuần vận hành: Thứ 5 → Thứ 4 hàng tuần</p>}
            </div>
          </div>

          <div className="flex gap-2 items-center shrink-0">
            {/* 1-click PWA Install Button */}
            <PWAInstallButton />

            {/* Quick Search & Command Palette Button */}
            <button
              onClick={() => setIsCommandPaletteOpen(true)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200 text-xs font-semibold transition-all shadow-2xs cursor-pointer"
              title="Mở thanh tìm kiếm & lệnh nhanh (Ctrl+K)"
            >
              <Search size={14} className="text-primary-600" />
              <span className="hidden xl:inline">Tìm kiếm</span>
              <kbd className="px-1 py-0.2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-[9px] text-slate-500 font-mono">Ctrl+K</kbd>
            </button>

            {!isFocusMode && (
              <div className="hidden xl:flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800/80 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs tabular-nums">
                <span className="font-bold text-slate-800 dark:text-slate-100 font-mono">{filteredHeaderTrips.length}</span>
                <span className="text-slate-400">chuyến</span>
                <span className="text-slate-300 dark:text-slate-600">·</span>
                <span className="font-bold text-slate-800 dark:text-slate-100 font-mono">{filteredHeaderTrips.reduce((s, t) => s + t.bags, 0).toLocaleString()}</span>
                <span className="text-slate-400">bao</span>
              </div>
            )}

            {/* Direct Focus Exit Chip when active */}
            {isFocusMode && (
              <button
                onClick={() => setIsFocusMode(false)}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-bold text-xs transition-colors cursor-pointer bg-amber-500 text-slate-950 hover:bg-amber-400 shadow-2xs"
                title="Thoát chế độ tập trung"
              >
                <Focus size={14} />
                <span className="uppercase text-[11px]">Thoát Tập Trung</span>
              </button>
            )}

            {/* Consolidated Appearance & Workspace Popover */}
            <div className="relative" ref={appearanceMenuRef}>
              <button
                type="button"
                onClick={() => setIsAppearanceMenuOpen(prev => !prev)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                  isAppearanceMenuOpen
                    ? 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border-sky-300 dark:border-sky-700'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 border-slate-200 dark:border-slate-700'
                }`}
                title="Tùy chỉnh Giao diện, Chủ đề màu, Nền tối & Mật độ"
              >
                <Palette size={14} className="text-primary-600 dark:text-primary-400" />
                <span>Giao diện</span>
                <ChevronDown size={13} className={`transition-transform ${isAppearanceMenuOpen ? 'rotate-180' : ''}`} />
              </button>

              {isAppearanceMenuOpen && (
                <div className="absolute right-0 mt-2 w-72 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-xl p-3.5 z-50 space-y-3">
                  {/* Dark Mode */}
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-200">Chế độ nền</span>
                    <button
                      type="button"
                      onClick={() => setIsDarkMode(!isDarkMode)}
                      className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 cursor-pointer transition-colors"
                    >
                      {isDarkMode ? <Sun size={14} className="text-amber-500" /> : <Moon size={14} className="text-blue-600" />}
                      <span>{isDarkMode ? 'Đang bật Nền tối' : 'Đang bật Nền sáng'}</span>
                    </button>
                  </div>

                  {/* Density */}
                  <div className="flex items-center justify-between pt-2.5 border-t border-slate-100 dark:border-slate-800">
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-200">Mật độ hiển thị</span>
                    <button
                      type="button"
                      onClick={toggleDensity}
                      className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold border cursor-pointer transition-colors ${
                        density === 'compact'
                          ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <Minimize2 size={13} />
                      <span>{density === 'compact' ? 'Siêu gọn' : 'Tiêu chuẩn'}</span>
                    </button>
                  </div>

                  {/* Theme Skins */}
                  <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-200">Chủ đề màu sắc</span>
                      <span className="text-[10px] font-bold text-primary-600 dark:text-primary-400">
                        {THEME_SKINS.find(s => s.id === normalizeTheme(theme))?.vietnameseName}
                      </span>
                    </div>
                    <div className="grid grid-cols-5 gap-1.5">
                      {THEME_SKINS.map(s => {
                        const isSel = normalizeTheme(theme) === s.id;
                        return (
                          <button
                            key={`header-skin-${s.id}`}
                            type="button"
                            onClick={() => {
                              setTheme(s.id);
                              toast.success(`Đã đổi giao diện: ${s.name}`);
                            }}
                            className={`p-1.5 rounded-xl border flex flex-col items-center gap-1 transition-all cursor-pointer ${
                              isSel
                                ? 'border-primary-500 bg-primary-50 dark:bg-primary-950/60 ring-2 ring-primary-500/20'
                                : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700'
                            }`}
                            title={`${s.vietnameseName} (${s.name})`}
                          >
                            <span
                              className="w-4 h-4 rounded-full border border-white/60 shadow-2xs flex items-center justify-center"
                              style={{ backgroundColor: s.primaryColor }}
                            >
                              {isSel && <Check size={10} className="text-white" />}
                            </span>
                            <span className="text-[9px] font-bold text-slate-600 dark:text-slate-300 truncate max-w-full leading-none">
                              {s.badge.split(' ')[0]}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Focus Mode */}
                  <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => {
                        setIsFocusMode(prev => !prev);
                        setIsAppearanceMenuOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                        isFocusMode
                          ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-700'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <Focus size={14} />
                        Chế độ tập trung (Ẩn sidebar)
                      </span>
                      <span className="text-[10px] uppercase">{isFocusMode ? 'Đang bật' : 'Tắt'}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Content View with bottom safe area for mobile & tablet */}
        <main className="flex-1 p-3 sm:p-5 pb-24 lg:pb-5 overflow-y-auto touch-scroll print:overflow-visible print:p-0">
          {renderContent()}
        </main>
      </div>

      {/* Mobile & Tablet Ergonomic Bottom Navigation Bar */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 shadow-[0_-4px_20px_rgba(0,0,0,0.08)] px-2 sm:px-8 py-1.5 sm:py-2 flex items-center justify-around safe-area-bottom print:hidden">
        {mobileBottomTabs.map(tab => {
          const Icon = tab.icon;
          const isDirectActive = activeTab === tab.id;
          const isMoreTab = tab.id === '__more__';
          const isHighlighted = isDirectActive || (isMoreTab && tab.isSubTabActive);

          return (
            <button
              key={`bottom-nav-${tab.id}`}
              onClick={() => {
                if (isMoreTab) {
                  setIsMobileMenuOpen(!isMobileMenuOpen);
                } else {
                  setActiveTab(tab.id);
                  setIsMobileMenuOpen(false);
                }
              }}
              className={`flex-1 py-1 sm:py-1.5 px-1 sm:px-3 flex flex-col items-center justify-center rounded-xl transition-all relative cursor-pointer ${
                isHighlighted
                  ? 'text-primary-600 dark:text-primary-400 font-extrabold'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
              }`}
            >
              <div className={`p-1 sm:p-1.5 rounded-lg transition-transform ${isHighlighted ? 'scale-110 bg-primary-50 dark:bg-primary-950/60' : ''}`}>
                <Icon size={20} />
              </div>
              <span className="text-[10px] sm:text-xs mt-0.5 leading-none font-bold">
                {isMoreTab && tab.isSubTabActive ? currentTab.label : tab.label}
              </span>

              {/* Notification / Alert Dot */}
              {tab.hasBadge && (
                <span className="absolute top-1 sm:top-1.5 right-3 sm:right-6 w-2 h-2 rounded-full bg-amber-500" />
              )}
            </button>
          );
        })}
      </div>

      {/* Universal Command Palette Modal */}
      <CommandPaletteModal
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        trips={trips}
        customers={customers}
        setActiveTab={setActiveTab}
        onOpenAddTrip={() => setActiveTab('trips')}
        onOpenSmartCluster={() => setIsGlobalClusterOpen(true)}
        onOpenZaloDispatch={(driver) => {
          setGlobalZaloDriver(driver);
          setIsGlobalZaloOpen(true);
        }}
        isDarkMode={isDarkMode}
        setIsDarkMode={setIsDarkMode}
        isFocusMode={isFocusMode}
        setIsFocusMode={setIsFocusMode}
      />

      {/* Global Zalo Dispatch Modal */}
      <ZaloDispatchModal
        isOpen={isGlobalZaloOpen}
        onClose={() => setIsGlobalZaloOpen(false)}
        trips={trips}
        customers={customers}
        helpers={helpers}
        initialDriver={globalZaloDriver}
        initialDate={globalZaloDate}
        settings={settings}
        onNavigateToSettings={() => setActiveTab('settings')}
      />

      {/* Global Smart Cluster Modal */}
      <SmartClusterModal
        isOpen={isGlobalClusterOpen}
        onClose={() => setIsGlobalClusterOpen(false)}
        trips={trips}
        setTrips={setTrips}
        customers={customers}
        setAuditLogs={setAuditLogs}
      />

      {/* Offline Status Banner */}
      <OfflineIndicator />
    </div>
  );
}
