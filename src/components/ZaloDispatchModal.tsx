import React, { useState, useMemo } from 'react';
import { 
  X, MessageSquare, Copy, Check, ExternalLink, 
  Truck, Calendar, MapPin, Users, Send, Settings2, Webhook, Loader2
} from 'lucide-react';
import { Trip, Customer, Helper, Settings } from '../types';
import toast from 'react-hot-toast';
import { sendZaloDispatchWebhook } from '../utils/zaloWebhookService';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  trips: Trip[];
  customers: Customer[];
  helpers: Helper[];
  initialDriver?: string;
  initialDate?: string;
  vehicleMap?: Record<string, string>; // driver -> plate
  settings?: Settings;
  onNavigateToSettings?: () => void;
}

export default function ZaloDispatchModal({
  isOpen,
  onClose,
  trips,
  customers,
  helpers,
  initialDriver,
  initialDate,
  vehicleMap = {},
  settings,
  onNavigateToSettings
}: Props) {
  const [selectedDate, setSelectedDate] = useState(() => initialDate || new Date().toISOString().split('T')[0]);
  const [selectedDriver, setSelectedDriver] = useState<string>(() => initialDriver || 'all');
  const [includeMapsLink, setIncludeMapsLink] = useState(true);
  const [includeWeight, setIncludeWeight] = useState(true);
  const [includeWarehouse, setIncludeWarehouse] = useState(true);
  const [copied, setCopied] = useState(false);
  const [isSendingWebhook, setIsSendingWebhook] = useState(false);

  // Retrieve current active settings from prop or localStorage
  const activeSettings = useMemo(() => {
    if (settings?.zaloWebhookUrl) return settings;
    try {
      const stored = localStorage.getItem('app_settings');
      return stored ? JSON.parse(stored) : settings;
    } catch {
      return settings;
    }
  }, [settings]);

  // Filter trips by date
  const dateTrips = useMemo(() => {
    return trips.filter(t => t.date === selectedDate);
  }, [trips, selectedDate]);

  // Unique drivers on this date
  const driversOnDate = useMemo(() => {
    const list = Array.from(new Set(dateTrips.map(t => t.driver).filter(Boolean)));
    return list.sort();
  }, [dateTrips]);

  // Customer lookup map
  const customerMap = useMemo(() => {
    const map = new Map<string, Customer>();
    customers.forEach(c => map.set(c.id, c));
    return map;
  }, [customers]);

  // Helper lookup map
  const helperMap = useMemo(() => {
    const map = new Map<string, string>();
    helpers.forEach(h => map.set(h.id, h.name));
    return map;
  }, [helpers]);

  // Generate Zalo message text
  const generatedMessage = useMemo(() => {
    const targetDrivers = selectedDriver === 'all' 
      ? driversOnDate.filter(d => d !== 'Chưa xếp xe')
      : [selectedDriver];

    if (targetDrivers.length === 0) {
      return `Không có chuyến xe nào được điều phối trong ngày ${selectedDate}.`;
    }

    const sections = targetDrivers.map(driver => {
      const dTrips = dateTrips
        .filter(t => t.driver === driver)
        .sort((a, b) => a.tripNumber - b.tripNumber);

      if (dTrips.length === 0) return null;

      const totalBags = dTrips.reduce((s, t) => s + (Number(t.bags) || 0), 0);
      const totalTons = (totalBags * 25 / 1000).toFixed(1);
      const plate = vehicleMap[driver] || 'Đội xe';

      // Find helpers assigned to this driver
      const helperNames = Array.from(new Set(
        dTrips.flatMap(t => {
          if (t.helperIds && t.helperIds.length > 0) {
            return t.helperIds.map(hid => helperMap.get(hid) || hid);
          }
          if (t.helperId) {
            return [helperMap.get(t.helperId) || t.helperId];
          }
          return [];
        })
      )).join(', ') || 'Chưa xếp lơ';

      let text = `🚛 [LỆNH ĐIỀU XE - ${selectedDate.split('-').reverse().join('/')}]\n`;
      text += `👤 Tài xế: ${driver} | 🚚 Xe: ${plate}\n`;
      text += `👥 Lơ xe: ${helperNames}\n`;
      text += `📍 Tổng cộng: ${dTrips.length} chuyến | ${totalBags.toLocaleString()} bao (~${totalTons} tấn)\n`;
      text += `──────────────────────\n`;

      dTrips.forEach((t, idx) => {
        const cust = t.customerId ? customerMap.get(t.customerId) : null;
        const custName = cust ? cust.name : (t.customerName || 'Khách hàng');
        const custCode = cust?.code ? `[${cust.code}] ` : '';
        const address = cust?.address || 'Theo thỏa thuận';
        const wh = t.warehouse ? ` (${t.warehouse})` : '';

        text += `🔹 Chuyến ${t.tripNumber} (C${t.tripNumber}): ${custCode}${custName}\n`;
        if (includeWeight) {
          text += `   📦 Số lượng: ${t.bags.toLocaleString()} bao${includeWarehouse ? wh : ''}\n`;
        }
        text += `   🏠 Địa chỉ: ${address}\n`;

        if (includeMapsLink) {
          if (cust?.lat && cust?.lng) {
            text += `   🗺️ Chỉ đường: https://www.google.com/maps/dir/?api=1&destination=${cust.lat},${cust.lng}\n`;
          } else if (cust?.address) {
            text += `   🗺️ Chỉ đường: https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(cust.address)}\n`;
          }
        }
        if (t.note) {
          text += `   ⚠️ Lưu ý: ${t.note}\n`;
        }
        text += `\n`;
      });

      text += `⚠️ Yêu cầu: Kiểm tra kỹ tem niêm phong, chằng buộc hàng an toàn trước khi xuất bến! Chúc anh lái xe vạn dặm bình an.`;
      return text;
    }).filter(Boolean);

    return sections.join('\n\n==============================\n\n');
  }, [dateTrips, selectedDriver, driversOnDate, selectedDate, vehicleMap, helperMap, customerMap, includeWeight, includeWarehouse, includeMapsLink]);

  const handleCopy = () => {
    navigator.clipboard.writeText(generatedMessage);
    setCopied(true);
    toast.success('Đã sao chép lệnh điều xe vào bộ nhớ tạm!');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleOpenZalo = () => {
    handleCopy();
    window.open('https://chat.zalo.me', '_blank');
  };

  const handleSendViaWebhook = async () => {
    const webhookUrl = activeSettings?.zaloWebhookUrl;
    if (!webhookUrl || !webhookUrl.trim().startsWith('http')) {
      toast.error('Chưa cấu hình Zalo Webhook URL! Vui lòng vào Cài Đặt để thiết lập đường dẫn Webhook.', {
        duration: 4000
      });
      if (onNavigateToSettings) {
        onClose();
        onNavigateToSettings();
      }
      return;
    }

    setIsSendingWebhook(true);
    try {
      const res = await sendZaloDispatchWebhook({
        webhookUrl: webhookUrl.trim(),
        secretToken: activeSettings?.zaloSecretToken,
        channelName: activeSettings?.zaloChannelName,
        messageText: generatedMessage,
        driver: selectedDriver === 'all' ? undefined : selectedDriver,
        date: selectedDate,
        trips: dateTrips
      });

      if (res.success) {
        toast.success(`Đã tự động bắn lệnh điều xe qua Zalo Webhook thành công!`, {
          duration: 4000
        });
      } else {
        toast.error(`Gửi Zalo Webhook thất bại: ${res.error || 'Máy chủ không phản hồi'}`);
      }
    } catch (err: any) {
      toast.error(`Lỗi gửi Webhook: ${err?.message || err}`);
    } finally {
      setIsSendingWebhook(false);
    }
  };

  if (!isOpen) return null;

  const isWebhookReady = !!(activeSettings?.zaloWebhookUrl && activeSettings.zaloWebhookUrl.trim().startsWith('http'));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
      <div 
        className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[90vh]"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-primary-600 text-white">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-white/10 rounded-lg">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-lg">Xuất Lệnh Điều Xe Zalo / SMS</h3>
              <p className="text-xs text-primary-100">Định dạng tin nhắn chuẩn lộ trình và link Google Maps gửi tài xế</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 hover:bg-white/10 rounded-lg transition-colors text-white"
          >
            <X size={20} />
          </button>
        </div>

        {/* Controls */}
        <div className="p-4 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1">
              <Calendar size={14} /> Ngày:
            </label>
            <input 
              type="date"
              value={selectedDate}
              onChange={e => setSelectedDate(e.target.value)}
              className="px-3 py-1.5 text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg shadow-2xs outline-none focus:border-primary-500"
            />
          </div>

          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1">
              <Truck size={14} /> Tài xế:
            </label>
            <select
              value={selectedDriver}
              onChange={e => setSelectedDriver(e.target.value)}
              className="px-3 py-1.5 text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg shadow-2xs outline-none focus:border-primary-500"
            >
              <option value="all">Tất cả tài xế ({driversOnDate.length})</option>
              {driversOnDate.map(d => (
                <option key={d} value={d}>Tài xế {d}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-4 ml-auto text-xs font-medium text-slate-600 dark:text-slate-300">
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input 
                type="checkbox" 
                checked={includeMapsLink}
                onChange={e => setIncludeMapsLink(e.target.checked)}
                className="rounded border-slate-300 text-primary-600 focus:ring-primary-500"
              />
              Link Maps
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input 
                type="checkbox" 
                checked={includeWarehouse}
                onChange={e => setIncludeWarehouse(e.target.checked)}
                className="rounded border-slate-300 text-primary-600 focus:ring-primary-500"
              />
              Kho hàng
            </label>
          </div>
        </div>

        {/* Message Preview */}
        <div className="flex-1 p-4 overflow-y-auto bg-slate-950 font-mono text-xs text-emerald-400 whitespace-pre-wrap leading-relaxed select-all selection:bg-emerald-900 selection:text-white">
          {generatedMessage}
        </div>

        {/* Footer Actions */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between p-4 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 gap-3">
          <div className="flex items-center gap-2 text-xs">
            <span className={`w-2 h-2 rounded-full ${isWebhookReady ? 'bg-emerald-500 animate-pulse' : 'bg-amber-400'}`}></span>
            {isWebhookReady ? (
              <span className="text-emerald-700 dark:text-emerald-400 font-semibold flex items-center gap-1">
                <Webhook size={12} /> Webhook Zalo: Đã sẵn sàng
              </span>
            ) : (
              <span className="text-amber-700 dark:text-amber-400 font-medium">
                Chưa cài Webhook URL ({onNavigateToSettings ? 'Bấm để cài đặt' : 'Cài đặt tại tab Cài Đặt'})
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Primary Direct Webhook Button */}
            <button
              onClick={handleSendViaWebhook}
              disabled={isSendingWebhook}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-95 text-white transition-all shadow-xs disabled:opacity-50 cursor-pointer"
              title="Bắn thông báo trực tiếp qua Zalo Webhook không cần mở popup"
            >
              {isSendingWebhook ? <Loader2 size={14} className="animate-spin" /> : <Webhook size={14} />}
              <span>{isSendingWebhook ? 'Đang gửi...' : 'Gửi Qua Zalo Webhook'}</span>
            </button>

            <button
              onClick={handleCopy}
              className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl transition-all shadow-xs cursor-pointer ${
                copied 
                  ? 'bg-emerald-600 text-white' 
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? 'Đã sao chép!' : 'Sao chép'}
            </button>

            <button
              onClick={handleOpenZalo}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl bg-slate-700 hover:bg-slate-800 text-white transition-all shadow-xs cursor-pointer"
              title="Mở Zalo Web thủ công"
            >
              <ExternalLink size={14} />
              <span>Zalo Web</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
