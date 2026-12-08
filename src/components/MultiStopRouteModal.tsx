import React, { useState, useEffect, useMemo } from 'react';
import { Customer, Trip } from '../types';
import { 
  X, Navigation, MapPin, ExternalLink, Sparkles, TrendingDown, 
  Fuel, Clock, CheckCircle2, AlertTriangle, ArrowRight, RotateCcw, 
  Copy, Check, Share2, Layers, Compass, Route
} from 'lucide-react';
import { 
  DEFAULT_WAREHOUSE_COORDS, 
  calculateMultiStopRouteRealKm, 
  generateGoogleMapsMultiStopUrl, 
  resolveCustomerCoordinates,
  MultiStopRouteResult
} from '../utils/distance';
import toast from 'react-hot-toast';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  driverName: string;
  stops: Customer[];
  trips?: Trip[];
  date?: string;
  setCustomers?: React.Dispatch<React.SetStateAction<Customer[]>>;
}

export default function MultiStopRouteModal({
  isOpen,
  onClose,
  driverName,
  stops,
  trips = [],
  date,
  setCustomers
}: Props) {
  const [optimizeSequence, setOptimizeSequence] = useState(true);
  const [loading, setLoading] = useState(false);
  const [routeResult, setRouteResult] = useState<MultiStopRouteResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [isUpdatingCoords, setIsUpdatingCoords] = useState(false);

  // Map trips to customers for bags/details
  const customerTripMap = useMemo(() => {
    const map = new Map<string, Trip>();
    trips.forEach(t => {
      if (t.customerId) map.set(t.customerId, t);
      if (t.customerName) map.set(t.customerName.toLowerCase(), t);
    });
    return map;
  }, [trips]);

  // Compute or fetch route whenever stops, driver, or optimize flag changes
  useEffect(() => {
    if (!isOpen || stops.length === 0) {
      setRouteResult(null);
      return;
    }

    let isMounted = true;
    setLoading(true);

    // Initial instant calculation using calibrated road engine
    const localCalc = calculateMultiStopRouteRealKm(stops, DEFAULT_WAREHOUSE_COORDS, optimizeSequence);
    setRouteResult(localCalc);

    // Call backend API for real road network polyline & exact Google/OSRM legs
    fetch('/api/maps/multi-stop-route', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        warehouse: DEFAULT_WAREHOUSE_COORDS,
        stops: stops.map(s => {
          const t = customerTripMap.get(s.id) || customerTripMap.get(s.name.toLowerCase());
          return {
            id: s.id,
            name: s.name,
            address: s.address,
            lat: s.lat,
            lng: s.lng,
            distanceKm: s.distanceKm,
            bags: t?.bags || 0
          };
        }),
        optimize: optimizeSequence
      })
    })
      .then(res => res.json())
      .then(data => {
        if (!isMounted) return;
        if (data.success && Array.isArray(data.legs) && data.legs.length > 0) {
          setRouteResult({
            totalKm: data.totalKm,
            totalDurationMinutes: data.totalDurationMinutes,
            separateRoundTripsKm: data.separateRoundTripsKm,
            savedKm: data.savedKm,
            savedFuelLiters: data.savedFuelLiters,
            savedFuelCostVnd: data.savedFuelCostVnd,
            orderedStops: data.orderedStops || localCalc.orderedStops,
            legDetails: data.legs.map((l: any) => ({
              from: l.fromName,
              to: l.toName,
              km: l.distanceKm,
              durationMinutes: l.durationMinutes,
              fromCoords: l.fromCoords,
              toCoords: l.toCoords
            })),
            googleMapsUrl: data.googleMapsUrl,
            polylineCoords: data.polylineCoords
          });
        }
      })
      .catch(err => {
        console.warn("Backend multi-stop route fallback:", err);
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen, stops, optimizeSequence, customerTripMap]);

  if (!isOpen) return null;

  // Check how many stops have estimated coords
  const estimatedCount = stops.filter(s => {
    const res = resolveCustomerCoordinates(s);
    return res.isEstimated;
  }).length;

  const handleSaveResolvedCoordinates = () => {
    if (!setCustomers || !routeResult) return;
    setIsUpdatingCoords(true);

    try {
      setCustomers(prev => {
        const next = [...prev];
        let updatedCount = 0;

        routeResult.orderedStops.forEach(ordered => {
          const idx = next.findIndex(c => c.id === ordered.id || c.name.toLowerCase() === ordered.name.toLowerCase());
          if (idx !== -1) {
            const current = next[idx];
            if (!current.lat || !current.lng || current.lat === 0) {
              next[idx] = {
                ...current,
                lat: ordered.lat,
                lng: ordered.lng,
                coordsSource: 'auto_resolved_anchor'
              };
              updatedCount++;
            }
          }
        });

        toast.success(`Đã tự động lưu tọa độ GPS cho ${updatedCount || 'các'} khách hàng vào hệ thống!`);
        return next;
      });
    } catch (err: any) {
      toast.error('Lỗi lưu tọa độ: ' + (err?.message || String(err)));
    } finally {
      setIsUpdatingCoords(false);
    }
  };

  const handleCopyDispatchText = () => {
    if (!routeResult) return;

    let text = `🚛 LỆNH ĐIỀU XE LIÊN HOÀN - TUYẾN MỘT MẠCH\n`;
    text += `👤 Tài xế: ${driverName}\n`;
    if (date) text += `📅 Ngày: ${date}\n`;
    text += `📍 Số điểm giao: ${stops.length} điểm\n`;
    text += `🛣️ Tổng cự ly một mạch: ${routeResult.totalKm} km (~${Math.floor(routeResult.totalDurationMinutes / 60)}h ${routeResult.totalDurationMinutes % 60}p)\n`;
    text += `⛽ Tiết kiệm: ${routeResult.savedKm} km (${routeResult.savedFuelLiters}L dầu) so với chạy riêng lẻ\n\n`;
    text += `📋 LỘ TRÌNH CHI TIẾT TỪNG CHẶNG:\n`;

    routeResult.legDetails.forEach((leg, i) => {
      text += `${i + 1}. ${leg.from} ➔ ${leg.to}: ${leg.km} km (~${leg.durationMinutes}p)\n`;
    });

    text += `\n🗺️ Link Google Maps dẫn đường toàn tuyến:\n${routeResult.googleMapsUrl}`;

    navigator.clipboard.writeText(text);
    setCopied(true);
    toast.success('Đã sao chép lộ trình một mạch vào bộ nhớ tạm!');
    setTimeout(() => setCopied(false), 3000);
  };

  const formatHours = (mins: number) => {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    if (h === 0) return `${m} phút`;
    return `${h} giờ ${m > 0 ? `${m} phút` : ''}`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/70 backdrop-blur-xs animate-fade-in">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="px-5 py-4 bg-linear-to-r from-blue-600 via-indigo-600 to-primary-700 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center text-white shrink-0">
              <Route size={22} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-lg text-white">
                  Tuyến Đường Một Mạch & Đo KM Chính Xác
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-white/20 text-white border border-white/30">
                  {stops.length} điểm giao
                </span>
              </div>
              <p className="text-xs text-blue-100 mt-0.5">
                Tài xế: <b className="text-white underline">{driverName}</b> {date ? `• Ngày ${date}` : ''} • Lộ trình vòng khép kín từ Tổng Kho
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-white/80 hover:text-white hover:bg-white/10 rounded-xl transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Warning if any stop is using estimated coords */}
        {estimatedCount > 0 && (
          <div className="px-5 py-2.5 bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-800/60 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-amber-800 dark:text-amber-200">
              <AlertTriangle size={15} className="shrink-0 text-amber-600" />
              <span>
                Phát hiện <b>{estimatedCount}/{stops.length}</b> điểm chưa có GPS ghim chính xác (hệ thống đang dùng tọa độ KCN/địa chỉ ước tính).
              </span>
            </div>
            {setCustomers && (
              <button
                onClick={handleSaveResolvedCoordinates}
                disabled={isUpdatingCoords}
                className="px-2.5 py-1 rounded-md bg-amber-600 hover:bg-amber-700 text-white font-bold text-[11px] transition-colors flex items-center gap-1 shadow-2xs"
              >
                <Sparkles size={13} />
                {isUpdatingCoords ? 'Đang lưu...' : 'Lưu GPS tự động vào danh bạ'}
              </button>
            )}
          </div>
        )}

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* High-level Metric Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/50 p-3.5 rounded-xl">
              <span className="text-[11px] font-bold text-blue-600 dark:text-blue-400 block uppercase tracking-wider">
                Cự Ly Một Mạch
              </span>
              <div className="text-2xl font-black text-blue-700 dark:text-blue-300 mt-0.5">
                {routeResult ? `${routeResult.totalKm} km` : '...'}
              </div>
              <span className="text-[10px] text-blue-600/80 dark:text-blue-400/80">
                Thực tế theo mạng lưới đường bộ
              </span>
            </div>

            <div className="bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/50 p-3.5 rounded-xl">
              <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 block uppercase tracking-wider">
                Thời Gian Dự Kiến
              </span>
              <div className="text-2xl font-black text-indigo-700 dark:text-indigo-300 mt-0.5">
                {routeResult ? formatHours(routeResult.totalDurationMinutes) : '...'}
              </div>
              <span className="text-[10px] text-indigo-600/80 dark:text-indigo-400/80">
                Thời gian lăn bánh liên tục
              </span>
            </div>

            <div className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-3.5 rounded-xl">
              <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block uppercase tracking-wider">
                Nếu Chạy Riêng Lẻ
              </span>
              <div className="text-2xl font-black text-slate-700 dark:text-slate-200 mt-0.5 line-through decoration-rose-500/70">
                {routeResult ? `${routeResult.separateRoundTripsKm} km` : '...'}
              </div>
              <span className="text-[10px] text-slate-500 dark:text-slate-400">
                {stops.length} chuyến đi về kho riêng
              </span>
            </div>

            <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/50 p-3.5 rounded-xl">
              <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 block uppercase tracking-wider">
                Tiết Kiệm Ghép Tuyến
              </span>
              <div className="text-2xl font-black text-emerald-700 dark:text-emerald-300 mt-0.5">
                {routeResult ? `-${routeResult.savedKm} km` : '...'}
              </div>
              <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">
                Giảm ~{routeResult?.savedFuelLiters || 0}L dầu (~{(routeResult?.savedFuelCostVnd || 0).toLocaleString()}đ)
              </span>
            </div>
          </div>

          {/* Sequence Optimization Control */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 dark:bg-slate-800/70 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700">
            <div className="flex items-center gap-2">
              <Sparkles className="text-amber-500 shrink-0" size={18} />
              <div>
                <span className="font-bold text-xs text-slate-800 dark:text-slate-100">
                  Thuật toán sắp xếp thứ tự ngắn nhất (Nearest Neighbor TSP)
                </span>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {optimizeSequence 
                    ? 'Đang bật tối ưu: Điểm gần nhất tiếp theo được chọn trước để giảm tối đa số KM quay đầu xe' 
                    : 'Đang theo thứ tự chuyến C1, C2... ban đầu'}
                </p>
              </div>
            </div>

            <button
              onClick={() => setOptimizeSequence(!optimizeSequence)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all shadow-2xs ${
                optimizeSequence
                  ? 'bg-primary-600 text-white hover:bg-primary-700'
                  : 'bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200'
              }`}
            >
              {optimizeSequence ? '✓ Đang Tối Ưu Lộ Trình' : 'Sắp xếp nguyên bản'}
            </button>
          </div>

          {/* Step by Step Continuous Legs Timeline */}
          <div className="space-y-3">
            <h4 className="font-extrabold text-sm text-slate-800 dark:text-slate-100 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Navigation size={16} className="text-primary-600" />
                Bóc Tách Chi Tiết Từng Chặng Lộ Trình ({routeResult?.legDetails.length || 0} chặng)
              </span>
              <span className="text-xs font-normal text-slate-400">
                Kho ➔ 1 ➔ 2 ➔ 3 ➔ 4 ➔ Về Kho
              </span>
            </h4>

            <div className="relative pl-6 sm:pl-8 space-y-4 before:absolute before:left-3 sm:before:left-4 before:top-3 before:bottom-3 before:w-0.5 before:bg-linear-to-b before:from-rose-500 before:via-blue-500 before:to-emerald-500">
              {/* Start Depot */}
              <div className="relative flex items-start gap-3">
                <div className="absolute -left-6 sm:-left-8 w-6 h-6 rounded-full bg-rose-500 text-white flex items-center justify-center font-bold text-[10px] ring-4 ring-white dark:ring-slate-900 shadow-xs">
                  🏭
                </div>
                <div className="flex-1 bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 p-3 rounded-xl shadow-2xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-rose-600 dark:text-rose-400">
                      ĐIỂM XUẤT PHÁT: {DEFAULT_WAREHOUSE_COORDS.name}
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">
                      {DEFAULT_WAREHOUSE_COORDS.lat}, {DEFAULT_WAREHOUSE_COORDS.lng}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {DEFAULT_WAREHOUSE_COORDS.address}
                  </p>
                </div>
              </div>

              {/* Legs and intermediate stops */}
              {routeResult?.orderedStops.map((stop, idx) => {
                const leg = routeResult.legDetails[idx];
                const trip = customerTripMap.get(stop.id) || customerTripMap.get(stop.name.toLowerCase());
                const isEst = (stop as any).isEstimatedCoords;

                return (
                  <React.Fragment key={`stop-${stop.id || 'cust'}-${idx}`}>
                    {/* Leg transition badge */}
                    {leg && (
                      <div className="flex items-center gap-2 text-xs py-1">
                        <div className="px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-900/40 border border-blue-200 dark:border-blue-700 text-blue-700 dark:text-blue-300 font-extrabold text-[11px] flex items-center gap-1.5 shadow-2xs">
                          <ArrowRight size={13} className="text-blue-500" />
                          <span>Chặng {idx + 1}: <b>+{leg.km} km</b> (~{leg.durationMinutes} phút)</span>
                        </div>
                      </div>
                    )}

                    {/* Customer Stop Box */}
                    <div className="relative flex items-start gap-3">
                      <div className="absolute -left-6 sm:-left-8 w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center font-extrabold text-[11px] ring-4 ring-white dark:ring-slate-900 shadow-xs">
                        {idx + 1}
                      </div>

                      <div className="flex-1 bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 hover:border-blue-400 dark:hover:border-blue-600 p-3.5 rounded-xl shadow-2xs transition-all">
                        <div className="flex flex-wrap items-center justify-between gap-1">
                          <div className="flex items-center gap-2">
                            <span className="font-extrabold text-sm text-slate-800 dark:text-slate-100">
                              {stop.name}
                            </span>
                            {stop.code && (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                                {stop.code}
                              </span>
                            )}
                            {isEst && (
                              <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
                                GPS theo KCN
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                            {trip && (
                              <span className="text-primary-600 dark:text-primary-400 font-bold">
                                📦 {trip.bags} bao
                              </span>
                            )}
                            <span className="text-slate-400">
                              (Cách kho gốc ~{stop.distanceKm} km)
                            </span>
                          </div>
                        </div>

                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                          {stop.address || 'Khu vực Dĩ An / Thuận An / Biên Hòa'}
                        </p>

                        <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-700/60 flex items-center justify-between text-[11px]">
                          <span className="font-mono text-slate-400">
                            📍 Tọa độ: {stop.lat?.toFixed(5)}, {stop.lng?.toFixed(5)}
                          </span>
                          <a
                            href={`https://www.google.com/maps/search/?api=1&query=${stop.lat},${stop.lng}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-primary-600 hover:underline flex items-center gap-1 font-semibold"
                          >
                            <ExternalLink size={11} />
                            Mở vị trí đơn lẻ
                          </a>
                        </div>
                      </div>
                    </div>
                  </React.Fragment>
                );
              })}

              {/* Return Leg to Depot */}
              {routeResult && routeResult.legDetails.length > 0 && (
                <>
                  <div className="flex items-center gap-2 text-xs py-1">
                    <div className="px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-900/40 border border-emerald-200 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300 font-extrabold text-[11px] flex items-center gap-1.5 shadow-2xs">
                      <ArrowRight size={13} className="text-emerald-500" />
                      <span>
                        Chặng cuối: <b>+{routeResult.legDetails[routeResult.legDetails.length - 1].km} km</b> (~{routeResult.legDetails[routeResult.legDetails.length - 1].durationMinutes} phút) quay về Tổng Kho
                      </span>
                    </div>
                  </div>

                  <div className="relative flex items-start gap-3">
                    <div className="absolute -left-6 sm:-left-8 w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center font-bold text-[10px] ring-4 ring-white dark:ring-slate-900 shadow-xs">
                      🏁
                    </div>
                    <div className="flex-1 bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 p-3 rounded-xl shadow-2xs">
                      <span className="font-bold text-xs text-emerald-600 dark:text-emerald-400">
                        KẾT THÚC LỘ TRÌNH: Về lại {DEFAULT_WAREHOUSE_COORDS.name}
                      </span>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        Hoàn tất chu trình giao hàng vòng khép kín một mạch.
                      </p>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Modal Footer Controls */}
        <div className="p-4 bg-slate-50 dark:bg-slate-800/80 border-t border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyDispatchText}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 hover:bg-slate-50 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 transition-colors shadow-2xs"
            >
              {copied ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
              {copied ? 'Đã sao chép' : 'Sao chép lệnh lộ trình'}
            </button>
          </div>

          <div className="flex items-center gap-2">
            {routeResult?.googleMapsUrl && (
              <a
                href={routeResult.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 px-4 py-2 text-xs font-extrabold rounded-xl bg-blue-600 hover:bg-blue-700 text-white transition-all shadow-xs"
              >
                <ExternalLink size={14} />
                Mở Google Maps Dẫn Đường Toàn Tuyến (4 Điểm)
              </a>
            )}

            <button
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold rounded-xl bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-100 transition-colors"
            >
              Đóng
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
