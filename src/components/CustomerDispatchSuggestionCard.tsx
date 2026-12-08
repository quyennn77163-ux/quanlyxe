import React from 'react';
import { Customer, Driver, Vehicle, Helper } from '../types';
import { Sparkles, ShieldAlert, Star, Truck, Users, AlertTriangle, Check, Info, ArrowRight } from 'lucide-react';

interface Props {
  customer?: Customer | null;
  currentDriver?: string;
  currentVehiclePlate?: string;
  currentHelperCount?: number;
  currentHelperIds?: string[];
  drivers?: Driver[];
  vehicles?: Vehicle[];
  helpers?: Helper[];
  compact?: boolean;
  onApplySuggestion?: (suggestion: {
    driverName?: string;
    vehiclePlate?: string;
    helperCount?: number;
    helperIds?: string[];
  }) => void;
}

export default function CustomerDispatchSuggestionCard({
  customer,
  currentDriver,
  currentVehiclePlate,
  currentHelperCount,
  currentHelperIds,
  drivers = [],
  vehicles = [],
  helpers = [],
  compact = false,
  onApplySuggestion
}: Props) {
  if (!customer) return null;

  const actualHelperCount = typeof currentHelperCount === 'number' 
    ? currentHelperCount 
    : (currentHelperIds ? currentHelperIds.length : 0);

  const hasRules = !!(
    (customer.allowedDriverNames && customer.allowedDriverNames.length > 0) ||
    (customer.bannedDriverNames && customer.bannedDriverNames.length > 0) ||
    customer.maxTonnageTon ||
    customer.defaultHelperCount !== undefined ||
    customer.deliveryNotes
  );

  // Check real-time violations
  const isDriverBanned = !!(
    currentDriver &&
    customer.bannedDriverNames &&
    customer.bannedDriverNames.includes(currentDriver)
  );

  const currentVehicleObj = vehicles.find(v => v.plate === currentVehiclePlate);
  const isVehicleOverweight = !!(
    customer.maxTonnageTon &&
    currentVehicleObj &&
    currentVehicleObj.tonnageTon &&
    currentVehicleObj.tonnageTon > customer.maxTonnageTon
  );

  // Find candidate driver and vehicle for 1-click apply
  const candidateDriver = customer.allowedDriverNames && customer.allowedDriverNames.length > 0
    ? customer.allowedDriverNames[0]
    : undefined;

  let candidateVehicle: string | undefined = undefined;
  if (candidateDriver) {
    const drvObj = drivers.find(d => d.name === candidateDriver);
    if (drvObj?.defaultVehiclePlate) {
      const vObj = vehicles.find(v => v.plate === drvObj.defaultVehiclePlate);
      if (!customer.maxTonnageTon || !vObj?.tonnageTon || vObj.tonnageTon <= customer.maxTonnageTon) {
        candidateVehicle = drvObj.defaultVehiclePlate;
      }
    }
  }

  // If candidate vehicle not found yet but there's a max tonnage constraint
  if (!candidateVehicle && customer.maxTonnageTon) {
    const suitableVeh = vehicles.find(v => (v.tonnageTon || 0) <= customer.maxTonnageTon! && v.status === 'active');
    if (suitableVeh) {
      candidateVehicle = suitableVeh.plate;
    }
  }

  const handleApply = () => {
    if (!onApplySuggestion) return;

    let targetHelperIds: string[] | undefined = undefined;
    if (customer.defaultHelperCount !== undefined) {
      targetHelperIds = helpers.slice(0, customer.defaultHelperCount).map(h => h.id);
    }

    onApplySuggestion({
      driverName: candidateDriver,
      vehiclePlate: candidateVehicle,
      helperCount: customer.defaultHelperCount,
      helperIds: targetHelperIds
    });
  };

  if (compact) {
    return (
      <div className="space-y-1 text-xs">
        {/* Real-time CRITICAL ALERTS */}
        {isDriverBanned && (
          <div className="px-2 py-1 rounded-lg bg-rose-50 border border-rose-300 text-rose-800 text-[11px] font-bold flex items-center gap-1.5 animate-pulse">
            <ShieldAlert className="text-rose-600 shrink-0" size={13} />
            <span>CẢNH BÁO: Tài xế <strong>{currentDriver}</strong> bị CẤM vào khách này!</span>
          </div>
        )}

        {isVehicleOverweight && (
          <div className="px-2 py-1 rounded-lg bg-amber-50 border border-amber-300 text-amber-900 text-[11px] font-bold flex items-center gap-1.5">
            <AlertTriangle className="text-amber-600 shrink-0" size={13} />
            <span>CẢNH BÁO TẢI: Xe {currentVehiclePlate} ({currentVehicleObj?.tonnageTon}T) vượt tải tối đa ≤ {customer.maxTonnageTon}T!</span>
          </div>
        )}

        {hasRules ? (
          <div className="px-2 py-1 rounded-lg bg-blue-50/70 border border-blue-200 text-slate-700 flex flex-wrap items-center justify-between gap-1 text-[11px]">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-bold text-blue-900 flex items-center gap-1">
                <Sparkles size={11} className="text-blue-600" /> Quy tắc:
              </span>
              {customer.allowedDriverNames && customer.allowedDriverNames.length > 0 && (
                <span className="text-emerald-700 font-semibold text-[10px]">
                  ⭐ Ưu tiên: <strong>{customer.allowedDriverNames.join(', ')}</strong>
                </span>
              )}
              {customer.maxTonnageTon && (
                <span className="text-blue-700 font-semibold text-[10px]">
                  🚚 Tải: <strong>≤ {customer.maxTonnageTon}T</strong>
                </span>
              )}
              {customer.defaultHelperCount !== undefined && (
                <span className="text-purple-700 font-semibold text-[10px]">
                  👥 Lơ: <strong>{customer.defaultHelperCount}</strong>
                </span>
              )}
            </div>

            {onApplySuggestion && (candidateDriver || candidateVehicle || customer.defaultHelperCount !== undefined) && (
              <button
                type="button"
                onClick={handleApply}
                className="px-2 py-0.5 bg-blue-600 hover:bg-blue-700 text-white rounded font-bold text-[10px] transition-all cursor-pointer flex items-center gap-1 shrink-0 shadow-2xs ml-auto"
                title="Tự động áp dụng tài xế, xe và lơ phù hợp"
              >
                <span>⚡ Áp Dụng</span>
              </button>
            )}
          </div>
        ) : (
          <div className="text-[10px] text-slate-400 flex items-center gap-1 px-0.5">
            <Check size={11} className="text-emerald-500" />
            <span>Mọi xe và tài xế đều được phép vào.</span>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {/* Real-time CRITICAL ALERTS */}
      {isDriverBanned && (
        <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border-2 border-rose-500 text-rose-900 dark:text-rose-200 text-xs flex items-start gap-2.5 animate-pulse shadow-sm">
          <ShieldAlert className="text-rose-600 shrink-0 mt-0.5" size={18} />
          <div>
            <div className="font-black text-rose-700 dark:text-rose-300">
              CẢNH BÁO ĐỎ: TÀI XẾ BỊ CẤM VÀO ĐỊA CHỈ NÀY!
            </div>
            <p className="mt-0.5 font-medium">
              Tài xế <strong>{currentDriver}</strong> nằm trong danh sách <strong>bị cấm vào</strong> kho khách hàng "{customer.name}". Vui lòng chọn tài xế khác để tránh bị từ chối nhận hàng.
            </p>
          </div>
        </div>
      )}

      {isVehicleOverweight && (
        <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/60 border-2 border-amber-500 text-amber-900 dark:text-amber-200 text-xs flex items-start gap-2.5 shadow-sm">
          <AlertTriangle className="text-amber-600 shrink-0 mt-0.5" size={18} />
          <div>
            <div className="font-black text-amber-800 dark:text-amber-300">
              CẢNH BÁO TẢI TRỌNG XE VƯỢT QUÁ GIỚI HẠN!
            </div>
            <p className="mt-0.5 font-medium">
              Xe <strong>{currentVehiclePlate}</strong> ({currentVehicleObj?.tonnageTon} Tấn) vượt quá mức tải tối đa <strong>≤ {customer.maxTonnageTon} Tấn</strong> của cung đường này.
            </p>
          </div>
        </div>
      )}

      {/* SMART RECOMMENDATION CARD */}
      {hasRules ? (
        <div className="p-3 rounded-xl bg-gradient-to-r from-blue-50/80 via-indigo-50/60 to-purple-50/80 dark:from-slate-800/80 dark:via-indigo-950/40 dark:to-slate-800/80 border border-blue-200/80 dark:border-blue-900/60 text-xs space-y-2 shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <span className="font-black text-blue-900 dark:text-blue-300 flex items-center gap-1.5 uppercase text-[11px] tracking-wide">
              <Sparkles size={14} className="text-blue-600 animate-pulse" />
              <span>Gợi Ý Điều Phối Theo Quy Tắc Khách Hàng:</span>
            </span>

            {onApplySuggestion && (candidateDriver || candidateVehicle || customer.defaultHelperCount !== undefined) && (
              <button
                type="button"
                onClick={handleApply}
                className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold text-[11px] transition-all cursor-pointer flex items-center gap-1 shadow-2xs"
                title="Tự động điền tài xế, xe và số lượng lơ theo đề xuất"
              >
                <span>⚡ Áp Dụng Đề Xuất</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-0.5">
            {/* 1. Tài xế */}
            <div className="bg-white/80 dark:bg-slate-900/70 p-2 rounded-lg border border-slate-200/70 dark:border-slate-800 space-y-1">
              <span className="text-[10px] font-bold text-slate-500 uppercase flex items-center gap-1">
                <Star size={11} className="text-amber-500" />
                <span>Tài xế giao hàng:</span>
              </span>
              <div className="space-y-0.5 text-[11px]">
                {customer.allowedDriverNames && customer.allowedDriverNames.length > 0 ? (
                  <div className="font-bold text-emerald-700 dark:text-emerald-400">
                    ⭐ Ưu tiên: {customer.allowedDriverNames.join(', ')}
                  </div>
                ) : (
                  <div className="text-slate-600 dark:text-slate-400">
                    ✓ Mọi tài xế đều được
                  </div>
                )}
                {customer.bannedDriverNames && customer.bannedDriverNames.length > 0 && (
                  <div className="font-bold text-rose-600 dark:text-rose-400 text-[10px]">
                    ⛔ Cấm: {customer.bannedDriverNames.join(', ')}
                  </div>
                )}
              </div>
            </div>

            {/* 2. Xe & Tải trọng */}
            <div className="bg-white/80 dark:bg-slate-900/70 p-2 rounded-lg border border-slate-200/70 dark:border-slate-800 space-y-1">
              <span className="text-[10px] font-bold text-slate-500 uppercase flex items-center gap-1">
                <Truck size={11} className="text-blue-500" />
                <span>Tải trọng đường vào:</span>
              </span>
              <div className="text-[11px]">
                {customer.maxTonnageTon ? (
                  <div className="font-bold text-blue-700 dark:text-blue-300">
                    🚚 Tối đa: ≤ {customer.maxTonnageTon} Tấn
                  </div>
                ) : (
                  <div className="text-slate-600 dark:text-slate-400">
                    ✓ Không giới hạn tải
                  </div>
                )}
                {candidateVehicle && (
                  <div className="text-[10px] text-slate-500 font-mono">
                    Gợi ý xe: {candidateVehicle}
                  </div>
                )}
              </div>
            </div>

            {/* 3. Lơ xe */}
            <div className="bg-white/80 dark:bg-slate-900/70 p-2 rounded-lg border border-slate-200/70 dark:border-slate-800 space-y-1">
              <span className="text-[10px] font-bold text-slate-500 uppercase flex items-center gap-1">
                <Users size={11} className="text-purple-500" />
                <span>Nhân lực lơ xe:</span>
              </span>
              <div className="text-[11px]">
                {customer.defaultHelperCount !== undefined ? (
                  <div className="font-bold text-purple-700 dark:text-purple-300">
                    👥 Khuyến nghị: {customer.defaultHelperCount} lơ xe
                  </div>
                ) : (
                  <div className="text-slate-600 dark:text-slate-400">
                    Tùy theo lượng hàng
                  </div>
                )}
                <div className="text-[10px] text-slate-500">
                  Hiện chọn: {actualHelperCount} lơ
                </div>
              </div>
            </div>
          </div>

          {/* Ghi chú cung đường / giờ cấm */}
          {customer.deliveryNotes && (
            <div className="pt-1 text-[11px] text-slate-700 dark:text-slate-300 bg-white/60 dark:bg-slate-900/40 p-1.5 rounded-lg border border-slate-200/50 dark:border-slate-800 flex items-start gap-1.5">
              <Info size={13} className="text-blue-600 shrink-0 mt-0.5" />
              <span><strong>Lưu ý giao nhận: </strong>{customer.deliveryNotes}</span>
            </div>
          )}
        </div>
      ) : (
        <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 flex items-center gap-1.5">
          <Info size={12} className="text-slate-400 shrink-0" />
          <span>Khách hàng này chưa có ghi chú giới hạn đặc biệt (mọi tài xế và các loại xe đều được phép vào).</span>
        </div>
      )}
    </div>
  );
}
