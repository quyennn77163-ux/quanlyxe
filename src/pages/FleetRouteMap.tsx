import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Trip, Customer, Helper } from '../types';
import { 
  MapPin, Navigation, Truck, Calendar, Layers, ZoomIn, 
  ZoomOut, RotateCcw, Maximize2, ExternalLink, MessageSquare, 
  Info, CheckCircle, Clock, Fuel, ArrowRight, User, Route,
  Sparkles, AlertTriangle, Eye, ChevronRight, Check
} from 'lucide-react';
import { 
  DEFAULT_WAREHOUSE_COORDS, 
  calculateMultiStopRouteRealKm,
  generateGoogleMapsMultiStopUrl,
  resolveCustomerCoordinates,
  MultiStopRouteResult
} from '../utils/distance';
import MultiStopRouteModal from '../components/MultiStopRouteModal';
import toast from 'react-hot-toast';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

interface Props {
  trips: Trip[];
  customers: Customer[];
  setCustomers?: React.Dispatch<React.SetStateAction<Customer[]>>;
  helpers: Helper[];
  onOpenZaloDispatch?: (driverName?: string, date?: string) => void;
}

const DRIVER_COLORS: Record<string, { bg: string; text: string; hex: string; border: string }> = {
  "Thắng": { bg: "bg-emerald-500", text: "text-emerald-500", hex: "#10b981", border: "border-emerald-500" },
  "Sương": { bg: "bg-indigo-500", text: "text-indigo-500", hex: "#6366f1", border: "border-indigo-500" },
  "Thuận": { bg: "bg-amber-500", text: "text-amber-500", hex: "#f59e0b", border: "border-amber-500" },
  "Tình": { bg: "bg-rose-500", text: "text-rose-500", hex: "#f43f5e", border: "border-rose-500" },
  "Hưng": { bg: "bg-cyan-500", text: "text-cyan-500", hex: "#06b6d4", border: "border-cyan-500" },
  "Tường": { bg: "bg-purple-500", text: "text-purple-500", hex: "#a855f7", border: "border-purple-500" },
  "Thu": { bg: "bg-teal-500", text: "text-teal-500", hex: "#14b8a6", border: "border-teal-500" },
  "default": { bg: "bg-blue-500", text: "text-blue-500", hex: "#3b82f6", border: "border-blue-500" }
};

export default function FleetRouteMap({
  trips,
  customers,
  setCustomers,
  helpers,
  onOpenZaloDispatch
}: Props) {
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [selectedDriver, setSelectedDriver] = useState<string>('all');
  const [mobileTab, setMobileTab] = useState<'map' | 'drivers'>('map');
  const [mapEngine, setMapEngine] = useState<'vector' | 'leaflet'>('vector');
  const [mapTheme, setMapTheme] = useState<'standard' | 'dark' | 'satellite'>('standard');
  const [tileLayerType, setTileLayerType] = useState<'streets' | 'satellite'>('streets');
  const [activeStop, setActiveStop] = useState<{
    trip: Trip;
    customer: Customer;
    stopIndex: number;
    driver: string;
  } | null>(null);

  // Multi-stop route modal inspection state
  const [modalRouteDriver, setModalRouteDriver] = useState<{
    driver: string;
    stops: Customer[];
    trips: Trip[];
  } | null>(null);

  // SVG Pan & Zoom state (for vector mode)
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  // Leaflet map refs
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const leafletMapRef = useRef<L.Map | null>(null);
  const layersGroupRef = useRef<L.LayerGroup | null>(null);

  // Customer map index by ID and Name
  const customerMap = useMemo(() => {
    const map = new Map<string, Customer>();
    customers.forEach(c => {
      map.set(c.id, c);
      if (c.code) map.set(c.code.toLowerCase(), c);
      if (c.name) map.set(c.name.toLowerCase(), c);
    });
    return map;
  }, [customers]);

  // Trips on selected date
  const dateTrips = useMemo(() => {
    return trips.filter(t => t.date === selectedDate);
  }, [trips, selectedDate]);

  // Drivers present on date
  const driversOnDate = useMemo(() => {
    const list = Array.from(new Set(dateTrips.map(t => t.driver).filter(d => Boolean(d) && d !== 'Chưa xếp xe')));
    return list.sort();
  }, [dateTrips]);

  // Group trips by driver and guarantee every stop has valid resolved coordinates
  const routesByDriver = useMemo(() => {
    const grouped: Record<string, Array<{ trip: Trip; customer: Customer }>> = {};

    dateTrips.forEach(t => {
      const d = t.driver || 'Chưa xếp xe';
      if (!grouped[d]) grouped[d] = [];

      // Find customer by ID, code, or name
      let cust = t.customerId ? customerMap.get(t.customerId) : null;
      if (!cust && t.customerName) {
        cust = customerMap.get(t.customerName.toLowerCase()) || null;
      }
      if (!cust) {
        // Fallback synthetic customer so no stop is ever omitted!
        cust = {
          id: t.customerId || t.id,
          name: t.customerName || 'Khách hàng',
          address: t.note || '',
          distanceKm: (t as any).distanceKm || 15
        };
      }

      // CRITICAL FIX FOR 2ND IMAGE:
      // Guarantee coordinates are always resolved (via GPS, KCN landmarks, or radial estimate)
      // This ensures the route polyline and pins 100% ALWAYS appear on the map!
      const resolved = resolveCustomerCoordinates(cust, grouped[d].length);
      const enrichedCust: Customer = {
        ...cust,
        lat: resolved.lat,
        lng: resolved.lng,
        coordsSource: cust.lat ? 'gps' : resolved.source
      };

      grouped[d].push({ trip: t, customer: enrichedCust });
    });

    // Sort by tripNumber
    Object.keys(grouped).forEach(k => {
      grouped[k].sort((a, b) => a.trip.tripNumber - b.trip.tripNumber);
    });

    return grouped;
  }, [dateTrips, customerMap]);

  // Pre-calculate continuous multi-stop route metrics for each driver
  const driverRouteMetrics = useMemo(() => {
    const metrics: Record<string, MultiStopRouteResult> = {};
    Object.entries(routesByDriver).forEach(([driver, stops]) => {
      if (stops.length > 0) {
        const custList = stops.map(s => s.customer);
        metrics[driver] = calculateMultiStopRouteRealKm(custList, DEFAULT_WAREHOUSE_COORDS, true);
      }
    });
    return metrics;
  }, [routesByDriver]);

  // Check how many customers have estimated coords
  const estimatedStopsCount = useMemo(() => {
    let count = 0;
    Object.values(routesByDriver).forEach(stops => {
      stops.forEach(s => {
        const orig = customers.find(c => c.id === s.customer.id || c.name.toLowerCase() === s.customer.name.toLowerCase());
        if (!orig || !orig.lat || orig.lat === 0) {
          count++;
        }
      });
    });
    return count;
  }, [routesByDriver, customers]);

  // Auto save resolved coordinates to customer database
  const handleAutoSaveCoordinates = () => {
    if (!setCustomers) return;
    let saved = 0;
    setCustomers(prev => {
      const next = [...prev];
      Object.values(routesByDriver).forEach(stops => {
        stops.forEach(({ customer }) => {
          const idx = next.findIndex(c => c.id === customer.id || c.name.toLowerCase() === customer.name.toLowerCase());
          if (idx !== -1 && (!next[idx].lat || next[idx].lat === 0)) {
            next[idx] = {
              ...next[idx],
              lat: customer.lat,
              lng: customer.lng,
              coordsSource: 'auto_resolved_anchor'
            };
            saved++;
          }
        });
      });
      return next;
    });
    toast.success(`Đã tự động lưu tọa độ GPS cho ${saved} khách hàng vào hệ thống! Tuyến đường đã sẵn sàng.`);
  };

  // Coordinates bounding box for SVG vector projection
  const { allPoints, bounds } = useMemo(() => {
    const points: Array<{ lat: number; lng: number; label: string; isDepot?: boolean }> = [
      { lat: DEFAULT_WAREHOUSE_COORDS.lat, lng: DEFAULT_WAREHOUSE_COORDS.lng, label: 'Kho Sóng Thần', isDepot: true }
    ];

    Object.entries(routesByDriver).forEach(([driver, stops]) => {
      if (selectedDriver !== 'all' && selectedDriver !== driver) return;
      stops.forEach(({ customer }) => {
        if (customer.lat && customer.lng) {
          points.push({ lat: customer.lat, lng: customer.lng, label: customer.name });
        }
      });
    });

    let minLat = 10.75;
    let maxLat = 11.15;
    let minLng = 106.65;
    let maxLng = 107.05;

    if (points.length > 1) {
      const lats = points.map(p => p.lat);
      const lngs = points.map(p => p.lng);
      minLat = Math.min(...lats) - 0.04;
      maxLat = Math.max(...lats) + 0.04;
      minLng = Math.min(...lngs) - 0.04;
      maxLng = Math.max(...lngs) + 0.04;
    }

    return { allPoints: points, bounds: { minLat, maxLat, minLng, maxLng } };
  }, [routesByDriver, selectedDriver]);

  // Project lat/lng to SVG pixel space
  const project = (lat: number, lng: number) => {
    const w = 1000;
    const h = 700;
    const padding = 70;
    const latSpan = bounds.maxLat - bounds.minLat || 0.1;
    const lngSpan = bounds.maxLng - bounds.minLng || 0.1;
    const x = padding + ((lng - bounds.minLng) / lngSpan) * (w - 2 * padding);
    const y = h - (padding + ((lat - bounds.minLat) / latSpan) * (h - 2 * padding));
    return { x, y };
  };

  const depotPos = project(DEFAULT_WAREHOUSE_COORDS.lat, DEFAULT_WAREHOUSE_COORDS.lng);

  // SVG Pan handlers
  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
  };
  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    setPan({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
  };
  const handleMouseUp = () => setIsDragging(false);
  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  // LEAFLET MAP INITIALIZATION & RENDERING (Safe Sandbox Mode)
  useEffect(() => {
    if (mapEngine !== 'leaflet') {
      if (leafletMapRef.current) {
        try {
          leafletMapRef.current.remove();
        } catch {}
        leafletMapRef.current = null;
        layersGroupRef.current = null;
      }
      return;
    }

    if (!mapContainerRef.current) return;

    try {
      // Clear any prior leaflet ID to prevent "Map container is already initialized"
      if ((mapContainerRef.current as any)._leaflet_id) {
        (mapContainerRef.current as any)._leaflet_id = null;
      }

      if (!leafletMapRef.current) {
        const map = L.map(mapContainerRef.current, {
          center: [DEFAULT_WAREHOUSE_COORDS.lat, DEFAULT_WAREHOUSE_COORDS.lng],
          zoom: 12,
          zoomControl: false
        });
        L.control.zoom({ position: 'topright' }).addTo(map);
        layersGroupRef.current = L.layerGroup().addTo(map);
        leafletMapRef.current = map;

        setTimeout(() => {
          try {
            map.invalidateSize();
          } catch {}
        }, 150);
      }

      const map = leafletMapRef.current;
      const layerGroup = layersGroupRef.current;
      if (!map || !layerGroup) return;

      // Update tile layer
      map.eachLayer((layer) => {
        if (layer instanceof L.TileLayer) {
          map.removeLayer(layer);
        }
      });

      if (tileLayerType === 'streets') {
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 19,
          attribution: '© OpenStreetMap'
        }).addTo(map);
      } else {
        L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
          maxZoom: 19,
          attribution: '© Esri Satellite'
        }).addTo(map);
      }

      layerGroup.clearLayers();

      // 1. Warehouse Depot Marker
      const depotIcon = L.divIcon({
        className: 'depot-marker',
        html: `
          <div style="background-color: #ef4444; width: 34px; height: 34px; border-radius: 50%; border: 3px solid white; box-shadow: 0 4px 10px rgba(0,0,0,0.35); display: flex; align-items: center; justify-content: center; color: white; font-weight: 900; font-size: 11px;">
            KHO
          </div>
        `,
        iconSize: [34, 34],
        iconAnchor: [17, 17]
      });

      const depotMarker = L.marker([DEFAULT_WAREHOUSE_COORDS.lat, DEFAULT_WAREHOUSE_COORDS.lng], { icon: depotIcon })
        .bindPopup(`
          <div style="font-family: inherit; font-size: 12px; line-height: 1.4;">
            <b style="color: #ef4444; font-size: 13px;">${DEFAULT_WAREHOUSE_COORDS.name}</b><br/>
            <span>${DEFAULT_WAREHOUSE_COORDS.address}</span><br/>
            <small style="color: #64748b;">Tổng kho xuất phát và kết thúc lộ trình</small>
          </div>
        `);
      layerGroup.addLayer(depotMarker);

      // 2. Render each driver's multi-stop route
      const allLatLngs: L.LatLngExpression[] = [[DEFAULT_WAREHOUSE_COORDS.lat, DEFAULT_WAREHOUSE_COORDS.lng]];

      Object.entries(routesByDriver).forEach(([driver, stops]) => {
        if (selectedDriver !== 'all' && selectedDriver !== driver) return;
        if (stops.length === 0) return;

        const color = DRIVER_COLORS[driver] || DRIVER_COLORS.default;
        const metrics = driverRouteMetrics[driver];

        // Points sequence: Depot -> Stop 1 -> Stop 2 -> ... -> Stop N -> Depot
        const routePoints: [number, number][] = [
          [DEFAULT_WAREHOUSE_COORDS.lat, DEFAULT_WAREHOUSE_COORDS.lng]
        ];

        stops.forEach(({ trip, customer }, idx) => {
          if (!customer.lat || !customer.lng) return;
          routePoints.push([customer.lat, customer.lng]);
          allLatLngs.push([customer.lat, customer.lng]);

          // Customer pin marker
          const pinIcon = L.divIcon({
            className: 'customer-pin',
            html: `
              <div style="background-color: ${color.hex}; width: 28px; height: 28px; border-radius: 50%; border: 2.5px solid white; box-shadow: 0 3px 8px rgba(0,0,0,0.3); display: flex; align-items: center; justify-content: center; color: white; font-weight: 800; font-size: 12px;">
                ${idx + 1}
              </div>
            `,
            iconSize: [28, 28],
            iconAnchor: [14, 14]
          });

          const marker = L.marker([customer.lat, customer.lng], { icon: pinIcon })
            .bindPopup(`
              <div style="font-family: inherit; font-size: 12px; line-height: 1.4; min-width: 180px;">
                <div style="font-weight: 800; color: ${color.hex}; font-size: 13px;">
                  Điểm #${idx + 1}: ${customer.name}
                </div>
                <div style="color: #475569; margin-top: 2px;">${customer.address || ''}</div>
                <div style="margin-top: 6px; padding-top: 4px; border-top: 1px solid #e2e8f0; display: flex; justify-content: space-between; font-size: 11px;">
                  <span>👤 Tài xế: <b>${driver}</b></span>
                  <span>📦 <b>${trip.bags} bao</b></span>
                </div>
              </div>
            `);

          marker.on('click', () => {
            setActiveStop({ trip, customer, stopIndex: idx + 1, driver });
          });

          layerGroup.addLayer(marker);
        });

        // Complete loop back to depot
        routePoints.push([DEFAULT_WAREHOUSE_COORDS.lat, DEFAULT_WAREHOUSE_COORDS.lng]);

        // Polylines: Shadow line + main glowing route line
        const shadowPolyline = L.polyline(routePoints, {
          color: color.hex,
          weight: 8,
          opacity: 0.25,
          lineCap: 'round',
          lineJoin: 'round'
        });
        layerGroup.addLayer(shadowPolyline);

        const mainPolyline = L.polyline(routePoints, {
          color: color.hex,
          weight: 3.5,
          opacity: 0.9,
          dashArray: '6, 6',
          lineCap: 'round',
          lineJoin: 'round'
        }).bindTooltip(`Tuyến tài xế ${driver}: ${metrics ? `${metrics.totalKm} km` : ''} (${stops.length} điểm)`, {
          sticky: true
        });

        layerGroup.addLayer(mainPolyline);
      });

      // Fit bounds to include all stops and depot
      if (allLatLngs.length > 1) {
        try {
          const boundsObj = L.latLngBounds(allLatLngs);
          map.fitBounds(boundsObj, { padding: [50, 50], maxZoom: 14 });
        } catch {}
      }
    } catch (err) {
      console.warn("Leaflet map initialization fallback to vector:", err);
      setMapEngine('vector');
    }
  }, [mapEngine, tileLayerType, routesByDriver, selectedDriver, driverRouteMetrics]);

  return (
    <div className="space-y-4">
      {/* Top Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 p-4 rounded-xl shadow-xs border border-slate-200 dark:border-slate-800">
        <div>
          <h2 className="text-xl font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-2">
            <Navigation className="text-primary-600" />
            Bản Đồ Số & Tính Toán Tuyến Đường Một Mạch
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Trực quan hóa cung đường giao hàng liên hoàn từ Tổng Kho đến từng điểm dừng của các tài xế
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Map Engine Toggle */}
          <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs">
            <button
              onClick={() => setMapEngine('leaflet')}
              className={`px-2.5 py-1 rounded-md font-bold transition-all ${
                mapEngine === 'leaflet'
                  ? 'bg-white dark:bg-slate-700 text-primary-600 dark:text-primary-400 shadow-2xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-800'
              }`}
            >
              🗺️ Bản Đồ Đường Phố
            </button>
            <button
              onClick={() => setMapEngine('vector')}
              className={`px-2.5 py-1 rounded-md font-bold transition-all ${
                mapEngine === 'vector'
                  ? 'bg-white dark:bg-slate-700 text-primary-600 dark:text-primary-400 shadow-2xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-800'
              }`}
            >
              📐 Sơ Đồ Vector
            </button>
          </div>

          {/* Date Picker */}
          <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs">
            <Calendar size={14} className="text-slate-500" />
            <input 
              type="date"
              value={selectedDate}
              onChange={e => setSelectedDate(e.target.value)}
              className="bg-transparent font-bold text-slate-800 dark:text-slate-100 outline-none"
            />
          </div>

          {/* Driver Filter */}
          <select
            value={selectedDriver}
            onChange={e => setSelectedDriver(e.target.value)}
            className="px-3 py-1.5 text-xs font-bold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg outline-none text-slate-800 dark:text-slate-100 shadow-2xs"
          >
            <option value="all">Tất cả tài xế ({driversOnDate.length})</option>
            {driversOnDate.map(d => (
              <option key={d} value={d}>Tài xế {d}</option>
            ))}
          </select>

          {/* Zalo Dispatch Button */}
          {onOpenZaloDispatch && (
            <button
              onClick={() => onOpenZaloDispatch(selectedDriver === 'all' ? undefined : selectedDriver, selectedDate)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg transition-colors shadow-2xs"
            >
              <MessageSquare size={14} />
              Xuất Lệnh Zalo
            </button>
          )}
        </div>
      </div>

      {/* Alert banner for estimated coordinates */}
      {estimatedStopsCount > 0 && (
        <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 rounded-xl flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-amber-800 dark:text-amber-200">
            <Sparkles size={16} className="text-amber-600 shrink-0" />
            <span>
              <b>Khắc phục hiển thị:</b> Đã tự động định vị <b>{estimatedStopsCount}</b> điểm giao theo địa chỉ KCN để vẽ tuyến đường đầy đủ lên bản đồ.
            </span>
          </div>
          {setCustomers && (
            <button
              onClick={handleAutoSaveCoordinates}
              className="px-3 py-1 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-lg transition-colors shadow-2xs"
            >
              Lưu GPS vào danh bạ khách hàng
            </button>
          )}
        </div>
      )}

      {/* Mobile Segmented View Switcher: Map vs Drivers List */}
      <div className="lg:hidden flex items-center p-1 bg-slate-100 dark:bg-slate-800 rounded-xl mb-1 shadow-2xs">
        <button
          onClick={() => setMobileTab('map')}
          className={`flex-1 py-2 text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 transition-all ${
            mobileTab === 'map'
              ? 'bg-white dark:bg-slate-700 text-primary-600 dark:text-primary-300 shadow-xs'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          <Navigation size={14} />
          <span>Bản Đồ Lộ Trình</span>
        </button>
        <button
          onClick={() => setMobileTab('drivers')}
          className={`flex-1 py-2 text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 transition-all ${
            mobileTab === 'drivers'
              ? 'bg-white dark:bg-slate-700 text-primary-600 dark:text-primary-300 shadow-xs'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          <Truck size={14} />
          <span>Đội Xe ({driversOnDate.length})</span>
        </button>
      </div>

      {/* Mobile Driver Filter Horizontal Chips (when on map view) */}
      {mobileTab === 'map' && (
        <div className="lg:hidden flex items-center gap-1.5 overflow-x-auto pb-2 touch-scroll">
          <button
            onClick={() => setSelectedDriver('all')}
            className={`px-3 py-1.5 rounded-full text-xs font-bold shrink-0 transition-all ${
              selectedDriver === 'all'
                ? 'bg-primary-600 text-white shadow-xs'
                : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
            }`}
          >
            Tất cả ({driversOnDate.length})
          </button>
          {driversOnDate.map(d => {
            const color = DRIVER_COLORS[d] || DRIVER_COLORS.default;
            const isSel = selectedDriver === d;
            return (
              <button
                key={`mobile-driver-chip-${d}`}
                onClick={() => setSelectedDriver(d)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold shrink-0 flex items-center gap-1.5 transition-all ${
                  isSel
                    ? 'bg-primary-600 text-white shadow-xs'
                    : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${color.bg}`} />
                <span>Tài xế {d}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Main Map View & Side Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 min-h-[660px]">
        {/* Left Side: Drivers Summary & Route Breakdown */}
        <div className={`lg:col-span-1 space-y-3 flex flex-col ${mobileTab === 'map' ? 'hidden lg:flex' : 'flex'}`}>
          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs flex-1 flex flex-col">
            <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100 flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <span className="flex items-center gap-1.5">
                <Truck size={16} className="text-primary-600" />
                Đội Xe Hoạt Động ({driversOnDate.length})
              </span>
              <span className="text-xs text-slate-400">{dateTrips.length} chuyến</span>
            </h3>

            <div className="flex-1 overflow-y-auto pt-3 space-y-3">
              {driversOnDate.length === 0 ? (
                <div className="py-12 text-center text-slate-400 text-xs">
                  Không có chuyến nào trong ngày này.
                </div>
              ) : (
                driversOnDate.map(driver => {
                  const stops = routesByDriver[driver] || [];
                  const color = DRIVER_COLORS[driver] || DRIVER_COLORS.default;
                  const isSelected = selectedDriver === driver;
                  const totalBags = stops.reduce((s, item) => s + (Number(item.trip.bags) || 0), 0);
                  const metrics = driverRouteMetrics[driver];

                  return (
                    <div 
                      key={driver}
                      className={`p-3.5 rounded-xl border transition-all ${
                        isSelected 
                          ? 'bg-blue-50/50 dark:bg-slate-800/80 border-primary-500 shadow-xs ring-1 ring-primary-500' 
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300'
                      }`}
                    >
                      <div 
                        onClick={() => setSelectedDriver(isSelected ? 'all' : driver)}
                        className="cursor-pointer flex items-center justify-between"
                      >
                        <div className="flex items-center gap-2">
                          <span className={`w-3 h-3 rounded-full ${color.bg}`} />
                          <span className="font-extrabold text-sm text-slate-800 dark:text-slate-100">
                            Tài xế {driver}
                          </span>
                        </div>
                        <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                          {stops.length} điểm giao
                        </span>
                      </div>

                      {/* Continuous route KM calculation highlight */}
                      <div className="mt-2.5 bg-slate-50 dark:bg-slate-800/60 p-2.5 rounded-lg border border-slate-100 dark:border-slate-700/60 space-y-1.5 text-xs">
                        <div className="flex items-center justify-between font-bold text-slate-800 dark:text-slate-100">
                          <span className="flex items-center gap-1 text-primary-600 dark:text-primary-400">
                            <Route size={13} />
                            Tuyến một mạch:
                          </span>
                          <span className="text-sm font-black text-primary-600 dark:text-primary-400">
                            {metrics ? `${metrics.totalKm} km` : '...'}
                          </span>
                        </div>

                        {metrics && metrics.savedKm > 0 && (
                          <div className="flex items-center justify-between text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">
                            <span>Tiết kiệm ghép tuyến:</span>
                            <span>-{metrics.savedKm} km (~{metrics.savedFuelLiters}L dầu)</span>
                          </div>
                        )}

                        <div className="flex items-center justify-between text-[11px] text-slate-400">
                          <span>📦 Tổng tải: {totalBags.toLocaleString()} bao</span>
                          <span className="line-through">Riêng: ~{metrics?.separateRoundTripsKm || 0}km</span>
                        </div>
                      </div>

                      {/* Action Buttons: Multi-Stop Breakdown & Google Maps */}
                      <div className="mt-2.5 grid grid-cols-2 gap-1.5">
                        <button
                          onClick={() => setModalRouteDriver({
                            driver,
                            stops: stops.map(s => s.customer),
                            trips: stops.map(s => s.trip)
                          })}
                          className="flex items-center justify-center gap-1 px-2.5 py-1.5 bg-primary-600 hover:bg-primary-700 text-white font-extrabold text-[11px] rounded-lg transition-all shadow-2xs"
                        >
                          <Navigation size={12} />
                          Bóc Tách KM
                        </button>

                        <a
                          href={metrics?.googleMapsUrl || '#'}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-center gap-1 px-2.5 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-[11px] rounded-lg transition-all border border-slate-200 dark:border-slate-700"
                        >
                          <ExternalLink size={12} />
                          Google Maps
                        </a>
                      </div>

                      {/* Stops sequence preview */}
                      <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1">
                        {stops.map(({ trip, customer }, idx) => (
                          <div 
                            key={`driver-stop-${trip.id}-${idx}`}
                            onClick={() => setActiveStop({ trip, customer, stopIndex: idx + 1, driver })}
                            className="flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-300 hover:text-primary-600 truncate py-0.5 cursor-pointer"
                          >
                            <span className="w-4 h-4 rounded bg-slate-100 dark:bg-slate-800 text-center font-bold text-[10px] text-slate-500 shrink-0">
                              {idx + 1}
                            </span>
                            <span className="truncate">{customer.name}</span>
                            <span className="text-[10px] text-slate-400 shrink-0">({trip.bags}b)</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Right Side: Interactive Real Street Map (Leaflet) / Vector SVG */}
        <div className={`lg:col-span-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden flex flex-col relative ${mobileTab === 'drivers' ? 'hidden lg:flex' : 'flex'}`}>
          {/* Controls Floating Bar */}
          <div className="absolute top-4 right-4 z-20 flex items-center gap-1.5 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md p-1.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-lg">
            <button
              onClick={() => setMapEngine(e => e === 'vector' ? 'leaflet' : 'vector')}
              className={`px-2.5 py-1 text-xs font-bold rounded-lg flex items-center gap-1.5 transition-all ${
                mapEngine === 'leaflet'
                  ? 'bg-primary-600 text-white shadow-2xs'
                  : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
              title="Chuyển đổi Bản đồ Thực địa / Sơ đồ Vector"
            >
              <Layers size={14} />
              {mapEngine === 'vector' ? '🗺️ Mở Bản Đồ Vệ Tinh' : '📐 Về Sơ Đồ Vector'}
            </button>

            {mapEngine === 'leaflet' ? (
              <button
                onClick={() => setTileLayerType(t => t === 'streets' ? 'satellite' : 'streets')}
                className="px-2.5 py-1 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg flex items-center gap-1.5"
              >
                {tileLayerType === 'streets' ? '🛰️ Vệ Tinh' : '🏙️ Phố'}
              </button>
            ) : (
              <>
                <div className="h-4 w-px bg-slate-200 dark:bg-slate-700 mx-0.5" />
                <button 
                  onClick={() => setMapTheme(m => m === 'standard' ? 'dark' : (m === 'dark' ? 'satellite' : 'standard'))}
                  className="px-2 py-1 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg flex items-center gap-1"
                >
                  {mapTheme === 'standard' ? 'Sáng' : (mapTheme === 'dark' ? 'Tối' : 'Vệ tinh')}
                </button>
                <div className="h-4 w-px bg-slate-200 dark:bg-slate-700 mx-0.5" />
                <button 
                  onClick={() => setZoom(z => Math.min(2.5, z + 0.2))} 
                  className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-600 dark:text-slate-300"
                  title="Phóng to"
                >
                  <ZoomIn size={16} />
                </button>
                <button 
                  onClick={() => setZoom(z => Math.max(0.6, z - 0.2))} 
                  className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-600 dark:text-slate-300"
                  title="Thu nhỏ"
                >
                  <ZoomOut size={16} />
                </button>
                <button 
                  onClick={resetView} 
                  className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-600 dark:text-slate-300"
                  title="Đặt lại khung nhìn"
                >
                  <RotateCcw size={16} />
                </button>
              </>
            )}
          </div>

          {/* Interactive Map View */}
          {mapEngine === 'leaflet' ? (
            <div className="flex-1 w-full min-h-[580px] h-[580px] relative z-10">
              <div ref={mapContainerRef} style={{ width: '100%', height: '580px', minHeight: '580px' }} />
            </div>
          ) : (
            <div 
              className={`flex-1 relative cursor-grab active:cursor-grabbing select-none overflow-hidden ${
                mapTheme === 'satellite' ? 'bg-slate-950' : (mapTheme === 'dark' ? 'bg-slate-900' : 'bg-slate-50')
              }`}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseUp}
            >
              <svg 
                className="w-full h-full min-h-[580px]"
                viewBox="0 0 1000 700"
                style={{
                  transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                  transformOrigin: '500px 350px',
                  transition: isDragging ? 'none' : 'transform 0.15s ease-out'
                }}
              >
                <defs>
                  <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                    <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#e2e8f0" strokeWidth="0.8" />
                  </pattern>
                  <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
                    <feDropShadow dx="0" dy="3" stdDeviation="3" floodOpacity="0.3"/>
                  </filter>
                </defs>

                <rect width="1000" height="700" fill="url(#grid)" />

                {/* Regions labels */}
                <g className="text-[12px] font-bold tracking-widest uppercase opacity-20 pointer-events-none" fill="currentColor">
                  <text x="250" y="280" className="text-slate-500">TP. Hồ Chí Minh</text>
                  <text x="550" y="200" className="text-slate-500">Bình Dương (Dĩ An - Thuận An)</text>
                  <text x="750" y="420" className="text-slate-500">Đồng Nai (Biên Hòa - Amata)</text>
                </g>

                {/* Polylines */}
                {Object.entries(routesByDriver).map(([driver, stops]) => {
                  if (selectedDriver !== 'all' && selectedDriver !== driver) return null;
                  const color = DRIVER_COLORS[driver] || DRIVER_COLORS.default;
                  
                  const points = [depotPos];
                  stops.forEach(({ customer }) => {
                    if (customer.lat && customer.lng) {
                      points.push(project(customer.lat, customer.lng));
                    }
                  });
                  points.push(depotPos);

                  const pathData = points.reduce((acc, pt, i) => `${acc} ${i === 0 ? 'M' : 'L'} ${pt.x},${pt.y}`, '');

                  return (
                    <g key={`route-${driver}`}>
                      <path d={pathData} fill="none" stroke={color.hex} strokeWidth="6" strokeOpacity="0.25" strokeLinecap="round" strokeLinejoin="round" />
                      <path d={pathData} fill="none" stroke={color.hex} strokeWidth="2.5" strokeDasharray="6 4" strokeLinecap="round" strokeLinejoin="round" />
                    </g>
                  );
                })}

                {/* Warehouse Depot Marker */}
                <g transform={`translate(${depotPos.x}, ${depotPos.y})`} className="cursor-pointer" filter="url(#shadow)">
                  <circle r="18" fill="#ef4444" fillOpacity="0.2" className="animate-ping" />
                  <circle r="12" fill="#ef4444" stroke="#ffffff" strokeWidth="2.5" />
                  <text x="0" y="4" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="bold">KHO</text>
                  <g transform="translate(0, 24)">
                    <rect x="-65" y="-12" width="130" height="22" rx="6" fill="#1e293b" opacity="0.9" />
                    <text x="0" y="3" textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="bold">
                      Tổng Kho Sóng Thần 1
                    </text>
                  </g>
                </g>

                {/* Customer Pins */}
                {Object.entries(routesByDriver).map(([driver, stops]) => {
                  if (selectedDriver !== 'all' && selectedDriver !== driver) return null;
                  const color = DRIVER_COLORS[driver] || DRIVER_COLORS.default;

                  return stops.map(({ trip, customer }, idx) => {
                    if (!customer.lat || !customer.lng) return null;
                    const pos = project(customer.lat, customer.lng);
                    const isStopActive = activeStop?.trip.id === trip.id;

                    return (
                      <g 
                        key={`pin-${trip.id}-${idx}`} 
                        transform={`translate(${pos.x}, ${pos.y})`}
                        className="cursor-pointer group"
                        filter="url(#shadow)"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveStop({ trip, customer, stopIndex: idx + 1, driver });
                        }}
                      >
                        {isStopActive && (
                          <circle r="20" fill={color.hex} fillOpacity="0.3" className="animate-ping" />
                        )}
                        <circle 
                          r={isStopActive ? "14" : "11"} 
                          fill={color.hex} 
                          stroke="#ffffff" 
                          strokeWidth="2.5" 
                          className="transition-transform duration-200 group-hover:scale-125"
                        />
                        <text x="0" y="4" textAnchor="middle" fill="#ffffff" fontSize={isStopActive ? "11" : "9"} fontWeight="extrabold">
                          {idx + 1}
                        </text>
                        <g transform="translate(0, -18)" className="opacity-90 group-hover:opacity-100 transition-opacity">
                          <rect x={-(customer.name.length * 3.5 + 14)} y="-10" width={(customer.name.length * 7 + 28)} height="18" rx="5" fill="#0f172a" opacity="0.88" />
                          <text x="0" y="2" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="bold">
                            {customer.name} ({trip.bags}b)
                          </text>
                        </g>
                      </g>
                    );
                  });
                })}
              </svg>
            </div>
          )}

          {/* Active Stop Detail Drawer */}
          {activeStop && (
            <div className="absolute bottom-4 left-4 right-4 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-fade-in">
              <div className="flex items-start gap-3">
                <div className={`p-2.5 rounded-xl ${DRIVER_COLORS[activeStop.driver]?.bg || 'bg-primary-600'} text-white shrink-0`}>
                  <MapPin size={22} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-sm text-slate-800 dark:text-slate-100">
                      Điểm #{activeStop.stopIndex}: {activeStop.customer.name}
                    </span>
                    {activeStop.customer.code && (
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        {activeStop.customer.code}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {activeStop.customer.address}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 mt-1.5 text-xs text-slate-600 dark:text-slate-300">
                    <span>👤 Tài xế: <b>{activeStop.driver}</b></span>
                    <span>📦 SL: <b>{activeStop.trip.bags.toLocaleString()} bao</b></span>
                    <span>📍 Cách kho: <b>{activeStop.customer.distanceKm} km</b></span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => {
                    const stops = routesByDriver[activeStop.driver] || [];
                    setModalRouteDriver({
                      driver: activeStop.driver,
                      stops: stops.map(s => s.customer),
                      trips: stops.map(s => s.trip)
                    });
                  }}
                  className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition-colors shadow-xs"
                >
                  <Route size={14} />
                  Xem Tuyến Một Mạch
                </button>

                <button
                  onClick={() => {
                    const { lat, lng, address } = activeStop.customer;
                    if (lat && lng) {
                      window.open(`https://www.google.com/maps/dir/?api=1&origin=${DEFAULT_WAREHOUSE_COORDS.lat},${DEFAULT_WAREHOUSE_COORDS.lng}&destination=${lat},${lng}`, '_blank');
                    } else if (address) {
                      window.open(`https://www.google.com/maps/dir/?api=1&origin=${DEFAULT_WAREHOUSE_COORDS.lat},${DEFAULT_WAREHOUSE_COORDS.lng}&destination=${encodeURIComponent(address)}`, '_blank');
                    }
                  }}
                  className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-lg bg-primary-600 hover:bg-primary-700 text-white transition-colors shadow-xs"
                >
                  <ExternalLink size={14} />
                  Google Maps
                </button>

                <button
                  onClick={() => setActiveStop(null)}
                  className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-400"
                >
                  ✕
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Multi-Stop Continuous Route Breakdown Modal */}
      {modalRouteDriver && (
        <MultiStopRouteModal
          isOpen={Boolean(modalRouteDriver)}
          onClose={() => setModalRouteDriver(null)}
          driverName={modalRouteDriver.driver}
          stops={modalRouteDriver.stops}
          trips={modalRouteDriver.trips}
          date={selectedDate}
          setCustomers={setCustomers}
        />
      )}
    </div>
  );
}
