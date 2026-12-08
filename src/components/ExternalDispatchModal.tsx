import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  Truck,
  Copy,
  Check,
  ExternalLink,
  Printer,
  Phone,
  Star,
  AlertTriangle,
  Building2,
  Smartphone,
  MapPin,
  Package,
  Save,
  BookOpen
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  Customer,
  ExternalCarrier,
  ExternalCarrierType,
  ExternalDispatchInfo,
  Trip
} from '../types';
import { formatVndTextSummary, getTripKg } from '../utils/calculations';
import {
  buildExternalBookingZaloText,
  estimateExternalCarrierCost,
  EXTERNAL_PLATFORM_CATALOG,
  getRecommendedExternalTiers,
  matchSavedExternalCarriers
} from '../utils/externalCarrierUtils';

interface ApiQuoteProvider {
  id: string;
  name: string;
  carrierType: 'app';
  suitable: boolean;
  liveApiEnabled: boolean;
  minVnd: number;
  maxVnd: number;
  etaMinutes: string;
  portalUrl: string;
}

interface ApiQuoteResponse {
  success: boolean;
  mode: 'partner_api' | 'reference_estimate';
  liveConnected: boolean;
  disclaimer: string;
  tierLabel: string;
  estimateMinVnd: number;
  estimateMaxVnd: number;
  providers: ApiQuoteProvider[];
}

interface ExternalDispatchModalProps {
  isOpen: boolean;
  onClose: () => void;
  trip: Trip | null;
  customers: Customer[];
  externalCarriers: ExternalCarrier[];
  setExternalCarriers?: React.Dispatch<React.SetStateAction<ExternalCarrier[]>>;
  onAssignExternalDispatch: (
    tripId: string,
    info: ExternalDispatchInfo,
    opts?: { printAfterSave?: boolean }
  ) => void;
  onOpenCarrierDirectory?: () => void;
}

export const ExternalDispatchModal: React.FC<ExternalDispatchModalProps> = ({
  isOpen,
  onClose,
  trip,
  customers,
  externalCarriers,
  setExternalCarriers,
  onAssignExternalDispatch,
  onOpenCarrierDirectory
}) => {
  const customer = useMemo(() => {
    if (!trip) return undefined;
    return customers.find(c => c.id === trip.customerId);
  }, [trip, customers]);

  const kg = useMemo(() => (trip ? getTripKg(trip) : 0), [trip]);
  const distanceKm = customer?.distanceKm || 0;

  const tierInfo = useMemo(
    () => getRecommendedExternalTiers(kg, customer?.maxTonnageTon),
    [kg, customer?.maxTonnageTon]
  );

  const localCostEstimate = useMemo(
    () => estimateExternalCarrierCost(kg, distanceKm),
    [kg, distanceKm]
  );

  const sortedSavedCarriers = useMemo(
    () => matchSavedExternalCarriers(externalCarriers, kg),
    [externalCarriers, kg]
  );

  const [quoteData, setQuoteData] = useState<ApiQuoteResponse | null>(null);
  const [quoteLoading, setQuoteLoading] = useState(false);

  const [carrierType, setCarrierType] = useState<ExternalCarrierType>('app');
  const [providerId, setProviderId] = useState<string>('');
  const [providerName, setProviderName] = useState<string>('Lalamove');
  const [bookingCode, setBookingCode] = useState<string>('');
  const [driverName, setDriverName] = useState<string>('');
  const [driverPhone, setDriverPhone] = useState<string>('');
  const [vehiclePlate, setVehiclePlate] = useState<string>('');
  const [vehicleTonnageTon, setVehicleTonnageTon] = useState<string>('2.5');
  const [costVnd, setCostVnd] = useState<string>('');
  const [trackingUrl, setTrackingUrl] = useState<string>('');
  const [status, setStatus] = useState<'quoted' | 'booked' | 'in_transit' | 'delivered'>('booked');
  const [note, setNote] = useState<string>('');
  const [bookingMessage, setBookingMessage] = useState<string>('');
  const [copiedMsg, setCopiedMsg] = useState(false);
  const [saveToDirectory, setSaveToDirectory] = useState(false);

  useEffect(() => {
    if (!isOpen || !trip) return;

    const existing = trip.externalDispatch;
    if (existing) {
      setCarrierType(existing.carrierType || 'app');
      setProviderId(existing.providerId || '');
      setProviderName(existing.providerName || '');
      setBookingCode(existing.bookingCode || '');
      setDriverName(existing.driverName || '');
      setDriverPhone(existing.driverPhone || '');
      setVehiclePlate(existing.vehiclePlate || '');
      setVehicleTonnageTon(
        existing.vehicleTonnageTon !== undefined && existing.vehicleTonnageTon !== null
          ? String(existing.vehicleTonnageTon)
          : String(tierInfo.suggestedTruckTon)
      );
      setCostVnd(existing.costVnd ? String(existing.costVnd) : '');
      setTrackingUrl(existing.trackingUrl || '');
      setStatus(existing.status || 'booked');
      setNote(existing.note || '');
    } else {
      const topSaved = sortedSavedCarriers[0];
      const topSavedFits =
        topSaved &&
        tierInfo.cargoTons >= topSaved.minTonnageTon &&
        tierInfo.cargoTons <= topSaved.maxTonnageTon;

      if (topSaved && topSavedFits) {
        setCarrierType(topSaved.carrierType);
        setProviderId(topSaved.id);
        setProviderName(topSaved.name);
        setDriverPhone(topSaved.phone || '');
        setDriverName(topSaved.contactName || '');
      } else {
        const defaultPlatform =
          tierInfo.suggestedTruckTon <= 2.5 ? EXTERNAL_PLATFORM_CATALOG[0] : EXTERNAL_PLATFORM_CATALOG[2];
        setCarrierType('app');
        setProviderId(defaultPlatform.id);
        setProviderName(defaultPlatform.name);
        setDriverPhone('');
        setDriverName('');
      }
      setBookingCode('');
      setVehiclePlate('');
      setVehicleTonnageTon(String(tierInfo.suggestedTruckTon));
      setCostVnd('');
      setTrackingUrl('');
      setStatus('booked');
      setNote('');
    }

    setSaveToDirectory(false);
    setCopiedMsg(false);
    setBookingMessage(buildExternalBookingZaloText({ trip, customer, kg }));
  }, [isOpen, trip?.id]);

  useEffect(() => {
    if (!isOpen || !trip) return;
    let active = true;
    setQuoteLoading(true);
    fetch('/api/external-dispatch/quote', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        weightKg: kg,
        distanceKm: distanceKm || 10,
        vehicleTier: tierInfo.tierCode
      })
    })
      .then(res => (res.ok ? res.json() : null))
      .then((data: ApiQuoteResponse | null) => {
        if (active && data && data.success) {
          setQuoteData(data);
        }
      })
      .catch(() => {
        // Fallback to localCostEstimate silently
      })
      .finally(() => {
        if (active) setQuoteLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen, trip?.id, kg, distanceKm, tierInfo.tierCode]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  if (!isOpen || !trip) return null;

  const isExistingProviderInDirectory = externalCarriers.some(
    c => c.name.trim().toLowerCase() === providerName.trim().toLowerCase()
  );

  const handleCopyBookingText = async () => {
    try {
      await navigator.clipboard.writeText(bookingMessage);
      setCopiedMsg(true);
      toast.success('Đã sao chép tin nhắn đặt xe nhanh!');
      setTimeout(() => setCopiedMsg(false), 2000);
    } catch {
      toast.error('Không thể tự động sao chép, vui lòng bôi đen văn bản để chép.');
    }
  };

  const handleSelectSavedCarrier = (carrier: ExternalCarrier) => {
    setCarrierType(carrier.carrierType);
    setProviderId(carrier.id);
    setProviderName(carrier.name);
    if (carrier.contactName && !driverName) setDriverName(carrier.contactName);
    if (carrier.phone) setDriverPhone(carrier.phone);
    toast.success(`Đã chọn ${carrier.name}`);
  };

  const handleSelectPlatform = (platformId: string, platformName: string) => {
    setCarrierType('app');
    setProviderId(platformId);
    setProviderName(platformName);
    toast.success(`Đã chọn sàn ${platformName}`);
  };

  const handleSave = (printAfterSave: boolean) => {
    const cleanProvider = providerName.trim() || (carrierType === 'customer_self' ? 'Khách tự điều xe' : 'Xe Ngoài');
    const parsedCost = costVnd ? Number(costVnd.replace(/\D/g, '')) : undefined;
    const parsedTon = vehicleTonnageTon ? Number(vehicleTonnageTon) : undefined;

    if (saveToDirectory && setExternalCarriers && !isExistingProviderInDirectory && cleanProvider && driverPhone.trim()) {
      const tonVal = parsedTon && !isNaN(parsedTon) ? parsedTon : tierInfo.suggestedTruckTon;
      const newCarrier: ExternalCarrier = {
        id: `ext-${Date.now()}`,
        name: cleanProvider,
        carrierType: carrierType === 'broker' ? 'broker' : carrierType === 'app' ? 'app' : 'partner_fleet',
        contactName: driverName.trim() || undefined,
        phone: driverPhone.trim(),
        zaloPhone: driverPhone.trim(),
        minTonnageTon: Math.max(0.5, Number((tonVal * 0.5).toFixed(1))),
        maxTonnageTon: Math.max(tonVal, 1),
        vehicleTypes: [`Xe ${tonVal}T`],
        routesCovered: customer?.address ? customer.address.split(',').slice(-2).join(',').trim() : '',
        referenceRateNote: parsedCost ? `${parsedCost.toLocaleString('vi-VN')}đ / ~${distanceKm}km` : undefined,
        rating: 5,
        isFavorite: false,
        status: 'active',
        createdAt: new Date().toISOString()
      };
      setExternalCarriers(prev => [newCarrier, ...prev]);
      toast.success(`Đã lưu ${cleanProvider} vào Danh Bạ Nhà Xe Vệ Tinh!`);
    }

    const info: ExternalDispatchInfo = {
      carrierType,
      providerId: providerId || undefined,
      providerName: cleanProvider,
      bookingCode: bookingCode.trim() || undefined,
      driverName: driverName.trim() || undefined,
      driverPhone: driverPhone.trim() || undefined,
      vehiclePlate: vehiclePlate.trim().toUpperCase() || undefined,
      vehicleTonnageTon: parsedTon && !isNaN(parsedTon) ? parsedTon : undefined,
      costVnd: parsedCost && !isNaN(parsedCost) ? parsedCost : undefined,
      trackingUrl: trackingUrl.trim() || undefined,
      status,
      bookedAt: trip.externalDispatch?.bookedAt || new Date().toISOString(),
      note: note.trim() || undefined
    };

    onAssignExternalDispatch(trip.id, info, { printAfterSave });
    onClose();
  };

  const parsedCostPreview = costVnd ? Number(costVnd.replace(/\D/g, '')) : 0;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/60 p-3 sm:p-4 backdrop-blur-xs">
      <div
        className="w-full max-w-4xl max-h-[92vh] flex flex-col rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-labelledby="external-dispatch-modal-title"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
              <Truck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="external-dispatch-modal-title"
                className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 truncate"
              >
                Điều Phối Xe Ngoài & Đặt App Giao Gấp
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                Ngày <span className="font-semibold tabular-nums">{trip.date}</span> · Chuyến #{trip.tripNumber} · {customer?.name || trip.customerName || 'Khách hàng'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Đóng cửa sổ"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
          {/* 1. Trip Tonnage & Recommendation Summary */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 p-3.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                <Package className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                Khối Lượng Đơn Hàng
              </div>
              <div className="mt-1.5 flex items-baseline gap-2">
                <span className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                  {tierInfo.cargoTons.toLocaleString('vi-VN')} tấn
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  ({kg.toLocaleString('vi-VN')} kg · {trip.bags.toLocaleString('vi-VN')} bao)
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                Đề xuất xe: <strong className="text-amber-700 dark:text-amber-300">{tierInfo.tierLabel}</strong>
              </p>
            </div>

            <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 p-3.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                <MapPin className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                Tuyến & Điểm Giao
              </div>
              <div className="mt-1.5 text-sm font-bold text-slate-900 dark:text-slate-100 truncate" title={customer?.name || trip.customerName}>
                {customer?.name || trip.customerName || 'Khách hàng'}
              </div>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300 line-clamp-2" title={customer?.address}>
                {customer?.address || 'Chưa cập nhật địa chỉ'}
              </p>
              <div className="mt-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                Cự ly ước tính: ~{distanceKm} km (1 chiều)
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                  Giá Cước Tham Khảo
                </span>
                <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-slate-200/80 dark:bg-slate-700 text-slate-700 dark:text-slate-200">
                  {quoteData?.liveConnected ? 'API Đối Tác' : 'Ước tính thị trường'}
                </span>
              </div>
              <div className="mt-1.5 text-lg font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {quoteLoading
                  ? 'Đang tính...'
                  : `${(quoteData?.estimateMinVnd || localCostEstimate.minVnd).toLocaleString('vi-VN')}đ – ${(quoteData?.estimateMaxVnd || localCostEstimate.maxVnd).toLocaleString('vi-VN')}đ`}
              </div>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                {quoteData?.disclaimer || 'Giá tham khảo theo phân khúc tải & km; nhập giá chốt thực tế bên dưới.'}
              </p>
            </div>
          </div>

          {customer?.maxTonnageTon && tierInfo.suggestedTruckTon > customer.maxTonnageTon && (
            <div className="flex items-start gap-2.5 rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
              <span>{tierInfo.reason}</span>
            </div>
          )}

          {/* 2. Saved Satellite Carriers & Delivery Apps */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Left: Saved Satellite Fleet */}
            <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3.5">
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-slate-600 dark:text-slate-300" />
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    Nhà Xe Vệ Tinh Đã Lưu ({sortedSavedCarriers.length})
                  </h3>
                </div>
                {onOpenCarrierDirectory && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenCarrierDirectory();
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 dark:text-sky-400 hover:underline cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    Mở Danh Bạ
                  </button>
                )}
              </div>

              {sortedSavedCarriers.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-300 dark:border-slate-700 p-4 text-center">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Chưa có nhà xe vệ tinh nào được lưu trong danh bạ.
                  </p>
                  <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">
                    Bạn có thể chọn App bên cạnh hoặc nhập SĐT nhà xe ở dưới rồi tick &quot;Lưu vào Danh Bạ&quot;.
                  </p>
                </div>
              ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {sortedSavedCarriers.map(carrier => {
                    const fitsWeight =
                      tierInfo.cargoTons >= (carrier.minTonnageTon || 0) &&
                      tierInfo.cargoTons <= (carrier.maxTonnageTon || 99);
                    const isSelected = providerName.trim().toLowerCase() === carrier.name.trim().toLowerCase();
                    return (
                      <div
                        key={carrier.id}
                        className={`flex items-center justify-between gap-2 rounded-lg border p-2.5 transition-colors ${
                          isSelected
                            ? 'border-amber-500 bg-amber-50/70 dark:bg-amber-950/30 dark:border-amber-500'
                            : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/70'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                              {carrier.name}
                            </span>
                            {carrier.isFavorite && (
                              <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500 shrink-0" />
                            )}
                            {fitsWeight && (
                              <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-300">
                                Khớp tải
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                            {carrier.minTonnageTon}–{carrier.maxTonnageTon}T
                            {carrier.routesCovered ? ` · ${carrier.routesCovered}` : ''}
                            {carrier.referenceRateNote ? ` · ${carrier.referenceRateNote}` : ''}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {carrier.phone && (
                            <a
                              href={`tel:${carrier.phone.replace(/\s+/g, '')}`}
                              className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
                              title={`Gọi ${carrier.phone}`}
                            >
                              <Phone className="w-4 h-4" />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => handleSelectSavedCarrier(carrier)}
                            className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-amber-600 text-white'
                                : 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-slate-200'
                            }`}
                          >
                            {isSelected ? 'Đã chọn' : 'Chọn'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right: Vietnam Freight Apps & Platforms */}
            <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3.5">
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <Smartphone className="w-4 h-4 text-slate-600 dark:text-slate-300" />
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    App Đặt Xe & Sàn Tải Đề Xuất
                  </h3>
                </div>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Mở cổng đặt xe trực tuyến
                </span>
              </div>

              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {EXTERNAL_PLATFORM_CATALOG.map(platform => {
                  const apiProv = quoteData?.providers.find(p => p.id === platform.id);
                  const recommendedMatch =
                    tierInfo.recommendedTonsWithMargin >= platform.minTon &&
                    tierInfo.recommendedTonsWithMargin <= platform.maxTon;
                  const isSelected = providerName.trim().toLowerCase() === platform.name.toLowerCase();

                  return (
                    <div
                      key={platform.id}
                      className={`flex items-center justify-between gap-2 rounded-lg border p-2.5 transition-colors ${
                        isSelected
                          ? 'border-amber-500 bg-amber-50/70 dark:bg-amber-950/30 dark:border-amber-500'
                          : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/70'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                            {platform.name}
                          </span>
                          <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                            ({platform.minTon}–{platform.maxTon}T)
                          </span>
                          {recommendedMatch && (
                            <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded bg-sky-100 dark:bg-sky-900/50 text-sky-800 dark:text-sky-300">
                              Phù hợp nhất
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 truncate">
                          {apiProv
                            ? `Ước tính ${apiProv.minVnd.toLocaleString('vi-VN')}đ–${apiProv.maxVnd.toLocaleString('vi-VN')}đ · ${apiProv.etaMinutes}`
                            : platform.speedNote}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <a
                          href={platform.portalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[38px] px-2.5 inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
                          title={`Mở ${platform.name} ở tab mới`}
                        >
                          Mở App
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                        <button
                          type="button"
                          onClick={() => handleSelectPlatform(platform.id, platform.name)}
                          className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-amber-600 text-white'
                              : 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-slate-200'
                          }`}
                        >
                          {isSelected ? 'Đã chọn' : 'Chọn'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 3. One-Click Formatted Zalo/App Booking Brief */}
          <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Tin Nhắn Đặt Xe Nhanh 1-Chạm (Gửi Zalo Nhà Xe / App)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Đã tự động điền đủ loại xe, số kg, kho lấy hàng, địa chỉ &amp; định vị Google Maps.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href="https://chat.zalo.me"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[40px] px-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
                >
                  Mở Zalo Web
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <button
                  type="button"
                  onClick={handleCopyBookingText}
                  className="min-h-[40px] px-3.5 inline-flex items-center gap-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  {copiedMsg ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  {copiedMsg ? 'Đã chép tin nhắn' : 'Sao chép tin đặt xe'}
                </button>
              </div>
            </div>
            <textarea
              value={bookingMessage}
              onChange={e => setBookingMessage(e.target.value)}
              rows={5}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-mono text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          {/* 4. Confirmed External Vehicle & Driver Details */}
          <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Thông Tin Xe Ngoài Nhận Hàng (Để Lập Phiếu Xuất Kho)
              </h3>
              <div className="flex items-center gap-1.5 flex-wrap">
                {(
                  [
                    { id: 'app', label: 'App Giao Hàng' },
                    { id: 'partner_fleet', label: 'Nhà Xe Vệ Tinh' },
                    { id: 'broker', label: 'Chành / Môi Giới' },
                    { id: 'customer_self', label: 'Khách Tự Chở' }
                  ] as const
                ).map(opt => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setCarrierType(opt.id)}
                    className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                      carrierType === opt.id
                        ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-slate-900 dark:border-slate-100'
                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Đơn vị vận chuyển / App *
                </label>
                <input
                  type="text"
                  value={providerName}
                  onChange={e => setProviderName(e.target.value)}
                  placeholder="VD: Lalamove, Chành Xe Minh Phát..."
                  className="w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Biển số xe nhận hàng
                </label>
                <input
                  type="text"
                  value={vehiclePlate}
                  onChange={e => setVehiclePlate(e.target.value.toUpperCase())}
                  placeholder="VD: 51C-889.12"
                  className="w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-bold uppercase tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Tải trọng xe thuê (Tấn)
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  value={vehicleTonnageTon}
                  onChange={e => setVehicleTonnageTon(e.target.value)}
                  className="w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Tên tài xế xe ngoài
                </label>
                <input
                  type="text"
                  value={driverName}
                  onChange={e => setDriverName(e.target.value)}
                  placeholder="VD: Anh Tùng"
                  className="w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  SĐT tài xế / Nhà xe
                </label>
                <input
                  type="tel"
                  value={driverPhone}
                  onChange={e => setDriverPhone(e.target.value)}
                  placeholder="VD: 0909xxxxxx"
                  className="w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Mã đơn App / Số Booking
                </label>
                <input
                  type="text"
                  value={bookingCode}
                  onChange={e => setBookingCode(e.target.value)}
                  placeholder="VD: LLM-948210"
                  className="w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Giá cước thuê ngoài (VNĐ)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={costVnd ? Number(costVnd.replace(/\D/g, '') || 0).toLocaleString('vi-VN') : ''}
                  onChange={e => setCostVnd(e.target.value.replace(/\D/g, ''))}
                  placeholder="VD: 850.000"
                  className="w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
                {parsedCostPreview > 0 && (
                  <p className="mt-1 text-[11px] text-emerald-700 dark:text-emerald-400">
                    {formatVndTextSummary(parsedCostPreview)}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Trạng thái điều xe ngoài
                </label>
                <select
                  value={status}
                  onChange={e => setStatus(e.target.value as any)}
                  className="w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                >
                  <option value="quoted">Đang hỏi giá / Chờ xe</option>
                  <option value="booked">Đã chốt xe &amp; Tài xế</option>
                  <option value="in_transit">Xe đang đi giao</option>
                  <option value="delivered">Đã giao xong</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Link Tracking GPS (nếu có)
                </label>
                <input
                  type="url"
                  value={trackingUrl}
                  onChange={e => setTrackingUrl(e.target.value)}
                  placeholder="https://share.lalamove.com/..."
                  className="w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Ghi chú thanh toán / bốc xếp xe ngoài
              </label>
              <input
                type="text"
                value={note}
                onChange={e => setNote(e.target.value)}
                placeholder="VD: Thu hộ 0đ, bốc xếp kho hỗ trợ nâng hàng, thanh toán chuyển khoản sau khi ký biên bản..."
                className="w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            {setExternalCarriers && !isExistingProviderInDirectory && providerName.trim() && driverPhone.trim() && (
              <label className="inline-flex items-center gap-2.5 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={saveToDirectory}
                  onChange={e => setSaveToDirectory(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                />
                <span>
                  Lưu nhanh <strong>{providerName.trim()}</strong> ({driverPhone.trim()}) vào Danh Bạ Nhà Xe Vệ Tinh cho lần sau
                </span>
              </label>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Chuyến sẽ gắn <strong className="text-slate-700 dark:text-slate-200">Tài xế: Khách</strong> &amp; biển số xe thuê ngoài để không lệch Odometer nội bộ.
          </p>
          <div className="flex flex-wrap items-center gap-2.5 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] px-4 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={() => handleSave(false)}
              className="min-h-[42px] px-4 inline-flex items-center gap-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-slate-200 text-sm font-semibold transition-colors cursor-pointer"
            >
              <Save className="w-4 h-4" />
              Lưu Thông Tin Xe Ngoài
            </button>
            <button
              type="button"
              onClick={() => handleSave(true)}
              className="min-h-[42px] px-4 inline-flex items-center gap-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Lưu &amp; In Phiếu Xuất Kho (A5)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
