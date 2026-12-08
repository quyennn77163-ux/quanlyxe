import React, { useState } from 'react';
import { 
  Mail, Send, AlertTriangle, Wrench, CheckCircle2, 
  X, Eye, Clock, ShieldAlert, Sparkles, RefreshCw, FileText 
} from 'lucide-react';
import toast from 'react-hot-toast';
import { VehicleMaintenanceForecast } from '../utils/maintenanceForecast';
import { DriverKmWarning, buildMaintenanceAndKmEmailContent, sendEmailAlertNotification } from '../utils/emailAlertService';
import { Settings } from '../types';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  urgentForecasts: VehicleMaintenanceForecast[];
  kmExceededDrivers: DriverKmWarning[];
  settings: Settings;
  setSettings?: React.Dispatch<React.SetStateAction<Settings>>;
  onSuccessSent?: () => void;
}

export default function EmailAlertCenterModal({
  isOpen,
  onClose,
  urgentForecasts,
  kmExceededDrivers,
  settings,
  setSettings,
  onSuccessSent
}: Props) {
  const [recipientEmail, setRecipientEmail] = useState(settings.managerEmail || 'ginqiqi77163@gmail.com');
  const [customNote, setCustomNote] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [activeTab, setActiveTab] = useState<'preview' | 'diagnostics' | 'settings'>('preview');
  const [lastSentResult, setLastSentResult] = useState<{ messageId: string; timestamp: string } | null>(null);

  if (!isOpen) return null;

  const hasUrgentVehicles = urgentForecasts.length > 0;
  const hasKmExceeded = kmExceededDrivers.length > 0;
  const hasAnyAlert = hasUrgentVehicles || hasKmExceeded;

  // Build the email preview
  const emailData = buildMaintenanceAndKmEmailContent({
    managerEmail: recipientEmail,
    urgentForecasts,
    kmExceededDrivers,
    customNote: customNote.trim() || undefined
  });

  const handleSendEmail = async (isTest = false) => {
    if (!recipientEmail || !recipientEmail.includes('@')) {
      toast.error('Vui lòng nhập địa chỉ email hợp lệ!');
      return;
    }

    setIsSending(true);
    try {
      const result = await sendEmailAlertNotification({
        toEmail: recipientEmail,
        urgentForecasts,
        kmExceededDrivers,
        customNote: isTest ? `[EMAIL KIỂM TRA ĐƯỜNG TRUYỀN FIREBASE CLOUD FUNCTIONS] - ${customNote}` : customNote,
        triggeredBy: 'manual'
      });

      if (result.success) {
        setLastSentResult({
          messageId: result.messageId,
          timestamp: new Date().toLocaleTimeString('vi-VN')
        });

        // Update settings last sent at
        if (setSettings) {
          setSettings(prev => ({
            ...prev,
            lastEmailAlertSentAt: new Date().toISOString(),
            managerEmail: recipientEmail
          }));
        }

        toast.success(
          isTest 
            ? 'Đã gửi email thử nghiệm thành công qua Firebase Cloud Functions!' 
            : 'Đã gửi thông báo cảnh báo thành công tới quản lý!'
        );
        if (onSuccessSent) onSuccessSent();
      } else {
        toast.error('Không thể gửi thông báo: ' + (result.error || 'Lỗi không xác định'));
      }
    } catch (err: any) {
      toast.error('Lỗi khi gửi email: ' + (err?.message || err));
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-xs animate-fade-in overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden my-auto">
        {/* Modal Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white flex justify-between items-center shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-600/80 text-white rounded-xl shadow-xs ring-2 ring-blue-400/30">
              <Mail size={20} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-base sm:text-lg">
                  Thông Báo Email Quản Lý Qua Firebase Cloud Functions
                </h3>
                <span className="px-2 py-0.5 text-[10px] uppercase font-bold tracking-wider rounded-full bg-blue-500/30 text-blue-200 border border-blue-400/40">
                  Cloud Functions
                </span>
              </div>
              <p className="text-xs text-blue-200 mt-0.5">
                Tự động gửi cảnh báo khi xe quá hạn/cận hạn bảo trì hoặc tài xế vượt định mức KM
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Status banner */}
        <div className={`px-5 py-2.5 border-b text-xs flex flex-wrap items-center justify-between gap-2 shrink-0 ${
          hasAnyAlert 
            ? 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-200' 
            : 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-200'
        }`}>
          <div className="flex items-center gap-2 font-medium">
            {hasAnyAlert ? (
              <>
                <AlertTriangle size={15} className="text-rose-600 shrink-0" />
                <span>
                  Phát hiện: <b>{urgentForecasts.length} xe cần bảo trì gấp</b> & <b>{kmExceededDrivers.length} tài xế vượt KM</b>
                </span>
              </>
            ) : (
              <>
                <CheckCircle2 size={15} className="text-emerald-600 shrink-0" />
                <span>Tất cả phương tiện và tài xế hiện đang trong giới hạn định mức an toàn.</span>
              </>
            )}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-2">
            <span>Dự án: <code className="font-mono bg-slate-200 dark:bg-slate-800 px-1 rounded">applied-approach-4pnh2</code></span>
          </div>
        </div>

        {/* Tab Controls */}
        <div className="px-5 pt-3 border-b border-slate-200 dark:border-slate-800 flex gap-2 bg-slate-50/50 dark:bg-slate-900/50 shrink-0">
          <button
            onClick={() => setActiveTab('preview')}
            className={`px-3 py-2 text-xs font-bold rounded-t-lg transition-all border-b-2 flex items-center gap-1.5 ${
              activeTab === 'preview'
                ? 'border-blue-600 text-blue-600 dark:text-blue-400 bg-white dark:bg-slate-800'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            <Eye size={14} /> Xem Trước Nội Dung Email (Preview)
          </button>
          <button
            onClick={() => setActiveTab('diagnostics')}
            className={`px-3 py-2 text-xs font-bold rounded-t-lg transition-all border-b-2 flex items-center gap-1.5 ${
              activeTab === 'diagnostics'
                ? 'border-blue-600 text-blue-600 dark:text-blue-400 bg-white dark:bg-slate-800'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            <Wrench size={14} /> Danh Sách Cảnh Báo Chi Tiết ({urgentForecasts.length + kmExceededDrivers.length})
          </button>
        </div>

        {/* Tab Content Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {activeTab === 'preview' ? (
            <div className="space-y-4">
              {/* Recipient and note settings */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 dark:bg-slate-800/60 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Email Quản Lý Nhận Thông Báo:
                  </label>
                  <input
                    type="email"
                    value={recipientEmail}
                    onChange={e => setRecipientEmail(e.target.value)}
                    placeholder="nguoiquanly@example.com"
                    className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg outline-none focus:border-blue-500 font-medium"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">
                    Có thể nhập nhiều email cách nhau bởi dấu phẩy
                  </p>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Ghi Chú Đính Kèm (Tùy chọn):
                  </label>
                  <input
                    type="text"
                    value={customNote}
                    onChange={e => setCustomNote(e.target.value)}
                    placeholder="Ví dụ: Đã liên hệ xưởng bảo dưỡng lúc 8h sáng..."
                    className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Email subject preview */}
              <div className="p-3 bg-blue-50/60 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-900 rounded-xl text-xs flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <span className="text-slate-500 font-semibold">Tiêu đề email:</span>
                  <div className="font-bold text-slate-800 dark:text-slate-200 truncate mt-0.5">
                    {emailData.subject}
                  </div>
                </div>
                <span className="text-[10px] bg-blue-600 text-white font-bold px-2 py-0.5 rounded-md shrink-0">
                  HTML Template
                </span>
              </div>

              {/* Responsive rendered preview */}
              <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden shadow-2xs">
                <div className="bg-slate-100 dark:bg-slate-800 px-3 py-2 border-b border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-600 dark:text-slate-300 flex justify-between items-center">
                  <span>Xem trước bản hiển thị trong hộp thư Email</span>
                  <span className="text-[10px] text-slate-400">Firebase Cloud Functions (Trigger Email Format)</span>
                </div>
                <div 
                  className="p-4 bg-white text-slate-900 overflow-x-auto max-h-[420px] text-xs leading-relaxed"
                  dangerouslySetInnerHTML={{ __html: emailData.htmlContent }}
                />
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Urgent Vehicles Detailed list */}
              <div>
                <h4 className="font-bold text-sm text-slate-800 dark:text-slate-100 flex items-center gap-2 mb-2">
                  <Wrench className="text-rose-500" size={16} />
                  Phương Tiện Cần Bảo Trì Gấp ({urgentForecasts.length})
                </h4>
                {urgentForecasts.length === 0 ? (
                  <div className="p-4 text-center text-xs text-slate-500 bg-slate-50 dark:bg-slate-800 rounded-xl border border-dashed border-slate-300 dark:border-slate-700">
                    Không có phương tiện nào bị quá hạn hoặc cận hạn bảo trì.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {urgentForecasts.map(f => (
                      <div 
                        key={f.vehicle.id}
                        className="p-3.5 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/40 dark:bg-rose-950/20 text-xs space-y-1.5"
                      >
                        <div className="flex justify-between items-start">
                          <span className="font-black text-sm text-slate-800 dark:text-slate-100">
                            {f.vehicle.plate}
                          </span>
                          <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                            f.urgency === 'overdue' 
                              ? 'bg-rose-600 text-white' 
                              : 'bg-amber-600 text-white'
                          }`}>
                            {f.urgency === 'overdue' ? 'QUÁ HẠN' : 'CẬN HẠN'}
                          </span>
                        </div>
                        <div className="text-slate-600 dark:text-slate-300">
                          Tài xế: <b>{f.vehicle.driverName || 'Chưa gán'}</b> | Dòng xe: {f.vehicle.model || f.vehicle.brand}
                        </div>
                        <div className="grid grid-cols-2 gap-2 pt-1 font-mono text-[11px]">
                          <div>ODO: <b>{f.currentOdometerKm.toLocaleString()} km</b></div>
                          <div>Mốc tới: <b className="text-blue-600">{f.nextMilestoneKm.toLocaleString()} km</b></div>
                        </div>
                        <div className="text-[11px] text-slate-500 pt-1 border-t border-rose-100 dark:border-rose-900/40">
                          Gói: <b>{f.targetPackage.levelName}</b> (Dự toán: ~{f.targetPackage.totalEstimatedCostVnd.toLocaleString()} đ)
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Drivers exceeding KM list */}
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
                <h4 className="font-bold text-sm text-slate-800 dark:text-slate-100 flex items-center gap-2 mb-2">
                  <AlertTriangle className="text-amber-500" size={16} />
                  Tài Xế Vượt Định Mức KM ({kmExceededDrivers.length})
                </h4>
                {kmExceededDrivers.length === 0 ? (
                  <div className="p-4 text-center text-xs text-slate-500 bg-slate-50 dark:bg-slate-800 rounded-xl border border-dashed border-slate-300 dark:border-slate-700">
                    Không có tài xế nào vượt định mức KM trong kỳ đối soát này.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {kmExceededDrivers.map(d => (
                      <div 
                        key={d.driver}
                        className="p-3.5 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/40 dark:bg-amber-950/20 text-xs space-y-1"
                      >
                        <div className="flex justify-between items-start">
                          <span className="font-bold text-slate-800 dark:text-slate-100 text-sm">{d.driver}</span>
                          <span className="font-black text-rose-600 font-mono text-sm">{d.km} km</span>
                        </div>
                        <div className="text-slate-500 text-[11px]">
                          Định mức: {d.threshold} km | Vượt: <b className="text-rose-600">+{d.km - d.threshold} km</b>
                        </div>
                        <div className="text-slate-600 dark:text-slate-300 text-[11px] pt-1">
                          Hoàn thành: <b>{d.trips} chuyến</b> ({d.bags.toLocaleString()} bao)
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer Actions */}
        <div className="px-5 py-3.5 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2">
            {lastSentResult ? (
              <span className="text-emerald-600 font-semibold flex items-center gap-1">
                <CheckCircle2 size={14} /> Đã gửi lúc {lastSentResult.timestamp} (Mã: {lastSentResult.messageId.substring(0, 16)}...)
              </span>
            ) : (
              <span>Người nhận: <b>{recipientEmail}</b></span>
            )}
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <button
              onClick={() => handleSendEmail(true)}
              disabled={isSending}
              className="px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 hover:bg-slate-100 border border-slate-300 dark:border-slate-700 rounded-xl transition-colors disabled:opacity-50"
            >
              Gửi Thử Nghiệm
            </button>
            <button
              onClick={() => handleSendEmail(false)}
              disabled={isSending}
              className="flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-colors shadow-xs disabled:opacity-50"
            >
              {isSending ? (
                <>
                  <RefreshCw size={14} className="animate-spin" />
                  Đang phát lệnh Firebase Cloud Functions...
                </>
              ) : (
                <>
                  <Send size={14} />
                  Gửi Cảnh Báo Email Ngay
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
