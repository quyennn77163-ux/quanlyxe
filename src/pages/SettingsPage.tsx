import React, { useState } from 'react';
import { Settings as SettingsType, Trip, Customer, Vehicle, MaintenanceRecord, Driver, Helper } from '../types';
import { 
  Settings, Save, AlertTriangle, Fuel, Wrench, ShieldCheck, Mail, Send, 
  Palette, Check, Sparkles, Moon, Sun, MessageSquare, Webhook, Globe, 
  KeyRound, CheckCircle2, RefreshCw, Radio, FileSpreadsheet, Printer, Download, Users, Truck, ArrowRight
} from 'lucide-react';
import toast from 'react-hot-toast';
import { sendEmailAlertNotification } from '../utils/emailAlertService';
import { testZaloWebhookConnection } from '../utils/zaloWebhookService';
import { THEME_SKINS, normalizeTheme } from '../utils/themeConfig';
import ExportReportModal from '../components/ExportReportModal';

interface Props {
  settings: SettingsType;
  setSettings: React.Dispatch<React.SetStateAction<SettingsType>>;
  currentTheme?: string;
  onSelectTheme?: (themeId: string) => void;
  isDarkMode?: boolean;
  onToggleDarkMode?: () => void;
  density?: 'compact' | 'standard';
  onToggleDensity?: () => void;
  trips?: Trip[];
  customers?: Customer[];
  vehicles?: Vehicle[];
  maintenanceRecords?: MaintenanceRecord[];
  drivers?: Driver[];
  helpers?: Helper[];
}

export default function SettingsPage({ 
  settings, 
  setSettings,
  currentTheme = 'flexport',
  onSelectTheme,
  isDarkMode = false,
  onToggleDarkMode,
  density = 'compact',
  onToggleDensity,
  trips = [],
  customers = [],
  vehicles = [],
  maintenanceRecords = [],
  drivers = [],
  helpers = []
}: Props) {
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [exportModalTab, setExportModalTab] = useState<'drivers' | 'trips' | 'maintenance'>('trips');
  const [kmWarningThreshold, setKmWarningThreshold] = useState(settings.kmWarningThreshold || 300);
  const [dieselPriceVnd, setDieselPriceVnd] = useState(settings.dieselPriceVnd || 21500);
  const [defaultFuelRateL100Km, setDefaultFuelRateL100Km] = useState(settings.defaultFuelRateL100Km || 14.5);
  const [oilChangeIntervalKm, setOilChangeIntervalKm] = useState(settings.oilChangeIntervalKm || 5000);
  const [registrationWarningDays, setRegistrationWarningDays] = useState(settings.registrationWarningDays || 30);
  const [managerEmail, setManagerEmail] = useState(settings.managerEmail || 'ginqiqi77163@gmail.com');
  const [alertOnUrgentMaintenance, setAlertOnUrgentMaintenance] = useState(settings.alertOnUrgentMaintenance ?? true);
  const [alertOnKmThreshold, setAlertOnKmThreshold] = useState(settings.alertOnKmThreshold ?? true);
  const [isTestingEmail, setIsTestingEmail] = useState(false);

  // Zalo Webhook Dispatch Integration State
  const [zaloWebhookUrl, setZaloWebhookUrl] = useState(settings.zaloWebhookUrl || '');
  const [zaloSecretToken, setZaloSecretToken] = useState(settings.zaloSecretToken || '');
  const [zaloChannelName, setZaloChannelName] = useState(settings.zaloChannelName || '');
  const [autoSendZaloOnDispatch, setAutoSendZaloOnDispatch] = useState(settings.autoSendZaloOnDispatch ?? false);
  const [zaloWebhookStatus, setZaloWebhookStatus] = useState<'connected' | 'untested' | 'error'>(settings.zaloWebhookStatus || 'untested');
  const [lastZaloWebhookSentAt, setLastZaloWebhookSentAt] = useState(settings.lastZaloWebhookSentAt || '');
  const [isTestingZalo, setIsTestingZalo] = useState(false);

  const handleTestSendEmail = async () => {
    if (!managerEmail || !managerEmail.includes('@')) {
      toast.error('Vui lòng nhập địa chỉ email quản lý hợp lệ!');
      return;
    }
    setIsTestingEmail(true);
    try {
      const res = await sendEmailAlertNotification({
        toEmail: managerEmail,
        urgentForecasts: [],
        kmExceededDrivers: [
          { driver: 'Thắng', km: 345, trips: 4, threshold: kmWarningThreshold, bags: 480 }
        ],
        customNote: 'Email kiểm tra kết nối dịch vụ thông báo Firebase Cloud Functions (Trigger Test).',
        triggeredBy: 'manual'
      });
      if (res.success) {
        toast.success(`Đã gửi email thử nghiệm thành công tới ${managerEmail}!`);
      } else {
        toast.error('Lỗi khi gửi email: ' + (res.error || ''));
      }
    } catch (err: any) {
      toast.error('Lỗi gửi email: ' + (err?.message || err));
    } finally {
      setIsTestingEmail(false);
    }
  };

  const handleTestZaloWebhook = async () => {
    if (!zaloWebhookUrl || !zaloWebhookUrl.trim().startsWith('http')) {
      toast.error('Vui lòng nhập Webhook URL hợp lệ (bắt đầu bằng http:// hoặc https://)!');
      return;
    }

    setIsTestingZalo(true);
    try {
      const res = await testZaloWebhookConnection({
        webhookUrl: zaloWebhookUrl,
        secretToken: zaloSecretToken,
        channelName: zaloChannelName
      });

      if (res.success) {
        const timeNow = new Date().toLocaleTimeString('vi-VN') + ' ' + new Date().toLocaleDateString('vi-VN');
        setZaloWebhookStatus('connected');
        setLastZaloWebhookSentAt(timeNow);
        toast.success('Kết nối Zalo Webhook thành công! Đã gửi tin nhắn kiểm tra.', { duration: 4000 });
      } else {
        setZaloWebhookStatus('error');
        toast.error('Lỗi kết nối Webhook: ' + (res.error || 'Máy chủ không phản hồi'));
      }
    } catch (err: any) {
      setZaloWebhookStatus('error');
      toast.error('Lỗi gửi Webhook: ' + (err?.message || err));
    } finally {
      setIsTestingZalo(false);
    }
  };

  const handleSave = () => {
    setSettings(prev => ({
      ...prev,
      kmWarningThreshold,
      dieselPriceVnd,
      defaultFuelRateL100Km,
      oilChangeIntervalKm,
      registrationWarningDays,
      managerEmail,
      alertOnUrgentMaintenance,
      alertOnKmThreshold,
      // Zalo Webhook configuration
      zaloWebhookUrl: zaloWebhookUrl.trim(),
      zaloSecretToken: zaloSecretToken.trim(),
      zaloChannelName: zaloChannelName.trim(),
      autoSendZaloOnDispatch,
      zaloWebhookStatus,
      lastZaloWebhookSentAt
    }));
    toast.success('Đã lưu cấu hình hệ thống & Zalo Webhook thành công!');
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex justify-between items-center bg-white dark:bg-slate-900 p-4 rounded-xl shadow-xs border border-slate-200 dark:border-slate-800">
        <div>
          <h2 className="text-xl font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-2">
            <Settings className="text-primary-600" /> Cài Đặt Hệ Thống & Quản Trị
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Tùy chỉnh định mức khoảng cách, chi phí nhiên liệu và chu kỳ bảo dưỡng đội xe
          </p>
        </div>
      </div>

      {/* 5 PROFESSIONAL THEME SKINS SECTION */}
      <div className="bg-white dark:bg-slate-900 rounded-xl shadow-xs border border-slate-200 dark:border-slate-800 p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div>
            <h3 className="font-extrabold text-slate-800 dark:text-slate-100 text-lg flex items-center gap-2">
              <Palette className="text-primary-600" size={22} />
              Bộ Giao Diện & Skin Điều Vận (5 Skins Chuyên Nghiệp)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Chọn phong cách hiển thị phù hợp với điều kiện làm việc của kho bãi và sở thích cá nhân
            </p>
          </div>
          {onToggleDarkMode && (
            <button
              type="button"
              onClick={onToggleDarkMode}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer self-start sm:self-auto"
            >
              {isDarkMode ? <Sun size={15} className="text-amber-400" /> : <Moon size={15} className="text-blue-500" />}
              <span>Chế độ {isDarkMode ? 'Nền Tối (Dark)' : 'Nền Sáng (Light)'}</span>
            </button>
          )}
        </div>

        {/* Mật Độ Dữ Liệu & Độ Phủ Thông Tin */}
        <div className="bg-slate-50 dark:bg-slate-800/60 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <div className="font-extrabold text-xs text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
              <span>Mật Độ Hiển Thị & Độ Phủ Thông Tin (Display Density)</span>
              <span className="px-1.5 py-0.2 rounded text-[10px] bg-primary-100 dark:bg-primary-950 text-primary-700 dark:text-primary-300 font-bold">Khuyên dùng</span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Chế độ <b>Siêu Gọn (Compact)</b> thu nhỏ kích thước card, chiều cao dòng bảng và font chữ giúp theo dõi trọn vẹn 25-30 chuyến và tất cả xe mà không bị thiếu thông tin.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleDensity}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border cursor-pointer ${
                density === 'compact'
                  ? 'bg-primary-600 text-white border-primary-600 shadow-xs ring-2 ring-primary-500/20'
                  : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-600 hover:bg-slate-50'
              }`}
            >
              <span>⚡ Siêu Gọn (Độ Phủ Cao)</span>
            </button>
            <button
              type="button"
              onClick={onToggleDensity}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border cursor-pointer ${
                density === 'standard'
                  ? 'bg-primary-600 text-white border-primary-600 shadow-xs ring-2 ring-primary-500/20'
                  : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-600 hover:bg-slate-50'
              }`}
            >
              <span>Tiêu Chuẩn (Rộng Rãi)</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {THEME_SKINS.map((skin) => {
            const activeId = normalizeTheme(currentTheme);
            const isSelected = activeId === skin.id;

            return (
              <div
                key={skin.id}
                onClick={() => {
                  if (onSelectTheme) {
                    onSelectTheme(skin.id);
                    toast.success(`Đã áp dụng giao diện: ${skin.name}`);
                  }
                }}
                className={`p-4 rounded-xl border-2 transition-all cursor-pointer relative flex flex-col justify-between gap-3 group ${
                  isSelected
                    ? 'border-primary-500 bg-primary-50/20 dark:bg-primary-950/20 shadow-md ring-2 ring-primary-500/20'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-xs'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                      {skin.badge}
                    </span>
                    {isSelected && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-primary-600 dark:text-primary-400 bg-primary-50 dark:bg-primary-950/80 px-2 py-0.5 rounded-full border border-primary-200 dark:border-primary-800">
                        <Check size={12} className="stroke-[3]" /> Đang chọn
                      </span>
                    )}
                  </div>

                  <h4 className="font-extrabold text-sm text-slate-900 dark:text-white group-hover:text-primary-600 transition-colors">
                    {skin.name}
                  </h4>
                  <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-2">
                    {skin.tagline}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                    {skin.description}
                  </p>
                </div>

                {/* Color preview swatches */}
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span 
                      className="w-5 h-5 rounded-full shadow-2xs border border-white/50" 
                      style={{ backgroundColor: skin.primaryColor }}
                      title="Màu chủ đạo"
                    />
                    <span 
                      className="w-5 h-5 rounded-full shadow-2xs border border-white/50" 
                      style={{ backgroundColor: skin.accentColor }}
                      title="Màu nhấn phụ"
                    />
                    <span 
                      className="w-5 h-5 rounded-full shadow-2xs border border-white/50" 
                      style={{ backgroundColor: skin.surfaceColor }}
                      title="Màu nền bề mặt"
                    />
                  </div>
                  <button
                    type="button"
                    className={`text-[11px] font-bold px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-primary-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 group-hover:bg-primary-500 group-hover:text-white'
                    }`}
                  >
                    {isSelected ? 'Đang dùng' : 'Áp dụng'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-xl shadow-xs border border-slate-200 dark:border-slate-800 p-6 space-y-6">
        {/* Section 1: Distance & Driving Thresholds */}
        <h3 className="font-bold text-slate-800 dark:text-slate-100 text-base border-b border-slate-100 dark:border-slate-800 pb-2 flex items-center gap-2">
          <AlertTriangle className="text-amber-500" size={18} />
          Định Mức Lộ Trình & Đối Soát
        </h3>
        
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800">
            <div className="flex items-start gap-3">
              <div className="bg-orange-100 dark:bg-orange-950/60 text-orange-600 dark:text-orange-400 p-2 rounded-lg">
                <AlertTriangle size={20} />
              </div>
              <div>
                <h4 className="font-bold text-slate-800 dark:text-slate-100 text-sm">Định mức KM cảnh báo hàng ngày</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Tài xế sẽ bị đánh dấu đỏ cảnh báo nếu vượt qua số KM này trong bảng thống kê hàng ngày.</p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <input 
                type="number" 
                value={kmWarningThreshold}
                onChange={e => setKmWarningThreshold(Number(e.target.value))}
                className="w-28 px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-lg outline-none focus:border-primary-500 text-right font-bold text-sm"
              />
              <span className="text-slate-500 font-semibold text-xs">km / ngày</span>
            </div>
          </div>
        </div>

        {/* Section 2: Fuel & Diesel Cost Configuration */}
        <h3 className="font-bold text-slate-800 dark:text-slate-100 text-base border-b border-slate-100 dark:border-slate-800 pb-2 pt-2 flex items-center gap-2">
          <Fuel className="text-blue-500" size={18} />
          Định Mức Nhiên Liệu & Giá Dầu Diesel
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
            <div>
              <h4 className="font-bold text-slate-800 dark:text-slate-100 text-sm">Giá dầu Diesel hiện hành</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Dùng để tính tổng chi phí nhiên liệu theo chuyến và theo ngày.</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <input 
                type="number"
                step="100"
                value={dieselPriceVnd}
                onChange={e => setDieselPriceVnd(Number(e.target.value))}
                className="w-28 px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-lg outline-none focus:border-primary-500 text-right font-bold text-sm"
              />
              <span className="text-slate-500 font-semibold text-xs">đ / lít</span>
            </div>
          </div>

          <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
            <div>
              <h4 className="font-bold text-slate-800 dark:text-slate-100 text-sm">Định mức tiêu hao bình quân</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Số lít dầu tiêu thụ trên mỗi 100 km đường chạy tải.</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <input 
                type="number"
                step="0.5"
                value={defaultFuelRateL100Km}
                onChange={e => setDefaultFuelRateL100Km(Number(e.target.value))}
                className="w-24 px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-lg outline-none focus:border-primary-500 text-right font-bold text-sm"
              />
              <span className="text-slate-500 font-semibold text-xs">L / 100km</span>
            </div>
          </div>
        </div>

        {/* Section 3: Fleet Maintenance Configuration */}
        <h3 className="font-bold text-slate-800 dark:text-slate-100 text-base border-b border-slate-100 dark:border-slate-800 pb-2 pt-2 flex items-center gap-2">
          <Wrench className="text-emerald-500" size={18} />
          Bảo Dưỡng Phương Tiện & Đăng Kiểm
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
            <div>
              <h4 className="font-bold text-slate-800 dark:text-slate-100 text-sm">Chu kỳ thay nhớt & lọc nhớt</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Tiêu chuẩn: Cứ mỗi 7.000 km thay nhớt sẽ kèm 1 lần thay lọc nhớt chính hãng.</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <input 
                type="number"
                step="500"
                value={oilChangeIntervalKm}
                onChange={e => setOilChangeIntervalKm(Number(e.target.value))}
                className="w-28 px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-lg outline-none focus:border-primary-500 text-right font-bold text-sm"
              />
              <span className="text-slate-500 font-semibold text-xs">km</span>
            </div>
          </div>

          <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
            <div>
              <h4 className="font-bold text-slate-800 dark:text-slate-100 text-sm">Cảnh báo hạn đăng kiểm</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Báo động sớm trước bao nhiêu ngày khi giấy chứng nhận đăng kiểm sắp hết hạn.</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <input 
                type="number" 
                value={registrationWarningDays}
                onChange={e => setRegistrationWarningDays(Number(e.target.value))}
                className="w-24 px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-lg outline-none focus:border-primary-500 text-right font-bold text-sm"
              />
              <span className="text-slate-500 font-semibold text-xs">ngày</span>
            </div>
          </div>
        </div>

        {/* Section 4: Firebase Cloud Functions Email Alerts */}
        <h3 className="font-bold text-slate-800 dark:text-slate-100 text-base border-b border-slate-100 dark:border-slate-800 pb-2 pt-2 flex items-center gap-2">
          <Mail className="text-indigo-600" size={18} />
          Thông Báo Email Quản Lý (Firebase Cloud Functions)
        </h3>

        <div className="space-y-4">
          <div className="p-4 bg-indigo-50/50 dark:bg-indigo-950/20 rounded-xl border border-indigo-100 dark:border-indigo-900/50 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h4 className="font-bold text-slate-800 dark:text-slate-100 text-sm">
                  Email quản lý nhận thông báo tự động
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Nhận email cảnh báo khẩn cấp khi xe quá hạn/cận hạn bảo trì hoặc tài xế chạy vượt định mức KM.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <input 
                  type="email"
                  value={managerEmail}
                  onChange={e => setManagerEmail(e.target.value)}
                  placeholder="ginqiqi77163@gmail.com"
                  className="w-64 px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-lg outline-none focus:border-indigo-500 font-semibold text-xs text-slate-800 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-indigo-100 dark:border-indigo-900/40 text-xs">
              <label className="flex items-center gap-2.5 cursor-pointer text-slate-700 dark:text-slate-300">
                <input 
                  type="checkbox"
                  checked={alertOnUrgentMaintenance}
                  onChange={e => setAlertOnUrgentMaintenance(e.target.checked)}
                  className="w-4 h-4 rounded text-indigo-600 border-slate-300 focus:ring-indigo-500 cursor-pointer"
                />
                <span className="font-medium">Tự động gửi khi có xe quá hạn hoặc cận hạn bảo trì (≤5 ngày)</span>
              </label>

              <label className="flex items-center gap-2.5 cursor-pointer text-slate-700 dark:text-slate-300">
                <input 
                  type="checkbox"
                  checked={alertOnKmThreshold}
                  onChange={e => setAlertOnKmThreshold(e.target.checked)}
                  className="w-4 h-4 rounded text-indigo-600 border-slate-300 focus:ring-indigo-500 cursor-pointer"
                />
                <span className="font-medium">Tự động gửi khi có tài xế chạy vượt định mức KM ({kmWarningThreshold}km)</span>
              </label>
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-500 dark:text-slate-400">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                <span>Firebase Trigger: <code className="font-mono bg-indigo-100 dark:bg-indigo-900/60 px-1 py-0.5 rounded text-indigo-700 dark:text-indigo-300">onMaintenanceForecastThresholdExceeded</code></span>
              </div>
              <button
                type="button"
                onClick={handleTestSendEmail}
                disabled={isTestingEmail}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold transition-colors disabled:opacity-50"
              >
                <Send size={12} />
                <span>{isTestingEmail ? 'Đang gửi qua Cloud Functions...' : 'Gửi Thử Nghiệm Ngay'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* ZALO WEBHOOK INTEGRATION CARD */}
        <div className="bg-white dark:bg-slate-900 rounded-xl shadow-xs border border-slate-200 dark:border-slate-800 p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
            <div>
              <h3 className="font-extrabold text-slate-800 dark:text-slate-100 text-lg flex items-center gap-2">
                <span className="p-1.5 bg-blue-100 dark:bg-blue-950/80 text-blue-600 dark:text-blue-400 rounded-lg">
                  <Webhook size={20} />
                </span>
                <span>Tích Hợp Zalo Webhook & Tự Động Điều Vận</span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Tự động gửi thông báo lệnh điều xe, danh sách khách hàng và link Google Maps trực tiếp qua API Zalo thay vì thao tác mở popup thủ công
              </p>
            </div>

            {/* Connection Status Indicator */}
            <div className="flex items-center gap-2 text-xs font-semibold px-3 py-1.5 rounded-lg border bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700">
              <span className={`w-2.5 h-2.5 rounded-full ${
                zaloWebhookStatus === 'connected' ? 'bg-emerald-500 animate-pulse' :
                zaloWebhookStatus === 'error' ? 'bg-rose-500' : 'bg-slate-400'
              }`}></span>
              <span className="text-slate-700 dark:text-slate-200">
                {zaloWebhookStatus === 'connected' ? 'Đã kích hoạt' :
                 zaloWebhookStatus === 'error' ? 'Lỗi kết nối' : 'Chưa kết nối'}
              </span>
            </div>
          </div>

          <div className="space-y-4">
            {/* Webhook URL Input */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Globe size={14} className="text-blue-500" /> Webhook URL (Bắt buộc)
                </span>
                <span className="text-[11px] font-normal text-slate-400">Hỗ trợ Zalo Bot, n8n, Zapier, Webhook Relay</span>
              </label>
              <div className="relative">
                <input 
                  type="url"
                  value={zaloWebhookUrl}
                  onChange={e => {
                    setZaloWebhookUrl(e.target.value);
                    if (zaloWebhookStatus !== 'untested') setZaloWebhookStatus('untested');
                  }}
                  placeholder="https://hook.your-service.com/webhook/zalo-dispatch hoặc endpoint Zalo Bot..."
                  className="w-full px-3.5 py-2.5 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 text-xs font-mono text-slate-800 dark:text-slate-100 transition-all"
                />
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                Hệ thống sẽ gửi yêu cầu <code className="px-1 py-0.5 bg-slate-100 dark:bg-slate-800 rounded font-mono text-slate-700 dark:text-slate-300">POST</code> chứa văn bản lệnh điều xe, tài xế, lơ xe và toàn bộ metadata chuyến xe tới địa chỉ này.
              </p>
            </div>

            {/* Secret Token & Channel Name Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                  <KeyRound size={14} className="text-amber-500" /> Mã Token / Secret Key (Tùy chọn)
                </label>
                <input 
                  type="password"
                  value={zaloSecretToken}
                  onChange={e => setZaloSecretToken(e.target.value)}
                  placeholder="Bearer token hoặc mã bảo mật Webhook (nếu có)..."
                  className="w-full px-3.5 py-2.5 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl outline-none focus:border-blue-500 text-xs font-mono text-slate-800 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                  <MessageSquare size={14} className="text-emerald-500" /> Tên Nhóm / Mã Kênh Zalo (Tùy chọn)
                </label>
                <input 
                  type="text"
                  value={zaloChannelName}
                  onChange={e => setZaloChannelName(e.target.value)}
                  placeholder="VD: Nhóm Điều Vận Kho 1 - Zalo ID..."
                  className="w-full px-3.5 py-2.5 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl outline-none focus:border-blue-500 text-xs text-slate-800 dark:text-slate-100"
                />
              </div>
            </div>

            {/* Auto Dispatch Toggle */}
            <div className="p-3.5 bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/60 rounded-xl space-y-2">
              <label className="flex items-start sm:items-center gap-3 cursor-pointer">
                <input 
                  type="checkbox"
                  checked={autoSendZaloOnDispatch}
                  onChange={e => setAutoSendZaloOnDispatch(e.target.checked)}
                  className="w-4 h-4 mt-0.5 sm:mt-0 rounded text-blue-600 border-slate-300 focus:ring-blue-500 cursor-pointer shrink-0"
                />
                <div>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    Tự động gửi thông báo điều vận qua Zalo Webhook khi phân tài xế hoặc tạo chuyến mới
                  </span>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                    Hệ thống sẽ tự động gọi API Webhook ngay khi chuyến xe được xếp tài xế thành công mà không yêu cầu thêm thao tác tay.
                  </p>
                </div>
              </label>
            </div>

            {/* Test Ping Action & Sent Timestamp */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-2">
                {lastZaloWebhookSentAt ? (
                  <>
                    <CheckCircle2 size={13} className="text-emerald-500" />
                    <span>Lần gửi thành công gần nhất: <strong className="text-slate-700 dark:text-slate-200 font-mono">{lastZaloWebhookSentAt}</strong></span>
                  </>
                ) : (
                  <span>Chưa gửi tin nhắn kiểm tra nào qua Webhook.</span>
                )}
              </div>

              <button
                type="button"
                onClick={handleTestZaloWebhook}
                disabled={isTestingZalo || !zaloWebhookUrl}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white rounded-xl font-bold text-xs transition-all shadow-xs disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {isTestingZalo ? (
                  <>
                    <RefreshCw size={13} className="animate-spin" />
                    <span>Đang kiểm tra kết nối...</span>
                  </>
                ) : (
                  <>
                    <Send size={13} />
                    <span>Gửi Tin Thử Nghiệm Zalo (Test Ping)</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* ENTERPRISE REPORT EXPORT CENTER */}
        <div className="bg-gradient-to-br from-emerald-50/50 to-white dark:from-emerald-950/20 dark:to-slate-900 rounded-xl shadow-xs border border-emerald-200 dark:border-emerald-800/50 p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-emerald-100 dark:border-emerald-900/40 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="p-2 rounded-xl bg-emerald-600 text-white shadow-xs">
                  <FileSpreadsheet size={20} />
                </span>
                <div>
                  <h3 className="font-extrabold text-slate-800 dark:text-slate-100 text-lg flex items-center gap-2">
                    Trung Tâm Báo Cáo Doanh Nghiệp (Excel & In PDF Chuẩn A4)
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300">
                      Mới
                    </span>
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Xuất file bảng tính Excel (.xlsx) chuẩn dữ liệu hoặc in trực tiếp biểu mẫu PDF khổ A4 ngang có tiêu đề và chữ ký
                  </p>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setExportModalTab('trips');
                setIsExportModalOpen(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-extrabold text-xs shadow-xs transition-all cursor-pointer self-start sm:self-auto"
            >
              <Download size={14} />
              <span>Mở Trung Tâm Xuất Báo Cáo</span>
            </button>
          </div>

          {/* Quick Category Export Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Card 1: Drivers Report */}
            <div className="bg-white dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700 p-4 hover:border-emerald-400 dark:hover:border-emerald-600 transition-all shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="p-2 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
                    <Users size={18} />
                  </span>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300">
                    {drivers.length} tài xế
                  </span>
                </div>
                <h4 className="font-extrabold text-sm text-slate-800 dark:text-slate-100 mb-1">
                  Báo Cáo Tài Xế & Doanh Thu
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed mb-3">
                  Danh sách tài xế, tình trạng hợp tác, số chuyến đã chạy, tổng KM lăn bánh và tổng doanh thu vận chuyển tích lũy.
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-700/60 flex items-center justify-between">
                <span className="text-[10px] text-slate-400 font-medium">Hỗ trợ Excel & In A4</span>
                <button
                  type="button"
                  onClick={() => {
                    setExportModalTab('drivers');
                    setIsExportModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:text-blue-700 dark:text-blue-400 cursor-pointer"
                >
                  <span>Xuất báo cáo</span>
                  <ArrowRight size={13} />
                </button>
              </div>
            </div>

            {/* Card 2: Trips Report */}
            <div className="bg-white dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700 p-4 hover:border-emerald-400 dark:hover:border-emerald-600 transition-all shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
                    <Truck size={18} />
                  </span>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300">
                    {trips.length} chuyến
                  </span>
                </div>
                <h4 className="font-extrabold text-sm text-slate-800 dark:text-slate-100 mb-1">
                  Nhật Ký & Lịch Sử Chuyến Đi
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed mb-3">
                  Toàn bộ bảng kê chi tiết từng chuyến xe, tài xế, phụ xe, khách hàng, lộ trình, loại bao bì, cước phí và doanh thu.
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-700/60 flex items-center justify-between">
                <span className="text-[10px] text-slate-400 font-medium">Lọc theo ngày/tháng/tài xế</span>
                <button
                  type="button"
                  onClick={() => {
                    setExportModalTab('trips');
                    setIsExportModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 cursor-pointer"
                >
                  <span>Xuất báo cáo</span>
                  <ArrowRight size={13} />
                </button>
              </div>
            </div>

            {/* Card 3: Maintenance Report */}
            <div className="bg-white dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700 p-4 hover:border-emerald-400 dark:hover:border-emerald-600 transition-all shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="p-2 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400">
                    <Wrench size={18} />
                  </span>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300">
                    {vehicles.length} xe • {maintenanceRecords.length} phiếu
                  </span>
                </div>
                <h4 className="font-extrabold text-sm text-slate-800 dark:text-slate-100 mb-1">
                  Lịch Trình & Sổ Bảo Trì Đội Xe
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed mb-3">
                  Sổ theo dõi bảo dưỡng kỹ thuật, mốc Odometer, hạn đăng kiểm, bảo hiểm, phí đường bộ, lốp xe, garage và chi phí.
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-700/60 flex items-center justify-between">
                <span className="text-[10px] text-slate-400 font-medium">Biểu mẫu chuẩn A4</span>
                <button
                  type="button"
                  onClick={() => {
                    setExportModalTab('maintenance');
                    setIsExportModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-600 hover:text-amber-700 dark:text-amber-400 cursor-pointer"
                >
                  <span>Xuất báo cáo</span>
                  <ArrowRight size={13} />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Action Button */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-end">
          <button 
            onClick={handleSave}
            className="flex items-center gap-2 px-6 py-2.5 bg-primary-600 text-white font-bold rounded-xl hover:bg-primary-700 transition-colors shadow-xs text-sm"
          >
            <Save size={18} /> Lưu Cài Đặt
          </button>
        </div>
      </div>

      {/* Universal Export Report Center Modal */}
      <ExportReportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        defaultTab={exportModalTab}
        drivers={drivers}
        trips={trips}
        customers={customers}
        vehicles={vehicles}
        maintenanceRecords={maintenanceRecords}
        helpers={helpers}
      />
    </div>
  );
}
