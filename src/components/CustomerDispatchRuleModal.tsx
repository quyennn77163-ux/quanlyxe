import React, { useState } from 'react';
import { Customer, Driver } from '../types';
import { X, Save, ShieldAlert, Star, Truck, Users, FileText, Check, AlertTriangle, Info, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  customer: Customer | null;
  drivers: Driver[];
  onSaveCustomer: (updatedCustomer: Customer) => void;
}

export default function CustomerDispatchRuleModal({
  isOpen,
  onClose,
  customer,
  drivers = [],
  onSaveCustomer
}: Props) {
  if (!isOpen || !customer) return null;

  const [allowedDrivers, setAllowedDrivers] = useState<string[]>(customer.allowedDriverNames || []);
  const [bannedDrivers, setBannedDrivers] = useState<string[]>(customer.bannedDriverNames || []);
  const [maxTonnage, setMaxTonnage] = useState<string>(customer.maxTonnageTon ? customer.maxTonnageTon.toString() : '');
  const [helperCount, setHelperCount] = useState<number | undefined>(customer.defaultHelperCount);
  const [deliveryNotes, setDeliveryNotes] = useState<string>(customer.deliveryNotes || '');

  // Toggle allowed driver
  const toggleAllowedDriver = (driverName: string) => {
    if (allowedDrivers.includes(driverName)) {
      setAllowedDrivers(prev => prev.filter(n => n !== driverName));
    } else {
      // Remove from banned if adding to allowed
      setBannedDrivers(prev => prev.filter(n => n !== driverName));
      setAllowedDrivers(prev => [...prev, driverName]);
    }
  };

  // Toggle banned driver
  const toggleBannedDriver = (driverName: string) => {
    if (bannedDrivers.includes(driverName)) {
      setBannedDrivers(prev => prev.filter(n => n !== driverName));
    } else {
      // Remove from allowed if adding to banned
      setAllowedDrivers(prev => prev.filter(n => n !== driverName));
      setBannedDrivers(prev => [...prev, driverName]);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();

    const parsedTonnage = maxTonnage ? parseFloat(maxTonnage) : undefined;

    const updated: Customer = {
      ...customer,
      allowedDriverNames: allowedDrivers.length > 0 ? allowedDrivers : undefined,
      bannedDriverNames: bannedDrivers.length > 0 ? bannedDrivers : undefined,
      maxTonnageTon: (parsedTonnage && !isNaN(parsedTonnage) && parsedTonnage > 0) ? parsedTonnage : undefined,
      defaultHelperCount: helperCount !== undefined ? helperCount : undefined,
      deliveryNotes: deliveryNotes.trim() || undefined
    };

    onSaveCustomer(updated);
    toast.success(`Đã lưu quy tắc điều phối cho khách hàng "${customer.name}"!`);
    onClose();
  };

  const activeDrivers = drivers.filter(d => d.status === 'active' && d.name !== 'Khách' && d.name !== 'Chưa xếp xe');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/70 backdrop-blur-xs animate-in fade-in duration-150">
      <div 
        className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-blue-700 via-indigo-700 to-slate-800 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/20 rounded-xl backdrop-blur-xs">
              <Truck size={20} />
            </div>
            <div>
              <h3 className="text-base font-black tracking-tight">
                Cấu Hình Quy Tắc Điều Phối & Giao Nhận
              </h3>
              <p className="text-xs text-blue-100 truncate max-w-md">
                Khách hàng: <strong>{customer.name}</strong> {customer.code ? `(${customer.code})` : ''}
              </p>
            </div>
          </div>

          <button 
            type="button"
            onClick={onClose}
            className="p-1.5 text-white/80 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Customer Address Banner */}
        <div className="px-5 py-2.5 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 flex items-center justify-between gap-2 shrink-0">
          <div className="truncate">
            <span className="font-bold text-slate-500">Địa chỉ: </span>
            <span className="font-medium text-slate-800 dark:text-slate-100">{customer.address || 'Chưa có địa chỉ'}</span>
          </div>
          <span className="font-mono font-bold text-blue-600 dark:text-blue-400 shrink-0">
            {customer.distanceKm} km
          </span>
        </div>

        {/* Form Content */}
        <form onSubmit={handleSave} className="p-5 overflow-y-auto space-y-5 flex-1 text-xs">
          
          {/* MỤC 1: TÀI XẾ ĐƯỢC PHÉP / ƯU TIÊN */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="font-black text-slate-800 dark:text-slate-100 flex items-center gap-1.5 text-xs uppercase tracking-wide">
                <Star size={14} className="text-amber-500" />
                <span>1. Tài Xế Ưu Tiên / Được Phép Vào</span>
              </label>
              <span className="text-[11px] text-slate-400">
                (Nếu không chọn, mặc định ai cũng được đi)
              </span>
            </div>
            <p className="text-[11px] text-slate-500">
              Chọn các tài xế quen đường, có thẻ an toàn KCN hoặc được khách hàng chỉ định:
            </p>

            <div className="flex flex-wrap gap-1.5 pt-1">
              {activeDrivers.map(d => {
                const isSelected = allowedDrivers.includes(d.name);
                const isBanned = bannedDrivers.includes(d.name);
                return (
                  <button
                    key={`allow-${d.id}`}
                    type="button"
                    disabled={isBanned}
                    onClick={() => toggleAllowedDriver(d.name)}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                      isSelected
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                        : isBanned
                        ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 border-slate-200 dark:border-slate-700 opacity-40 cursor-not-allowed'
                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:border-emerald-500'
                    }`}
                  >
                    {isSelected && <Check size={12} />}
                    <span>{d.name}</span>
                    {d.defaultVehiclePlate && (
                      <span className="text-[10px] opacity-75 font-mono">({d.defaultVehiclePlate})</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* MỤC 2: TÀI XẾ BỊ CẤM VÀO */}
          <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <label className="font-black text-rose-700 dark:text-rose-400 flex items-center gap-1.5 text-xs uppercase tracking-wide">
                <ShieldAlert size={14} className="text-rose-600" />
                <span>2. Tài Xế Bị Cấm Vào Điểm Này</span>
              </label>
              <span className="text-[11px] text-rose-500 font-bold">
                {bannedDrivers.length > 0 ? `Đang cấm ${bannedDrivers.length} tài xế` : 'Chưa có ai bị cấm'}
              </span>
            </div>
            <p className="text-[11px] text-slate-500">
              Chọn các tài xế tuyệt đối không được giao hàng tới điểm này (kho sẽ từ chối nhận xe nếu đi vào):
            </p>

            <div className="flex flex-wrap gap-1.5 pt-1">
              {activeDrivers.map(d => {
                const isBanned = bannedDrivers.includes(d.name);
                const isAllowed = allowedDrivers.includes(d.name);
                return (
                  <button
                    key={`ban-${d.id}`}
                    type="button"
                    disabled={isAllowed}
                    onClick={() => toggleBannedDriver(d.name)}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                      isBanned
                        ? 'bg-rose-600 text-white border-rose-600 shadow-2xs'
                        : isAllowed
                        ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 border-slate-200 dark:border-slate-700 opacity-40 cursor-not-allowed'
                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:border-rose-500'
                    }`}
                  >
                    {isBanned && <ShieldAlert size={12} />}
                    <span>{d.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* MỤC 3: TẢI TRỌNG XE TỐI ĐA */}
          <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <label className="font-black text-slate-800 dark:text-slate-100 flex items-center gap-1.5 text-xs uppercase tracking-wide">
                <Truck size={14} className="text-blue-600" />
                <span>3. Tải Trọng Xe Tối Đa Được Vào (Tấn)</span>
              </label>
              <span className="text-[11px] text-slate-500 font-medium">
                Giới hạn đường hẻm / cầu yếu / biển báo cấm tải
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {[
                { label: 'Không giới hạn', val: '' },
                { label: 'Xe nhỏ < 3T', val: '2.5' },
                { label: 'Tối đa 5 Tấn', val: '5' },
                { label: 'Tối đa 8 Tấn', val: '8' },
                { label: 'Xe Cont / > 8T', val: '15' }
              ].map(opt => (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => setMaxTonnage(opt.val)}
                  className={`py-2 px-2.5 rounded-lg border text-center font-bold text-xs transition-all cursor-pointer ${
                    maxTonnage === opt.val
                      ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:border-blue-400'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 pt-1">
              <span className="text-slate-500 font-medium">Hoặc nhập số tấn chính xác:</span>
              <input
                type="number"
                step="0.1"
                min="0"
                placeholder="VD: 3.5 hoặc 5.2"
                value={maxTonnage}
                onChange={e => setMaxTonnage(e.target.value)}
                className="w-28 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold font-mono text-xs outline-none focus:border-blue-500"
              />
              <span className="font-bold text-slate-500">Tấn</span>
            </div>
          </div>

          {/* MỤC 4: SỐ LƯỢNG LƠ XE KHUYẾN NGHỊ */}
          <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <label className="font-black text-slate-800 dark:text-slate-100 flex items-center gap-1.5 text-xs uppercase tracking-wide">
                <Users size={14} className="text-purple-600" />
                <span>4. Số Lượng Lơ Xe Khuyến Nghị</span>
              </label>
              <span className="text-[11px] text-slate-500 font-medium">
                Tùy theo kho có xe nâng hoặc phải bốc tay
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { label: 'Tùy chuyến (Không cố định)', val: undefined },
                { label: '0 Lơ (Kho khách tự bốc)', val: 0 },
                { label: '1 Lơ phụ xe', val: 1 },
                { label: '2 Lơ (Hàng nặng bốc tay)', val: 2 }
              ].map(opt => (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => setHelperCount(opt.val)}
                  className={`py-2 px-2.5 rounded-lg border text-center font-bold text-xs transition-all cursor-pointer ${
                    helperCount === opt.val
                      ? 'bg-purple-600 text-white border-purple-600 shadow-2xs'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:border-purple-400'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* MỤC 5: GHI CHÚ GIAO NHẬN & CUNG ĐƯỜNG */}
          <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <label className="font-black text-slate-800 dark:text-slate-100 flex items-center gap-1.5 text-xs uppercase tracking-wide">
              <FileText size={14} className="text-slate-600" />
              <span>5. Ghi Chú Giao Nhận & Cung Đường (Giờ cấm tải, Cổng vào)</span>
            </label>
            <textarea
              rows={2}
              placeholder="VD: Cổng 2 KCN Tân Đô. Cấm tải từ 06:00 - 08:30 và 16:30 - 19:00. Tài xế bắt buộc mặc áo phản quang và giày bảo hộ. SĐT bảo vệ: 0272..."
              value={deliveryNotes}
              onChange={e => setDeliveryNotes(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium outline-none focus:border-blue-500"
            />
          </div>

        </form>

        {/* Footer */}
        <div className="px-5 py-3 bg-slate-50 dark:bg-slate-800/80 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
          <div className="text-[11px] text-slate-500 flex items-center gap-1">
            <Info size={13} className="text-blue-500 shrink-0" />
            <span>Quy tắc này sẽ tự động hiển thị gợi ý khi điều phối tạo chuyến cho khách hàng này.</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setAllowedDrivers([]);
                setBannedDrivers([]);
                setMaxTonnage('');
                setHelperCount(undefined);
                setDeliveryNotes('');
                toast.success('Đã xóa trắng quy tắc & ghi chú!');
              }}
              className="px-3 py-2 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1 border border-rose-200 dark:border-rose-900"
              title="Xóa trắng toàn bộ ghi chú và quy tắc giao nhận của khách hàng này"
            >
              <Trash2 size={13} />
              <span>Xóa Trắng</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-200 rounded-lg text-xs font-bold transition-colors cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 shadow-2xs"
            >
              <Save size={14} />
              <span>Lưu Quy Tắc</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
