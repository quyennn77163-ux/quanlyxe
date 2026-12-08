import React, { useState, useMemo } from 'react';
import { 
  X, Sparkles, Truck, Check, ArrowRight, MapPin, 
  TrendingDown, Fuel, Clock, CheckCircle2, ChevronRight, AlertCircle 
} from 'lucide-react';
import { Trip, Customer, AuditLog } from '../types';
import toast from 'react-hot-toast';
import { getWarehouseDisplayLabel } from '../utils/warehouse';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  trips: Trip[];
  setTrips: React.Dispatch<React.SetStateAction<Trip[]>>;
  customers: Customer[];
  setAuditLogs?: React.Dispatch<React.SetStateAction<AuditLog[]>>;
  dieselPriceVnd?: number;
  fuelRateL100Km?: number;
}

interface ClusterSuggestion {
  id: string;
  tripA: Trip;
  tripB: Trip;
  customerA: Customer;
  customerB: Customer;
  distanceBetweenKm: number;
  separateKm: number;
  combinedKm: number;
  savedKm: number;
  savedFuelLiters: number;
  savedFuelCostVnd: number;
  recommendedDriver: string;
  reason: string;
}

// Distance helper between two lat/lng
function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(1));
}

export default function SmartClusterModal({
  isOpen,
  onClose,
  trips,
  setTrips,
  customers,
  setAuditLogs,
  dieselPriceVnd = 21500,
  fuelRateL100Km = 14.5
}: Props) {
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [appliedIds, setAppliedIds] = useState<Set<string>>(new Set());

  // Customer map
  const customerMap = useMemo(() => {
    const map = new Map<string, Customer>();
    customers.forEach(c => map.set(c.id, c));
    return map;
  }, [customers]);

  // Trips on selected date
  const dateTrips = useMemo(() => {
    return trips.filter(t => t.date === selectedDate);
  }, [trips, selectedDate]);

  // Generate suggestions
  const suggestions = useMemo(() => {
    const list: ClusterSuggestion[] = [];
    const paired = new Set<string>();

    for (let i = 0; i < dateTrips.length; i++) {
      const tA = dateTrips[i];
      const cA = tA.customerId ? customerMap.get(tA.customerId) : null;
      if (!cA) continue;

      for (let j = i + 1; j < dateTrips.length; j++) {
        const tB = dateTrips[j];
        const cB = tB.customerId ? customerMap.get(tB.customerId) : null;
        if (!cB || paired.has(tA.id) || paired.has(tB.id)) continue;

        // Skip if total bags would exceed typical truck capacity (e.g. > 600 bags ~ 15 tons)
        const totalBags = (Number(tA.bags) || 0) + (Number(tB.bags) || 0);
        if (totalBags > 550) continue;

        let distBetween = 0;
        let isClose = false;
        let reason = '';

        if (cA.lat && cA.lng && cB.lat && cB.lng) {
          distBetween = haversineKm(cA.lat, cA.lng, cB.lat, cB.lng);
          if (distBetween <= 9.0) {
            isClose = true;
            reason = `Hai điểm giao chỉ cách nhau ~${distBetween} km (cùng khu vực)`;
          }
        } else {
          // Check address similarity (same KCN or District)
          const addrA = (cA.address || '').toLowerCase();
          const addrB = (cB.address || '').toLowerCase();
          const zones = ['sóng thần', 'vsip', 'biên hòa', 'amata', 'đồng an', 'tân đông hiệp', 'tân bình', 'thủ đức', 'dĩ an', 'thuận an'];
          for (const z of zones) {
            if (addrA.includes(z) && addrB.includes(z)) {
              isClose = true;
              distBetween = 4.5;
              reason = `Cùng nằm trong cụm công nghiệp: ${z.toUpperCase()}`;
              break;
            }
          }
        }

        if (isClose) {
          const sepA = (cA.distanceKm || 30) * 2;
          const sepB = (cB.distanceKm || 30) * 2;
          const separateKm = Number((sepA + sepB).toFixed(1));
          
          // Combined loop: Warehouse -> A -> B -> Warehouse
          const combinedKm = Number(((cA.distanceKm || 30) + distBetween + (cB.distanceKm || 30)).toFixed(1));
          const savedKm = Math.max(0, Number((separateKm - combinedKm).toFixed(1)));

          if (savedKm >= 8) {
            const savedFuel = Number(((savedKm / 100) * fuelRateL100Km).toFixed(1));
            const savedCost = Math.round(savedFuel * dieselPriceVnd);
            
            // Choose recommended driver (one of them or the busier/less busy one)
            const recDriver = tA.driver && tA.driver !== 'Chưa xếp xe' 
              ? tA.driver 
              : (tB.driver && tB.driver !== 'Chưa xếp xe' ? tB.driver : 'Thắng');

            list.push({
              id: `${tA.id}_${tB.id}`,
              tripA: tA,
              tripB: tB,
              customerA: cA,
              customerB: cB,
              distanceBetweenKm: distBetween,
              separateKm,
              combinedKm,
              savedKm,
              savedFuelLiters: savedFuel,
              savedFuelCostVnd: savedCost,
              recommendedDriver: recDriver,
              reason
            });

            paired.add(tA.id);
            paired.add(tB.id);
          }
        }
      }
    }

    return list;
  }, [dateTrips, customerMap, fuelRateL100Km, dieselPriceVnd]);

  // Total potential savings
  const totalPotentialKm = useMemo(() => suggestions.reduce((s, item) => s + item.savedKm, 0), [suggestions]);
  const totalPotentialCost = useMemo(() => suggestions.reduce((s, item) => s + item.savedFuelCostVnd, 0), [suggestions]);

  // Apply single cluster suggestion
  const handleApplySuggestion = (item: ClusterSuggestion) => {
    setTrips(prev => {
      return prev.map(t => {
        if (t.id === item.tripA.id) {
          return { ...t, driver: item.recommendedDriver, tripNumber: 1, note: `Ghép tuyến cùng ${item.customerB.name}` };
        }
        if (t.id === item.tripB.id) {
          return { ...t, driver: item.recommendedDriver, tripNumber: 2, note: `Ghép tuyến cùng ${item.customerA.name}` };
        }
        return t;
      });
    });

    if (setAuditLogs) {
      setAuditLogs(prev => [
        {
          id: `audit-${Date.now()}`,
          tripId: item.tripA.id,
          action: 'UPDATE',
          timestamp: new Date().toISOString(),
          user: 'Hệ Thống (Ghép Chuyến AI)',
          details: `Ghép đôi chuyến ${item.customerA.name} và ${item.customerB.name} cho tài xế ${item.recommendedDriver}, tiết kiệm ${item.savedKm} km.`
        },
        ...prev
      ]);
    }

    setAppliedIds(prev => new Set(prev).add(item.id));
    toast.success(`Đã ghép xe cho tài xế ${item.recommendedDriver}! Tiết kiệm ${item.savedKm} km (~${item.savedFuelCostVnd.toLocaleString()} đ)`);
  };

  // Apply all suggestions
  const handleApplyAll = () => {
    suggestions.forEach(item => {
      if (!appliedIds.has(item.id)) {
        handleApplySuggestion(item);
      }
    });
    toast.success(`Đã tự động ghép toàn bộ ${suggestions.length} cặp chuyến tối ưu!`);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
      <div 
        className="w-full max-w-3xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[90vh]"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-gradient-to-r from-primary-600 to-indigo-600 text-white">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-white/10 rounded-lg">
              <Sparkles className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h3 className="font-bold text-lg">Gợi Ý Ghép Chuyến Tối Ưu (Smart Clustering)</h3>
              <p className="text-xs text-primary-100">Tự động phát hiện khách cùng cụm khu công nghiệp để ghép 1 xe giảm KM chạy rỗng</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 hover:bg-white/10 rounded-lg transition-colors text-white"
          >
            <X size={20} />
          </button>
        </div>

        {/* Top Control & Summary */}
        <div className="p-4 bg-slate-50 dark:bg-slate-800/40 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">Ngày điều phối:</span>
            <input 
              type="date"
              value={selectedDate}
              onChange={e => setSelectedDate(e.target.value)}
              className="px-3 py-1.5 text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg shadow-2xs outline-none focus:border-primary-500"
            />
          </div>

          <div className="flex items-center gap-4 text-xs">
            <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-3 py-1.5 rounded-lg text-emerald-800 dark:text-emerald-300 font-bold flex items-center gap-1.5">
              <TrendingDown size={15} />
              Tiết kiệm tối đa: {totalPotentialKm.toFixed(1)} km (~{totalPotentialCost.toLocaleString()} đ)
            </div>

            {suggestions.length > 0 && (
              <button
                onClick={handleApplyAll}
                className="px-3.5 py-1.5 bg-primary-600 hover:bg-primary-700 text-white font-bold rounded-lg transition-colors shadow-2xs"
              >
                Áp dụng tất cả ({suggestions.length})
              </button>
            )}
          </div>
        </div>

        {/* Suggestions List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {suggestions.length === 0 ? (
            <div className="py-16 text-center text-slate-400 dark:text-slate-500">
              <Sparkles className="w-10 h-10 mx-auto mb-2 opacity-30 text-amber-500" />
              <p className="text-sm font-semibold">Không tìm thấy cặp chuyến nào có thể ghép tối ưu trong ngày {selectedDate}</p>
              <p className="text-xs mt-1">Các điểm giao hiện tại phân bố độc lập hoặc đã được tối ưu sẵn.</p>
            </div>
          ) : (
            suggestions.map(item => {
              const isApplied = appliedIds.has(item.id);
              return (
                <div 
                  key={item.id}
                  className={`p-4 rounded-xl border transition-all ${
                    isApplied 
                      ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-800' 
                      : 'bg-white dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 shadow-2xs hover:border-primary-300'
                  }`}
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    {/* Left: Stop A & Stop B */}
                    <div className="flex-1 space-y-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-primary-700 dark:text-primary-400">
                        <MapPin size={14} />
                        {item.reason}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div className="p-2.5 bg-slate-50 dark:bg-slate-900/60 rounded-lg border border-slate-200 dark:border-slate-800">
                          <div className="font-bold text-slate-800 dark:text-slate-100 flex items-center justify-between">
                            <span>Điểm 1: {item.customerA.name}</span>
                            <span className="text-slate-500">{item.tripA.bags} bao</span>
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                            {item.customerA.address}
                          </div>
                          <div className="text-[11px] text-slate-400 mt-1">
                            Tài xế hiện tại: <span className="font-semibold text-slate-700 dark:text-slate-300">{item.tripA.driver || 'Chưa xếp'}</span>
                          </div>
                        </div>

                        <div className="p-2.5 bg-slate-50 dark:bg-slate-900/60 rounded-lg border border-slate-200 dark:border-slate-800">
                          <div className="font-bold text-slate-800 dark:text-slate-100 flex items-center justify-between">
                            <span>Điểm 2: {item.customerB.name}</span>
                            <span className="text-slate-500">{item.tripB.bags} bao</span>
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                            {item.customerB.address}
                          </div>
                          <div className="text-[11px] text-slate-400 mt-1">
                            Tài xế hiện tại: <span className="font-semibold text-slate-700 dark:text-slate-300">{item.tripB.driver || 'Chưa xếp'}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Right: Savings & Apply Button */}
                    <div className="flex sm:flex-col items-center sm:items-end justify-between gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 dark:border-slate-800">
                      <div className="text-right">
                        <div className="text-xs text-slate-500">Nếu chạy riêng: <span className="line-through">{item.separateKm} km</span></div>
                        <div className="text-sm font-extrabold text-emerald-600 dark:text-emerald-400 flex items-center gap-1 justify-end">
                          <TrendingDown size={16} />
                          Giảm {item.savedKm} km
                        </div>
                        <div className="text-[11px] text-slate-400">
                          Tiết kiệm ~{item.savedFuelCostVnd.toLocaleString()} đ dầu
                        </div>
                      </div>

                      <button
                        onClick={() => handleApplySuggestion(item)}
                        disabled={isApplied}
                        className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl transition-all shadow-2xs ${
                          isApplied
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 cursor-default'
                            : 'bg-primary-600 hover:bg-primary-700 text-white'
                        }`}
                      >
                        {isApplied ? (
                          <>
                            <CheckCircle2 size={16} />
                            Đã ghép xe ({item.recommendedDriver})
                          </>
                        ) : (
                          <>
                            <Truck size={14} />
                            Gán xe {item.recommendedDriver}
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
