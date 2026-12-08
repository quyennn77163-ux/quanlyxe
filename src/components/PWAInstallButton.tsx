import React, { useMemo, useState } from 'react';
import { Download, Smartphone, Monitor, Share, PlusSquare, X, CheckCircle2, ExternalLink } from 'lucide-react';
import toast from 'react-hot-toast';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const {
    isInstallable,
    isInstalled,
    isIOS,
    isInIframe,
    wantsAutoPrompt,
    install,
    dismissAutoPrompt,
  } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  const standaloneInstallUrl = useMemo(() => {
    if (typeof window === 'undefined') return '/';
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('pwa-install', '1');
      return url.toString();
    } catch {
      return '/?pwa-install=1';
    }
  }, []);

  if (isInstalled) {
    return null;
  }

  const handleDirectInstall = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) {
        dismissAutoPrompt();
        toast.success('Đã cài đặt ứng dụng Đội Xe thành công!', { icon: '📱', duration: 4000 });
      }
      return;
    }
    setShowGuideModal(true);
  };

  return (
    <>
      {isInstallable ? (
        <button
          type="button"
          onClick={handleDirectInstall}
          className={
            compact
              ? 'relative flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold shadow-2xs transition-colors cursor-pointer shrink-0'
              : 'relative flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-2xs transition-colors cursor-pointer shrink-0'
          }
          title="Bấm 1 chạm để cài đặt App lên PC hoặc điện thoại"
        >
          <span className="relative flex h-2 w-2 shrink-0">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-white" />
          </span>
          <Download size={compact ? 13 : 14} />
          <span>{compact ? 'Cài App' : 'Cài App 1 Chạm'}</span>
        </button>
      ) : isInIframe ? (
        <a
          href={standaloneInstallUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={
            compact
              ? 'flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold shadow-2xs transition-colors cursor-pointer shrink-0 no-underline'
              : 'flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-2xs transition-colors cursor-pointer shrink-0 no-underline'
          }
          title="Mở ra tab trình duyệt chính để cài đặt App chỉ với 1 chạm"
        >
          <ExternalLink size={compact ? 12 : 13} />
          <span>Cài App</span>
        </a>
      ) : (
        <button
          type="button"
          onClick={() => setShowGuideModal(true)}
          className={
            compact
              ? 'flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold shadow-2xs transition-colors cursor-pointer shrink-0'
              : 'flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-2xs transition-colors cursor-pointer shrink-0'
          }
          title="Hướng dẫn cài đặt ứng dụng lên PC & điện thoại"
        >
          <Download size={compact ? 13 : 14} />
          <span>Cài App</span>
        </button>
      )}

      {/* One-tap confirmation bar when opened directly from preview iframe with ?pwa-install=1 */}
      {!compact && wantsAutoPrompt && isInstallable && (
        <div className="fixed bottom-4 right-4 z-50 max-w-sm rounded-2xl bg-slate-900 text-white border border-emerald-500/40 shadow-2xl p-3.5 flex items-center gap-3">
          <img
            src="/pwa-192x192.png"
            alt="Đội Xe App"
            className="w-10 h-10 rounded-xl object-cover border border-white/15 shrink-0"
          />
          <div className="min-w-0 flex-1">
            <div className="text-xs font-black text-white truncate">Sẵn sàng cài App Đội Xe</div>
            <div className="text-[11px] text-slate-300 leading-tight">
              Bấm nút bên cạnh để cài ngay lên máy
            </div>
          </div>
          <button
            type="button"
            onClick={handleDirectInstall}
            className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black transition-colors cursor-pointer shrink-0"
          >
            Cài Ngay
          </button>
          <button
            type="button"
            onClick={dismissAutoPrompt}
            className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer shrink-0"
            aria-label="Đóng"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {showGuideModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
          onClick={() => setShowGuideModal(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden text-slate-800 dark:text-slate-100"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60">
              <div className="flex items-center gap-2.5">
                <img
                  src="/pwa-192x192.png"
                  alt="Đội Xe App"
                  className="w-9 h-9 rounded-xl border border-slate-200 dark:border-slate-700 object-cover"
                />
                <div>
                  <h3 className="text-sm font-black text-slate-900 dark:text-white">
                    Cài Đặt App Quản Lý Đội Xe
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Mở nhanh 1 chạm như phần mềm độc lập trên PC & điện thoại
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-700 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-5 space-y-3.5 text-xs">
              {isIOS ? (
                <div className="p-3.5 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800/60 space-y-2">
                  <div className="font-black text-sky-900 dark:text-sky-200 flex items-center gap-1.5">
                    <Smartphone size={15} className="text-sky-600" />
                    Cài trên iPhone / iPad (Safari):
                  </div>
                  <ol className="space-y-1.5 text-slate-700 dark:text-slate-300 list-decimal list-inside">
                    <li>
                      Mở trang bằng trình duyệt <b>Safari</b>.
                    </li>
                    <li className="flex items-center gap-1 flex-wrap">
                      <span>Bấm biểu tượng</span>
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-white dark:bg-slate-800 rounded border border-slate-300 dark:border-slate-700 font-bold">
                        <Share size={12} /> Chia sẻ (Share)
                      </span>
                      <span>ở thanh dưới cùng.</span>
                    </li>
                    <li className="flex items-center gap-1 flex-wrap">
                      <span>Cuộn xuống chọn</span>
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-white dark:bg-slate-800 rounded border border-slate-300 dark:border-slate-700 font-bold">
                        <PlusSquare size={12} /> Thêm vào MH chính
                      </span>
                      <span>rồi bấm <b>Thêm</b>.</span>
                    </li>
                  </ol>
                </div>
              ) : (
                <>
                  <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 space-y-1.5">
                    <div className="font-black text-emerald-900 dark:text-emerald-200 flex items-center gap-1.5">
                      <Monitor size={15} className="text-emerald-600" />
                      Trên Máy Tính (Chrome / Microsoft Edge):
                    </div>
                    <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                      Bấm vào biểu tượng <b>Cài đặt (màn hình có dấu mũi tên / dấu cộng)</b> ở góc phải thanh địa chỉ trình duyệt, hoặc vào Menu <b>(⋮ / ⋯) → Ứng dụng → Cài đặt trang web này dưới dạng ứng dụng</b>.
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800/60 space-y-1.5">
                    <div className="font-black text-sky-900 dark:text-sky-200 flex items-center gap-1.5">
                      <Smartphone size={15} className="text-sky-600" />
                      Trên Điện Thoại Android (Chrome / Edge):
                    </div>
                    <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                      Bấm nút <b>Menu (⋮)</b> góc trên bên phải → chọn <b>Cài đặt ứng dụng</b> hoặc <b>Thêm vào màn hình chính</b>.
                    </p>
                  </div>
                </>
              )}

              <div className="flex items-start gap-2 text-[11px] text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/50 p-2.5 rounded-lg border border-slate-200/70 dark:border-slate-700/60">
                <CheckCircle2 size={14} className="text-emerald-500 shrink-0 mt-0.5" />
                <span>
                  Nếu bạn đã từng bấm huỷ hộp thoại cài đặt trước đó, hãy dùng biểu tượng Cài đặt ngay trên thanh địa chỉ trình duyệt để mở lại ngay lập tức.
                </span>
              </div>
            </div>

            <div className="px-5 py-3 bg-slate-50 dark:bg-slate-800/60 border-t border-slate-200 dark:border-slate-800 flex justify-end">
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="px-4 py-1.5 rounded-lg bg-slate-800 dark:bg-slate-700 text-white text-xs font-bold hover:bg-slate-700 dark:hover:bg-slate-600 cursor-pointer"
              >
                Đã hiểu
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
