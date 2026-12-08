import React, { useState, useEffect } from 'react';
import { Customer } from '../types';
import { X, MapPin, Navigation, ExternalLink, CheckCircle2, AlertTriangle, AlertOctagon, Copy, Check, Sparkles, RefreshCw, Compass, ArrowRight, CornerDownRight } from 'lucide-react';
import toast from 'react-hot-toast';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  customer: Customer | null;
  baseAddress: string;
  mapsApiKey?: string;
  onUpdateCustomer: (updatedCustomer: Customer) => void;
  recordDistanceChange: (entry: any) => void;
}

interface InspectData {
  customerName: string;
  address: string;
  plusCode: string | null;
  baseCoords: { lat: number; lng: number; address: string; name: string };
  systemCoords: { lat: number; lng: number; source: string; resolvedName: string };
  googleCoords: { lat: number; lng: number; source: string; formattedAddress: string };
  spatialDeltaKm: number;
  systemDrivingDistanceKm: number;
  googleDrivingDistanceKm: number;
  discrepancyDiagnosis: {
    severity: 'low' | 'medium' | 'high';
    title: string;
    reason: string;
    recommendation: string;
  };
  googleMapsUrl: string;
  googleDirectionsUrl: string;
}

export default function CoordinateInspectorModal({
  isOpen,
  onClose,
  customer,
  baseAddress,
  mapsApiKey,
  onUpdateCustomer,
  recordDistanceChange
}: Props) {
  const [loading, setLoading] = useState(false);
  const [inspectData, setInspectData] = useState<InspectData | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // Manual coordinate input / Google Maps URL paste
  const [pastedUrlOrCoords, setPastedUrlOrCoords] = useState('');
  const [customLat, setCustomLat] = useState<string>('');
  const [customLng, setCustomLng] = useState<string>('');
  const [customKm, setCustomKm] = useState<string>('');

  // Fetch inspection data whenever modal opens or customer changes
  useEffect(() => {
    if (!isOpen || !customer) {
      setInspectData(null);
      setPastedUrlOrCoords('');
      setCustomLat('');
      setCustomLng('');
      setCustomKm('');
      return;
    }

    fetchInspection();
  }, [isOpen, customer?.id]);

  const fetchInspection = async () => {
    if (!customer) return;
    setLoading(true);
    try {
      const res = await fetch('/api/maps/inspect-coordinates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          address: customer.address,
          customerName: customer.name,
          baseAddress,
          currentDistanceKm: customer.distanceKm,
          currentLat: customer.lat,
          currentLng: customer.lng,
          apiKey: mapsApiKey || undefined
        })
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const data: InspectData = await res.json();
      setInspectData(data);
      setCustomLat(data.googleCoords.lat.toFixed(6));
      setCustomLng(data.googleCoords.lng.toFixed(6));
      setCustomKm(String(data.googleDrivingDistanceKm));
    } catch (err: any) {
      toast.error('Không thể kiểm tra tọa độ: ' + (err.message || String(err)));
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen || !customer) return null;

  // Copy helper
  const handleCopy = (text: string, field: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    toast.success(`Đã sao chép: ${text}`);
    setTimeout(() => setCopiedField(null), 2000);
  };

  // Parse pasted Google Maps link or coordinates
  const handleParsePastedInput = (val: string) => {
    setPastedUrlOrCoords(val);
    const text = val.trim();
    if (!text) return;

    // Try extracting coordinates from Google Maps URL (e.g. @10.8967,106.7272 or /place/.../10.8967,106.7272)
    const atMatch = text.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
    if (atMatch) {
      setCustomLat(atMatch[1]);
      setCustomLng(atMatch[2]);
      toast.success(`Đã trích xuất tọa độ: ${atMatch[1]}, ${atMatch[2]}`);
      return;
    }

    // Try extracting from query params query=lat,lng or dir/lat,lng/lat,lng
    const queryMatch = text.match(/[?&]query=(-?\d+\.\d+),(-?\d+\.\d+)/);
    if (queryMatch) {
      setCustomLat(queryMatch[1]);
      setCustomLng(queryMatch[2]);
      toast.success(`Đã trích xuất tọa độ: ${queryMatch[1]}, ${queryMatch[2]}`);
      return;
    }

    // Direct lat, lng format e.g. "10.8967, 106.7272"
    const directMatch = text.match(/^(-?\d+\.\d+)[,\s]+(-?\d+\.\d+)$/);
    if (directMatch) {
      setCustomLat(directMatch[1]);
      setCustomLng(directMatch[2]);
      toast.success(`Đã nhận diện tọa độ: ${directMatch[1]}, ${directMatch[2]}`);
      return;
    }
  };

  // Apply Google Maps coordinates to customer
  const handleApplyGoogleCoords = () => {
    if (!inspectData) return;
    const gLat = inspectData.googleCoords.lat;
    const gLng = inspectData.googleCoords.lng;
    const gKm = Math.round(inspectData.googleDrivingDistanceKm);

    const oldKm = customer.distanceKm;

    const updated: Customer = {
      ...customer,
      lat: gLat,
      lng: gLng,
      googleLat: gLat,
      googleLng: gLng,
      geocodedAddress: inspectData.googleCoords.formattedAddress,
      coordsSource: 'google_maps_sync'
    };

    onUpdateCustomer(updated);

    recordDistanceChange({
      customerId: customer.id,
      customerName: customer.name,
      customerCode: customer.code,
      address: customer.address,
      oldDistanceKm: oldKm,
      newDistanceKm: customer.distanceKm,
      changedBy: 'Người dùng (Đồng bộ GPS)',
      systemCoords: { lat: gLat, lng: gLng },
      googleCoords: { lat: gLat, lng: gLng },
      discrepancyAnalysis: `Ghim tọa độ chuẩn Google Maps: [${gLat.toFixed(5)}, ${gLng.toFixed(5)}]`
    });

    toast.success(`Đã lưu tọa độ Google Maps [${gLat.toFixed(5)}, ${gLng.toFixed(5)}] cho khách ${customer.name}!`);
  };

  // Apply both coordinates and Google Maps distance
  const handleApplyGoogleDistanceAndCoords = () => {
    if (!inspectData) return;
    const gLat = inspectData.googleCoords.lat;
    const gLng = inspectData.googleCoords.lng;
    const newKm = Math.max(1, Math.round(Number(customKm) || inspectData.googleDrivingDistanceKm));
    const oldKm = customer.distanceKm;

    const updated: Customer = {
      ...customer,
      distanceKm: newKm,
      lat: gLat,
      lng: gLng,
      googleLat: gLat,
      googleLng: gLng,
      geocodedAddress: inspectData.googleCoords.formattedAddress,
      coordsSource: 'google_maps_calibrated'
    };

    onUpdateCustomer(updated);

    recordDistanceChange({
      customerId: customer.id,
      customerName: customer.name,
      customerCode: customer.code,
      address: customer.address,
      oldDistanceKm: oldKm,
      newDistanceKm: newKm,
      changedBy: 'Người dùng (Đồng bộ Google Maps)',
      systemCoords: { lat: gLat, lng: gLng },
      googleCoords: { lat: gLat, lng: gLng },
      discrepancyAnalysis: `Cập nhật từ ${oldKm} km thành ${newKm} km theo tọa độ Google Maps (${inspectData.discrepancyDiagnosis.title})`
    });

    toast.success(`Đã cập nhật ${customer.name}: ${newKm} km theo định vị Google Maps!`);
  };

  // Apply custom entered coordinates
  const handleSaveCustomCoords = () => {
    const latNum = parseFloat(customLat);
    const lngNum = parseFloat(customLng);
    const kmNum = customKm ? Math.max(0, Math.round(parseFloat(customKm))) : customer.distanceKm;

    if (isNaN(latNum) || isNaN(lngNum) || latNum < -90 || latNum > 90 || lngNum < -180 || lngNum > 180) {
      toast.error('Vui lòng nhập vĩ độ (Lat: -90 đến 90) và kinh độ (Lng: -180 đến 180) hợp lệ.');
      return;
    }

    const oldKm = customer.distanceKm;

    const updated: Customer = {
      ...customer,
      distanceKm: kmNum,
      lat: latNum,
      lng: lngNum,
      coordsSource: 'user_pinned'
    };

    onUpdateCustomer(updated);

    recordDistanceChange({
      customerId: customer.id,
      customerName: customer.name,
      customerCode: customer.code,
      address: customer.address,
      oldDistanceKm: oldKm,
      newDistanceKm: kmNum,
      changedBy: 'Người dùng (Ghim tọa độ thủ công)',
      systemCoords: { lat: latNum, lng: lngNum },
      note: `Ghim tọa độ thủ công: [${latNum.toFixed(5)}, ${lngNum.toFixed(5)}]`
    });

    toast.success(`Đã ghim tọa độ thủ công [${latNum.toFixed(5)}, ${lngNum.toFixed(5)}] cho khách ${customer.name}!`);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/65 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl shadow-2xl w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden">
        
        {/* Header */}
        <div className="px-6 py-5 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between bg-gradient-to-r from-teal-50/60 via-white to-blue-50/60 dark:from-gray-900 dark:via-gray-900 dark:to-gray-800">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-teal-600 text-white flex items-center justify-center shadow-lg shadow-teal-500/20">
              <Compass className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                  Đối Chiếu Tọa Độ GPS & Xác Định Sai Số Google Maps
                </h3>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-teal-100 text-teal-800 dark:bg-teal-900/50 dark:text-teal-300">
                  Phân tích vị trí thực
                </span>
              </div>
              <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                So sánh tọa độ hệ thống đang sử dụng với tọa độ Google Maps để tìm ra nguyên nhân chính xác gây lệch km
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Customer Quick Overview */}
        <div className="px-6 py-3.5 bg-gray-50/90 dark:bg-gray-800/40 border-b border-gray-200 dark:border-gray-800 flex flex-wrap items-center justify-between gap-3 text-sm">
          <div className="flex items-center gap-2">
            <span className="font-bold text-gray-900 dark:text-white">
              {customer.code ? `[${customer.code}] ` : ''}{customer.name}
            </span>
            <span className="text-gray-400">•</span>
            <span className="text-xs text-gray-600 dark:text-gray-300 line-clamp-1 max-w-md" title={customer.address}>
              {customer.address}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-xs text-gray-500 dark:text-gray-400">
              Cự ly lưu hiện tại: <span className="font-bold text-blue-600 dark:text-blue-400 text-sm">{customer.distanceKm} km</span>
            </div>
            <button
              onClick={fetchInspection}
              disabled={loading}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 rounded-lg transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Quét lại</span>
            </button>
          </div>
        </div>

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {loading ? (
            <div className="py-20 text-center text-gray-400 dark:text-gray-500">
              <div className="relative w-14 h-14 mx-auto mb-4">
                <div className="absolute inset-0 rounded-full border-4 border-teal-200 dark:border-teal-900/50"></div>
                <div className="absolute inset-0 rounded-full border-4 border-teal-600 border-t-transparent animate-spin"></div>
              </div>
              <p className="text-base font-semibold text-gray-800 dark:text-gray-200">Đang quét vị trí thực & phân tích tọa độ...</p>
              <p className="text-xs text-gray-500 mt-1">Đang đối chiếu dữ liệu địa chỉ với cơ sở dữ liệu định tuyến và Google Maps.</p>
            </div>
          ) : !inspectData ? (
            <div className="py-16 text-center text-gray-400">
              <AlertTriangle className="w-12 h-12 mx-auto mb-3 text-amber-500 opacity-60" />
              <p>Chưa tải được dữ liệu phân tích tọa độ.</p>
              <button
                onClick={fetchInspection}
                className="mt-3 px-4 py-2 text-sm bg-teal-600 text-white rounded-xl font-medium"
              >
                Thử lại ngay
              </button>
            </div>
          ) : (
            <>
              {/* Comparison Section (2 Columns) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                {/* Column 1: System Coordinates */}
                <div className="p-5 bg-gradient-to-b from-blue-50/40 to-white dark:from-gray-800/40 dark:to-gray-900 rounded-2xl border border-blue-200/80 dark:border-blue-900/40 shadow-sm flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between pb-3 mb-3 border-b border-blue-100 dark:border-gray-800">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 flex items-center justify-center font-bold text-xs">
                          🏢
                        </div>
                        <h4 className="font-bold text-gray-900 dark:text-white text-base">
                          Tọa Độ Hệ Thống Đang Dùng
                        </h4>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-md text-xs font-semibold bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                        Hệ thống định tuyến
                      </span>
                    </div>

                    {/* Coordinates display */}
                    <div className="space-y-3">
                      <div className="p-3 bg-white dark:bg-gray-950/60 rounded-xl border border-blue-100 dark:border-gray-800">
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-gray-500 font-medium">Tọa độ GPS (Vĩ độ, Kinh độ)</span>
                          <button
                            onClick={() => handleCopy(`${inspectData.systemCoords.lat}, ${inspectData.systemCoords.lng}`, 'system_coords')}
                            className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700"
                          >
                            {copiedField === 'system_coords' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                            <span>{copiedField === 'system_coords' ? 'Đã chép' : 'Sao chép'}</span>
                          </button>
                        </div>
                        <div className="text-base font-mono font-bold text-gray-900 dark:text-white mt-1">
                          {inspectData.systemCoords.lat.toFixed(6)}, {inspectData.systemCoords.lng.toFixed(6)}
                        </div>
                      </div>

                      <div>
                        <span className="text-xs text-gray-500">Nguồn gốc nhận diện:</span>
                        <div className="text-xs font-semibold text-gray-800 dark:text-gray-200 mt-0.5 line-clamp-2">
                          {inspectData.systemCoords.resolvedName}
                        </div>
                        <div className="text-[11px] text-gray-400 mt-0.5 font-mono">
                          Nguồn: {inspectData.systemCoords.source}
                        </div>
                      </div>

                      <div className="pt-2 flex items-center justify-between border-t border-gray-100 dark:border-gray-800 text-sm">
                        <span className="text-gray-500">Cự ly đo từ kho Sóng Thần 1:</span>
                        <span className="font-bold text-blue-700 dark:text-blue-400 text-base">
                          {inspectData.systemDrivingDistanceKm} km
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-gray-100 dark:border-gray-800 text-xs text-gray-400">
                    Điểm xuất phát: Kho Sóng Thần 1 (Đường số 3, Dĩ An)
                  </div>
                </div>

                {/* Column 2: Google Maps Actual Coordinates */}
                <div className="p-5 bg-gradient-to-b from-emerald-50/40 to-white dark:from-gray-800/40 dark:to-gray-900 rounded-2xl border border-emerald-200/80 dark:border-emerald-900/40 shadow-sm flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between pb-3 mb-3 border-b border-emerald-100 dark:border-gray-800">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center font-bold text-xs">
                          🗺️
                        </div>
                        <h4 className="font-bold text-gray-900 dark:text-white text-base">
                          Tọa Độ Thực Tế Google Maps
                        </h4>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-md text-xs font-semibold bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                        Google Maps
                      </span>
                    </div>

                    {/* Coordinates display */}
                    <div className="space-y-3">
                      <div className="p-3 bg-white dark:bg-gray-950/60 rounded-xl border border-emerald-100 dark:border-gray-800">
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-gray-500 font-medium">Tọa độ đích đến (Lat, Lng)</span>
                          <button
                            onClick={() => handleCopy(`${inspectData.googleCoords.lat}, ${inspectData.googleCoords.lng}`, 'google_coords')}
                            className="flex items-center gap-1 text-xs text-emerald-600 hover:text-emerald-700"
                          >
                            {copiedField === 'google_coords' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                            <span>{copiedField === 'google_coords' ? 'Đã chép' : 'Sao chép'}</span>
                          </button>
                        </div>
                        <div className="text-base font-mono font-bold text-gray-900 dark:text-white mt-1">
                          {inspectData.googleCoords.lat.toFixed(6)}, {inspectData.googleCoords.lng.toFixed(6)}
                        </div>
                      </div>

                      <div>
                        <span className="text-xs text-gray-500">Địa chỉ chuẩn hóa trên Google Maps:</span>
                        <div className="text-xs font-semibold text-gray-800 dark:text-gray-200 mt-0.5 line-clamp-2">
                          {inspectData.googleCoords.formattedAddress}
                        </div>
                        {inspectData.plusCode && (
                          <div className="text-[11px] text-teal-600 dark:text-teal-400 font-mono mt-0.5 font-bold">
                            Mã Plus Code: {inspectData.plusCode}
                          </div>
                        )}
                      </div>

                      <div className="pt-2 flex items-center justify-between border-t border-gray-100 dark:border-gray-800 text-sm">
                        <span className="text-gray-500">Cự ly thực tế Google Maps:</span>
                        <span className="font-bold text-emerald-600 dark:text-emerald-400 text-base">
                          {inspectData.googleDrivingDistanceKm} km
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-gray-100 dark:border-gray-800 flex items-center gap-3">
                    <a
                      href={inspectData.googleMapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 text-xs text-blue-600 hover:underline font-medium"
                    >
                      <span>Mở vệ tinh Google Maps</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    <span className="text-gray-300">•</span>
                    <a
                      href={inspectData.googleDirectionsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 text-xs text-emerald-600 hover:underline font-medium"
                    >
                      <span>Xem lộ trình lái xe</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>

              </div>

              {/* Diagnosis Box */}
              <div className={`p-5 rounded-2xl border shadow-sm ${
                inspectData.discrepancyDiagnosis.severity === 'low'
                  ? 'bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800'
                  : inspectData.discrepancyDiagnosis.severity === 'medium'
                  ? 'bg-amber-50/60 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800'
                  : 'bg-red-50/60 dark:bg-red-950/20 border-red-200 dark:border-red-800'
              }`}>
                <div className="flex items-start gap-3">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                    inspectData.discrepancyDiagnosis.severity === 'low'
                      ? 'bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300'
                      : inspectData.discrepancyDiagnosis.severity === 'medium'
                      ? 'bg-amber-100 dark:bg-amber-900/60 text-amber-700 dark:text-amber-300'
                      : 'bg-red-100 dark:bg-red-900/60 text-red-700 dark:text-red-300'
                  }`}>
                    {inspectData.discrepancyDiagnosis.severity === 'low' ? (
                      <CheckCircle2 className="w-5 h-5" />
                    ) : inspectData.discrepancyDiagnosis.severity === 'medium' ? (
                      <AlertTriangle className="w-5 h-5" />
                    ) : (
                      <AlertOctagon className="w-5 h-5" />
                    )}
                  </div>

                  <div className="flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-base font-bold text-gray-900 dark:text-white">
                        {inspectData.discrepancyDiagnosis.title}
                      </h4>
                      <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-white/80 dark:bg-gray-900 border border-current shadow-xs">
                        Sai lệch vị trí: {inspectData.spatialDeltaKm} km (đường chim bay)
                      </span>
                    </div>

                    <p className="text-sm text-gray-700 dark:text-gray-300 mt-1.5 leading-relaxed">
                      <strong>Nguyên nhân chênh lệch:</strong> {inspectData.discrepancyDiagnosis.reason}
                    </p>

                    <div className="mt-2.5 text-xs text-gray-600 dark:text-gray-400 bg-white/80 dark:bg-gray-900/80 p-3 rounded-xl border border-gray-200/60 dark:border-gray-800 flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-blue-500 shrink-0" />
                      <div>
                        <strong>Khuyến nghị:</strong> {inspectData.discrepancyDiagnosis.recommendation}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Toolbar & Manual Coordinate Tuning */}
              <div className="p-5 bg-gray-50 dark:bg-gray-800/60 rounded-2xl border border-gray-200 dark:border-gray-800 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h5 className="font-bold text-gray-900 dark:text-white text-sm">
                      Công Cụ Hiệu Chỉnh & Áp Dụng Tọa Độ Chuẩn
                    </h5>
                    <p className="text-xs text-gray-500">
                      Dán đường link Google Maps chia sẻ từ điện thoại/máy tính hoặc chỉnh sửa tọa độ Lat, Lng trực tiếp
                    </p>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleApplyGoogleCoords}
                      className="px-3.5 py-2 text-xs font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100 rounded-xl border border-blue-200 dark:border-blue-800 transition"
                      title="Lưu tọa độ Google Maps vào hồ sơ khách hàng để định tuyến luôn chính xác"
                    >
                      Chỉ Lưu Tọa Độ GPS
                    </button>
                    
                    <button
                      onClick={handleApplyGoogleDistanceAndCoords}
                      className="px-4 py-2 text-xs font-bold text-white bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 rounded-xl shadow-md shadow-emerald-600/20 transition flex items-center gap-1.5"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Áp Dụng Khoảng Cách ({Math.round(inspectData.googleDrivingDistanceKm)} km) & Tọa Độ</span>
                    </button>
                  </div>
                </div>

                {/* Paste Google Maps URL box */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                  <div className="md:col-span-2">
                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Dán link Google Maps hoặc chuỗi tọa độ (VD: 10.8967, 106.7272)
                    </label>
                    <input
                      type="text"
                      value={pastedUrlOrCoords}
                      onChange={e => handleParsePastedInput(e.target.value)}
                      placeholder="Dán link https://maps.google.com/... hoặc tọa độ vào đây"
                      className="w-full px-3 py-2 text-xs bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-teal-500 focus:outline-none dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Vĩ độ (Latitude)
                    </label>
                    <input
                      type="text"
                      value={customLat}
                      onChange={e => setCustomLat(e.target.value)}
                      placeholder="10.8967"
                      className="w-full px-3 py-2 text-xs bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 rounded-xl font-mono focus:ring-2 focus:ring-teal-500 focus:outline-none dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Kinh độ (Longitude)
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={customLng}
                        onChange={e => setCustomLng(e.target.value)}
                        placeholder="106.7272"
                        className="w-full px-3 py-2 text-xs bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 rounded-xl font-mono focus:ring-2 focus:ring-teal-500 focus:outline-none dark:text-white"
                      />
                      <button
                        onClick={handleSaveCustomCoords}
                        className="px-3 py-2 bg-gray-800 hover:bg-gray-900 dark:bg-gray-700 dark:hover:bg-gray-600 text-white rounded-xl text-xs font-bold whitespace-nowrap transition"
                      >
                        Lưu
                      </button>
                    </div>
                  </div>
                </div>

              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-gray-50 dark:bg-gray-850 border-t border-gray-200 dark:border-gray-800 flex items-center justify-between">
          <div className="text-xs text-gray-500 dark:text-gray-400">
            Kho cơ sở: <strong>{baseAddress}</strong>
          </div>
          <button
            onClick={onClose}
            className="px-5 py-2 bg-gray-200 hover:bg-gray-300 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-800 dark:text-gray-200 rounded-xl font-medium transition text-sm"
          >
            Đóng
          </button>
        </div>

      </div>
    </div>
  );
}
