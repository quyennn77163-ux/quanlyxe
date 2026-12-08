import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Search, X, Truck, Users, Package, MapPin, Navigation, 
  ArrowRight, Sparkles, LayoutDashboard, Move, Calendar, 
  History, Settings, BrainCircuit, Monitor, Moon, Sun, 
  Focus, Copy, Check, MessageSquare, Wrench, ShieldCheck,
  FileSpreadsheet, Download
} from 'lucide-react';
import { Trip, Customer } from '../types';
import toast from 'react-hot-toast';
import { exportTripsToExcel, exportTripsToCSV } from '../utils/exportExcel';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  trips: Trip[];
  customers: Customer[];
  setActiveTab: (tab: string) => void;
  onOpenAddTrip?: () => void;
  onOpenSmartCluster?: () => void;
  onOpenZaloDispatch?: (driverName?: string) => void;
  isDarkMode: boolean;
  setIsDarkMode: (val: boolean | ((prev: boolean) => boolean)) => void;
  isFocusMode: boolean;
  setIsFocusMode: (val: boolean | ((prev: boolean) => boolean)) => void;
}

export default function CommandPaletteModal({
  isOpen,
  onClose,
  trips,
  customers,
  setActiveTab,
  onOpenAddTrip,
  onOpenSmartCluster,
  onOpenZaloDispatch,
  isDarkMode,
  setIsDarkMode,
  isFocusMode,
  setIsFocusMode
}: Props) {
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<'all' | 'pages' | 'drivers' | 'customers' | 'trips' | 'actions'>('all');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);
  const todayTrips = useMemo(() => trips.filter(t => t.date === todayStr), [trips, todayStr]);

  // Unique drivers list with today stats
  const driverItems = useMemo(() => {
    const driverSet = new Set<string>(["Thắng", "Sương", "Thuận", "Tình", "Hưng", "Tường", "Thu"]);
    trips.forEach(t => { if (t.driver && t.driver !== "Chưa xếp xe") driverSet.add(t.driver); });
    
    return Array.from(driverSet).map(driver => {
      const dTrips = todayTrips.filter(t => t.driver === driver);
      const bags = dTrips.reduce((s, t) => s + (Number(t.bags) || 0), 0);
      return {
        type: 'driver' as const,
        id: `driver-${driver}`,
        title: `Tài xế ${driver}`,
        subtitle: `Hôm nay: ${dTrips.length} chuyến | ${bags.toLocaleString()} bao`,
        icon: Truck,
        action: () => {
          setActiveTab('driver-stats');
          toast.success(`Đã chuyển đến thống kê tài xế: ${driver}`);
          onClose();
        }
      };
    });
  }, [trips, todayTrips, setActiveTab, onClose]);

  // Page navigation items
  const pageItems = useMemo(() => [
    { type: 'pages' as const, id: 'p-dashboard', title: 'Tổng quan (Dashboard)', subtitle: 'Báo cáo thống kê, biểu đồ sản lượng & chi phí', icon: LayoutDashboard, tab: 'dashboard' },
    { type: 'pages' as const, id: 'p-trips', title: 'Quản lý Chuyến xe', subtitle: 'Danh sách, phân bổ và cập nhật chuyến hàng', icon: Truck, tab: 'trips' },
    { type: 'pages' as const, id: 'p-dispatch', title: 'Bảng Điều Phối (Xếp xe)', subtitle: 'Kéo thả chuyến, phân tài xế, gợi ý ghép chuyến', icon: Move, tab: 'dispatch' },
    { type: 'pages' as const, id: 'p-fleet-map', title: 'Bản Đồ Số Lộ Trình Xe', subtitle: 'Xem bản đồ vệ tinh/số các điểm giao & cung đường xe chạy', icon: Navigation, tab: 'fleet-map' },
    { type: 'pages' as const, id: 'p-fleet-maintenance', title: 'Dự Báo Bảo Trì & Đội Xe', subtitle: 'Dự báo bảo dưỡng theo KM tích lũy so với định mức hãng (Hino, Isuzu, Hyundai, Thaco)', icon: Wrench, tab: 'fleet-maintenance' },
    { type: 'pages' as const, id: 'p-tv-tracking', title: 'Màn hình TV Theo Dõi', subtitle: 'Chế độ hiển thị toàn màn hình phòng điều vận', icon: Monitor, tab: 'tv-tracking' },
    { type: 'pages' as const, id: 'p-customers', title: 'Danh mục Khách hàng', subtitle: 'Quản lý tọa độ GPS, khoảng cách Google Maps', icon: Users, tab: 'customers' },
    { type: 'pages' as const, id: 'p-helpers', title: 'Lịch Lơ xe', subtitle: 'Bố trí và đối soát công nhật lơ xe', icon: Calendar, tab: 'helpers' },
    { type: 'pages' as const, id: 'p-driver-stats', title: 'Đối Soát Tài Xế', subtitle: 'Kiểm toán số KM, phụ cấp, định mức dầu', icon: ShieldCheck, tab: 'driver-stats' },
    { type: 'pages' as const, id: 'p-ai-analysis', title: 'AI Phân Tích & Dự Báo', subtitle: 'Kế hoạch tuần & dự báo nhu cầu điều phối xe', icon: BrainCircuit, tab: 'ai-analysis' },
    { type: 'pages' as const, id: 'p-history', title: 'Lịch sử Vận hành', subtitle: 'Tra cứu chuyến xe theo ngày & tài xế', icon: History, tab: 'history' },
    { type: 'pages' as const, id: 'p-settings', title: 'Cài Đặt Hệ Thống', subtitle: 'Định mức KM, giá dầu diesel, chu kỳ bảo dưỡng', icon: Settings, tab: 'settings' },
  ].map(p => ({
    ...p,
    action: () => {
      setActiveTab(p.tab);
      onClose();
    }
  })), [setActiveTab, onClose]);

  // Quick Action items
  const actionItems = useMemo(() => [
    {
      type: 'actions' as const,
      id: 'a-add-trip',
      title: 'Tạo chuyến xe mới',
      subtitle: 'Thêm đơn giao hàng nhanh với khách hàng & tài xế',
      icon: Package,
      action: () => {
        onClose();
        if (onOpenAddTrip) onOpenAddTrip();
        else setActiveTab('trips');
      }
    },
    {
      type: 'actions' as const,
      id: 'a-smart-cluster',
      title: 'Ghép chuyến thông minh (Smart Cluster)',
      subtitle: 'Tự động quét các khách cùng tuyến để tối ưu chi phí & KM',
      icon: Sparkles,
      action: () => {
        onClose();
        if (onOpenSmartCluster) onOpenSmartCluster();
        else setActiveTab('dispatch');
      }
    },
    {
      type: 'actions' as const,
      id: 'a-zalo-dispatch',
      title: 'Xuất Lệnh Điều Xe Zalo / SMS',
      subtitle: 'Tạo tin nhắn lộ trình chi tiết có link Maps gửi tài xế',
      icon: MessageSquare,
      action: () => {
        onClose();
        if (onOpenZaloDispatch) onOpenZaloDispatch();
        else setActiveTab('dispatch');
      }
    },
    {
      type: 'actions' as const,
      id: 'a-export-trips-excel',
      title: 'Xuất Dữ Liệu Chuyến Xe ra File Excel (.xlsx)',
      subtitle: `Tải toàn bộ ${trips.length} chuyến xe với đầy đủ số bao, khối lượng, KM, lơ xe ra file Excel`,
      icon: FileSpreadsheet,
      action: () => {
        onClose();
        try {
          if (trips.length === 0) {
            toast.error('Chưa có dữ liệu chuyến xe để xuất Excel.');
            return;
          }
          exportTripsToExcel(trips, customers, [], {
            filename: `Danh_Sach_Chuyen_Xe_${new Date().toISOString().split('T')[0]}.xlsx`
          });
          toast.success(`Đã xuất thành công ${trips.length} chuyến xe ra file Excel!`);
        } catch (e: any) {
          toast.error(e.message || 'Lỗi xuất file Excel');
        }
      }
    },
    {
      type: 'actions' as const,
      id: 'a-export-trips-csv',
      title: 'Xuất Dữ Liệu Chuyến Xe ra File CSV (.csv UTF-8)',
      subtitle: `Tải toàn bộ ${trips.length} chuyến xe dạng CSV chuẩn UTF-8 tương thích cao`,
      icon: Download,
      action: () => {
        onClose();
        try {
          if (trips.length === 0) {
            toast.error('Chưa có dữ liệu chuyến xe để xuất CSV.');
            return;
          }
          exportTripsToCSV(trips, customers, [], {
            filename: `Danh_Sach_Chuyen_Xe_${new Date().toISOString().split('T')[0]}.csv`
          });
          toast.success(`Đã xuất thành công ${trips.length} chuyến xe ra file CSV!`);
        } catch (e: any) {
          toast.error(e.message || 'Lỗi xuất file CSV');
        }
      }
    },
    {
      type: 'actions' as const,
      id: 'a-forecast-maintenance',
      title: 'Dự Báo Lịch Bảo Trì Đội Xe (Định Mức Hãng)',
      subtitle: 'Xem tiến độ KM tích lũy, các mốc bảo dưỡng 5k, 10k, 20k, 40k & ngày dự kiến đến hạn',
      icon: Wrench,
      action: () => {
        onClose();
        setActiveTab('fleet-maintenance');
      }
    },
    {
      type: 'actions' as const,
      id: 'a-toggle-dark',
      title: isDarkMode ? 'Chuyển sang Giao diện Sáng' : 'Chuyển sang Giao diện Tối (Dark Mode)',
      subtitle: isDarkMode ? 'Light mode thân thiện ban ngày' : 'Dark mode chống mỏi mắt',
      icon: isDarkMode ? Sun : Moon,
      action: () => {
        setIsDarkMode(prev => !prev);
        toast.success(isDarkMode ? 'Đã bật chế độ Sáng' : 'Đã bật chế độ Tối');
        onClose();
      }
    },
    {
      type: 'actions' as const,
      id: 'a-toggle-focus',
      title: isFocusMode ? 'Thoát Chế độ Tập Trung' : 'Bật Chế độ Tập Trung (Focus Mode)',
      subtitle: 'Thu gọn thanh điều hướng để tối đa không gian làm việc',
      icon: Focus,
      action: () => {
        setIsFocusMode(prev => !prev);
        onClose();
      }
    }
  ], [onClose, onOpenAddTrip, onOpenSmartCluster, onOpenZaloDispatch, setActiveTab, isDarkMode, setIsDarkMode, isFocusMode, setIsFocusMode]);

  // Filtered customer items
  const customerItems = useMemo(() => {
    if (!query.trim()) return [];
    const q = query.toLowerCase().trim();
    return customers
      .filter(c => 
        c.name.toLowerCase().includes(q) || 
        (c.code && c.code.toLowerCase().includes(q)) || 
        (c.address && c.address.toLowerCase().includes(q))
      )
      .slice(0, 15)
      .map(c => ({
        type: 'customer' as const,
        id: `cust-${c.id}`,
        title: `${c.code ? `[${c.code}] ` : ''}${c.name}`,
        subtitle: `${c.address} (${c.distanceKm} km)`,
        icon: MapPin,
        action: () => {
          setActiveTab('customers');
          if (c.lat && c.lng) {
            window.open(`https://www.google.com/maps/search/?api=1&query=${c.lat},${c.lng}`, '_blank');
          } else if (c.address) {
            window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(c.address)}`, '_blank');
          }
          onClose();
        }
      }));
  }, [query, customers, setActiveTab, onClose]);

  // Filtered trip items
  const tripItems = useMemo(() => {
    if (!query.trim()) return [];
    const q = query.toLowerCase().trim();
    return trips
      .filter(t => 
        (t.driver && t.driver.toLowerCase().includes(q)) || 
        (t.customerName && t.customerName.toLowerCase().includes(q)) ||
        (t.date && t.date.includes(q)) ||
        (`c${t.tripNumber}`.includes(q))
      )
      .slice(0, 10)
      .map(t => ({
        type: 'trip' as const,
        id: `trip-${t.id}`,
        title: `Chuyến C${t.tripNumber}: ${t.customerName || 'Khách hàng'}`,
        subtitle: `Ngày ${t.date} | Tài xế: ${t.driver} | ${t.bags} bao`,
        icon: Package,
        action: () => {
          setActiveTab('trips');
          onClose();
        }
      }));
  }, [query, trips, setActiveTab, onClose]);

  // Combine and filter items based on category and query
  const displayedItems = useMemo(() => {
    const q = query.toLowerCase().trim();
    let pool: Array<{
      type: string;
      id: string;
      title: string;
      subtitle: string;
      icon: any;
      action: () => void;
    }> = [];

    if (activeCategory === 'all') {
      if (!q) {
        // Default top suggested actions and popular pages
        pool = [...actionItems, ...pageItems.slice(0, 6), ...driverItems.slice(0, 4)];
      } else {
        const filteredPages = pageItems.filter(p => p.title.toLowerCase().includes(q) || p.subtitle.toLowerCase().includes(q));
        const filteredDrivers = driverItems.filter(d => d.title.toLowerCase().includes(q) || d.subtitle.toLowerCase().includes(q));
        const filteredActions = actionItems.filter(a => a.title.toLowerCase().includes(q) || a.subtitle.toLowerCase().includes(q));
        pool = [...filteredActions, ...customerItems, ...filteredDrivers, ...filteredPages, ...tripItems];
      }
    } else if (activeCategory === 'pages') {
      pool = q ? pageItems.filter(p => p.title.toLowerCase().includes(q) || p.subtitle.toLowerCase().includes(q)) : pageItems;
    } else if (activeCategory === 'drivers') {
      pool = q ? driverItems.filter(d => d.title.toLowerCase().includes(q) || d.subtitle.toLowerCase().includes(q)) : driverItems;
    } else if (activeCategory === 'customers') {
      pool = customerItems.length > 0 ? customerItems : customers.slice(0, 20).map(c => ({
        type: 'customer',
        id: `cust-${c.id}`,
        title: `${c.code ? `[${c.code}] ` : ''}${c.name}`,
        subtitle: `${c.address} (${c.distanceKm} km)`,
        icon: MapPin,
        action: () => {
          setActiveTab('customers');
          onClose();
        }
      }));
    } else if (activeCategory === 'trips') {
      pool = tripItems.length > 0 ? tripItems : todayTrips.slice(0, 15).map(t => ({
        type: 'trip',
        id: `trip-${t.id}`,
        title: `Chuyến C${t.tripNumber}: ${t.customerName || 'Khách'}`,
        subtitle: `Hôm nay | Tài xế: ${t.driver} | ${t.bags} bao`,
        icon: Package,
        action: () => {
          setActiveTab('trips');
          onClose();
        }
      }));
    } else if (activeCategory === 'actions') {
      pool = q ? actionItems.filter(a => a.title.toLowerCase().includes(q) || a.subtitle.toLowerCase().includes(q)) : actionItems;
    }

    return pool;
  }, [activeCategory, query, actionItems, pageItems, driverItems, customerItems, tripItems, customers, todayTrips, setActiveTab, onClose]);

  // Key navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex(prev => (prev + 1) % (displayedItems.length || 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex(prev => (prev - 1 + displayedItems.length) % (displayedItems.length || 1));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (displayedItems[selectedIndex]) {
          displayedItems[selectedIndex].action();
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, displayedItems, selectedIndex, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
      <div 
        className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[82vh]"
        onClick={e => e.stopPropagation()}
      >
        {/* Search Input Bar */}
        <div className="flex items-center px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 gap-3">
          <Search className="w-5 h-5 text-primary-600 dark:text-primary-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={e => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            placeholder="Tìm kiếm tài xế, khách hàng, chuyến xe, trang hoặc thao tác nhanh..."
            className="flex-1 bg-transparent text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 outline-none text-base font-medium"
          />
          {query && (
            <button 
              onClick={() => { setQuery(''); inputRef.current?.focus(); }}
              className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-400"
            >
              <X size={16} />
            </button>
          )}
          <kbd className="hidden sm:inline-block px-2 py-0.5 text-xs font-semibold text-slate-500 bg-slate-100 dark:bg-slate-800 dark:text-slate-400 rounded border border-slate-200 dark:border-slate-700 shadow-xs">
            ESC
          </kbd>
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-1.5 px-4 py-2 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/70 overflow-x-auto text-xs font-semibold text-slate-600 dark:text-slate-300">
          {[
            { id: 'all', label: 'Tất cả' },
            { id: 'actions', label: '⚡ Thao tác' },
            { id: 'pages', label: '📑 Điều hướng' },
            { id: 'drivers', label: '🚚 Tài xế' },
            { id: 'customers', label: '👥 Khách hàng' },
            { id: 'trips', label: '📦 Chuyến hàng' }
          ].map(cat => (
            <button
              key={cat.id}
              onClick={() => {
                setActiveCategory(cat.id as any);
                setSelectedIndex(0);
              }}
              className={`px-2.5 py-1 rounded-lg transition-all shrink-0 ${
                activeCategory === cat.id 
                  ? 'bg-primary-600 text-white shadow-xs font-bold' 
                  : 'hover:bg-slate-200/70 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Results List */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {displayedItems.length === 0 ? (
            <div className="py-12 text-center text-slate-400 dark:text-slate-500 text-sm">
              <Search className="w-8 h-8 mx-auto mb-2 opacity-40" />
              Không tìm thấy kết quả nào phù hợp với "{query}"
            </div>
          ) : (
            displayedItems.map((item, idx) => {
              const isSelected = idx === selectedIndex;
              const Icon = item.icon;
              return (
                <div
                  key={item.id}
                  onClick={() => item.action()}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl cursor-pointer transition-all ${
                    isSelected 
                      ? 'bg-primary-50 dark:bg-primary-950/40 text-primary-900 dark:text-primary-100 border border-primary-200 dark:border-primary-800/60 shadow-xs' 
                      : 'hover:bg-slate-100/70 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-200 border border-transparent'
                  }`}
                >
                  <div className={`p-2 rounded-lg shrink-0 ${
                    isSelected 
                      ? 'bg-primary-600 text-white' 
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                  }`}>
                    <Icon size={18} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-sm truncate flex items-center gap-2">
                      {item.title}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {item.subtitle}
                    </div>
                  </div>
                  {isSelected && (
                    <div className="flex items-center gap-1 text-primary-600 dark:text-primary-400 text-xs font-semibold shrink-0">
                      <span>Chọn</span>
                      <ArrowRight size={14} />
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Footer shortcuts */}
        <div className="flex items-center justify-between px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded shadow-xs text-[10px]">↑</kbd>
              <kbd className="px-1.5 py-0.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded shadow-xs text-[10px]">↓</kbd>
              di chuyển
            </span>
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded shadow-xs text-[10px]">Enter</kbd>
              mở
            </span>
          </div>
          <div className="text-primary-600 dark:text-primary-400 font-medium">
            Phím tắt: Ctrl + K
          </div>
        </div>
      </div>
    </div>
  );
}
