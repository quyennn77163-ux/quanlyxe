import React from 'react';
import { VehicleMaintenanceForecast } from '../utils/maintenanceForecast';
import { formatDateVi } from '../utils/exportExcel';
import { getLocalDateString } from '../utils/date';
import { Printer, X, Wrench, ShieldAlert, CheckCircle2, Truck, Calendar, DollarSign } from 'lucide-react';

interface Props {
  forecast: VehicleMaintenanceForecast | null;
  onClose: () => void;
  onApproveAndRecord?: (forecast: VehicleMaintenanceForecast) => void;
}

export default function MaintenanceProposalModal({
  forecast,
  onClose,
  onApproveAndRecord
}: Props) {
  if (!forecast) return null;

  const handlePrint = () => {
    window.print();
  };

  const v = forecast.vehicle;
  const pkg = forecast.targetPackage;
  const brand = forecast.brandStandard;
  const todayStr = getLocalDateString();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in overflow-y-auto print:bg-white print:p-0">
      <div 
        className="w-full max-w-3xl bg-white dark:bg-slate-800 print:bg-white text-slate-900 dark:text-slate-100 print:text-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 print:border-0 print:shadow-none overflow-hidden flex flex-col my-auto"
        onClick={e => e.stopPropagation()}
      >
        {/* Top Action Bar (hidden when printing) */}
        <div className="flex items-center justify-between px-6 py-4 bg-slate-800 dark:bg-slate-900 text-white print:hidden">
          <div className="flex items-center gap-2">
            <Wrench className="text-amber-400" size={20} />
            <h3 className="font-bold text-base">
              Phiếu Đề Xuất Bảo Trì Xe (Theo Định Mức Hãng)
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition-all shadow-xs cursor-pointer"
            >
              <Printer size={15} /> In Phiếu (A4)
            </button>
            {onApproveAndRecord && (
              <button
                onClick={() => {
                  onApproveAndRecord(forecast);
                  onClose();
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-all shadow-xs cursor-pointer"
              >
                <CheckCircle2 size={15} /> Đưa Xe Vào Gara
              </button>
            )}
            <button 
              onClick={onClose} 
              className="p-1.5 text-slate-300 hover:text-white rounded-lg transition-colors ml-2 cursor-pointer"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Printable Ticket Area */}
        <div className="p-8 space-y-6 text-slate-800 dark:text-slate-100 print:text-slate-900 print:p-6 bg-white dark:bg-slate-800 print:bg-white text-xs">
          {/* Header of the Official Document */}
          <div className="flex justify-between items-start border-b-2 border-slate-900 dark:border-slate-600 print:border-slate-900 pb-4">
            <div>
              <div className="font-black text-sm uppercase tracking-wider text-slate-900 dark:text-white print:text-slate-900">
                CÔNG TY TNHH VẬN TẢI & PHÂN PHỐI HÀNG HÓA
              </div>
              <div className="text-[11px] text-slate-600 dark:text-slate-300 print:text-slate-600 font-medium mt-0.5">
                Bộ Phận: Phòng Quản Lý & Điều Hành Đội Xe Vận Tải
              </div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400 print:text-slate-500 mt-0.5">
                Kho bãi: KCN Sóng Thần 1 - Dĩ An - Bình Dương
              </div>
            </div>

            <div className="text-right">
              <div className="font-bold text-xs text-slate-700 dark:text-slate-200 print:text-slate-700">
                Mẫu số: 04/BT-KT-2026
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 print:text-slate-500 mt-0.5">
                Ngày lập: <b>{formatDateVi(todayStr)}</b>
              </div>
              <div className="text-[10px] text-slate-400 print:text-slate-500 tabular-nums">
                Mã phiếu: BT-{v.plate.replace(/[^a-zA-Z0-9]/g, '')}-{Date.now().toString().slice(-5)}
              </div>
            </div>
          </div>

          {/* Title */}
          <div className="text-center space-y-1">
            <h2 className="text-xl font-black uppercase tracking-tight text-slate-900 dark:text-white print:text-slate-900">
              PHIẾU ĐỀ XUẤT BẢO TRÌ PHƯƠNG TIỆN ĐỊNH KỲ
            </h2>
            <p className="text-xs italic text-slate-600 dark:text-slate-400 print:text-slate-600">
              (Căn cứ tổng số KM chạy tích lũy & Tiêu chuẩn kỹ thuật khuyến nghị của hãng {brand.brandName})
            </p>
          </div>

          {/* Vehicle & Operational Info Table */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3 bg-slate-50 dark:bg-slate-900/60 print:bg-slate-50 rounded-xl border border-slate-200 dark:border-slate-700 print:border-slate-200 tabular-nums">
            <div>
              <div className="text-slate-500 dark:text-slate-400 print:text-slate-500 text-[10px] font-semibold uppercase">Biển số phương tiện</div>
              <div className="text-sm font-black text-slate-900 dark:text-white print:text-slate-900">{v.plate}</div>
            </div>
            <div>
              <div className="text-slate-500 dark:text-slate-400 print:text-slate-500 text-[10px] font-semibold uppercase">Tài xế phụ trách</div>
              <div className="text-sm font-bold text-slate-900 dark:text-white print:text-slate-900">{v.driverName || 'Chưa gán'}</div>
            </div>
            <div>
              <div className="text-slate-500 dark:text-slate-400 print:text-slate-500 text-[10px] font-semibold uppercase">Hãng xe & Model</div>
              <div className="text-xs font-bold text-slate-900 dark:text-slate-100 print:text-slate-900">{v.model || brand.brandName} ({v.tonnageTon} Tấn)</div>
            </div>
            <div>
              <div className="text-slate-500 dark:text-slate-400 print:text-slate-500 text-[10px] font-semibold uppercase">Tiêu chuẩn hãng</div>
              <div className="text-[11px] font-semibold text-blue-700 dark:text-blue-400 print:text-blue-700">{brand.brandName} Care</div>
            </div>

            <div>
              <div className="text-slate-500 dark:text-slate-400 print:text-slate-500 text-[10px] font-semibold uppercase">Odometer gốc đã nhập</div>
              <div className="text-xs font-bold font-mono">{(v.initialOdometerKm || 0).toLocaleString()} km</div>
            </div>
            <div>
              <div className="text-slate-500 dark:text-slate-400 print:text-slate-500 text-[10px] font-semibold uppercase">KM chuyến phát sinh</div>
              <div className="text-xs font-bold font-mono text-blue-600 dark:text-blue-400 print:text-blue-600">+{forecast.totalTripsKm.toLocaleString()} km</div>
            </div>
            <div>
              <div className="text-slate-500 dark:text-slate-400 print:text-slate-500 text-[10px] font-semibold uppercase">Odometer tích lũy hiện tại</div>
              <div className="text-sm font-black font-mono text-slate-900 dark:text-white print:text-slate-900">{forecast.currentOdometerKm.toLocaleString()} km</div>
            </div>
            <div>
              <div className="text-slate-500 dark:text-slate-400 print:text-slate-500 text-[10px] font-semibold uppercase">Hạn đăng kiểm (xét xe)</div>
              <div className="text-xs font-bold text-rose-700 dark:text-rose-400 print:text-rose-700">{v.registrationExpiryDate ? formatDateVi(v.registrationExpiryDate) : 'Chưa nhập'}</div>
            </div>
          </div>

          {/* Forecast Milestone Box */}
          <div className="p-4 rounded-xl border-2 border-dashed border-amber-300 dark:border-amber-700 print:border-amber-300 bg-amber-50/60 dark:bg-amber-950/30 print:bg-amber-50 space-y-2 tabular-nums">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="font-extrabold text-sm text-slate-900 dark:text-amber-100 print:text-slate-900 flex items-center gap-1.5">
                <ShieldAlert className="text-amber-600 dark:text-amber-400 print:text-amber-600" size={17} />
                MỐC BẢO DƯỠNG TIẾP THEO: {forecast.nextMilestoneKm.toLocaleString()} KM
              </span>
              <span className={`px-2.5 py-1 rounded-full text-xs font-black uppercase ${
                forecast.urgency === 'overdue' 
                  ? 'bg-rose-100 dark:bg-rose-950 print:bg-rose-100 text-rose-800 dark:text-rose-300 print:text-rose-800 border border-rose-300 dark:border-rose-700' 
                  : (forecast.urgency === 'critical' ? 'bg-orange-100 dark:bg-orange-950 print:bg-orange-100 text-orange-800 dark:text-orange-300 print:text-orange-800 border border-orange-300 dark:border-orange-700' : 'bg-amber-100 dark:bg-amber-950 print:bg-amber-100 text-amber-800 dark:text-amber-300 print:text-amber-800 border border-amber-300 dark:border-amber-700')
              }`}>
                {forecast.urgency === 'overdue' ? 'Đã quá hạn' : (forecast.urgency === 'critical' ? 'Cận hạn khẩn cấp' : 'Sắp đến hạn')}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
              <div>
                <span className="text-slate-600 dark:text-slate-300 print:text-slate-600">Tình trạng KM: </span>
                <b className={forecast.remainingKm <= 0 ? 'text-rose-600 dark:text-rose-400 print:text-rose-600 font-black' : 'text-slate-900 dark:text-white print:text-slate-900'}>
                  {forecast.remainingKm <= 0 ? `Vượt quá ${Math.abs(forecast.remainingKm).toLocaleString()} km` : `Còn lại ${forecast.remainingKm.toLocaleString()} km`}
                </b>
              </div>
              <div>
                <span className="text-slate-600 dark:text-slate-300 print:text-slate-600">Thời gian dự kiến: </span>
                <b className="text-slate-900 dark:text-white print:text-slate-900">
                  {forecast.forecastDays <= 0 ? 'Cần làm ngay lập tức' : `Sau khoảng ${forecast.forecastDays} ngày`}
                </b>
              </div>
              <div>
                <span className="text-slate-600 dark:text-slate-300 print:text-slate-600">Ngày dự báo: </span>
                <b className="text-blue-700 dark:text-blue-400 print:text-blue-700">{formatDateVi(forecast.forecastDateStr)}</b>
              </div>
            </div>

            <div className="text-[11px] text-slate-700 dark:text-slate-300 print:text-slate-700 pt-1 border-t border-amber-200 dark:border-amber-800/60 print:border-amber-200">
              <b>Gói bảo dưỡng áp dụng:</b> {pkg.levelName} — {pkg.description}
            </div>
          </div>

          {/* Parts & Services Checklist Table */}
          <div className="space-y-2">
            <div className="flex items-center justify-between font-bold text-xs text-slate-800 dark:text-slate-100 print:text-slate-800">
              <span className="uppercase tracking-wider">Danh Mục Phụ Tùng, Dầu Mỡ & Công Việc Đề Xuất Thực Hiện:</span>
              <span className="text-slate-500 dark:text-slate-400 print:text-slate-500 font-medium">Quy chuẩn kỹ thuật hãng</span>
            </div>

            <div className="border border-slate-200 dark:border-slate-700 print:border-slate-200 rounded-lg overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 dark:bg-slate-900 print:bg-slate-100 text-slate-700 dark:text-slate-300 print:text-slate-700 font-bold border-b border-slate-200 dark:border-slate-700 print:border-slate-200">
                  <tr>
                    <th className="py-2 px-3 w-8">STT</th>
                    <th className="py-2 px-3">Hạng mục công việc / Phụ tùng thay thế</th>
                    <th className="py-2 px-3 w-32">Thao tác</th>
                    <th className="py-2 px-3 w-36">Mã phụ tùng (Ref)</th>
                    <th className="py-2 px-3 text-right w-32">Dự toán (VNĐ)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700/70 print:divide-slate-100">
                  {pkg.items.map((item, idx) => (
                    <tr key={item.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-700/30">
                      <td className="py-2 px-3 text-slate-500 dark:text-slate-400 print:text-slate-500 text-center tabular-nums">{idx + 1}</td>
                      <td className="py-2 px-3 font-semibold text-slate-800 dark:text-slate-100 print:text-slate-800">{item.name}</td>
                      <td className="py-2 px-3 text-slate-600 dark:text-slate-300 print:text-slate-600">
                        {item.action === 'replace' ? 'Thay mới' : (item.action === 'lubricate' ? 'Tra mỡ/Bôi trơn' : (item.action === 'calibrate' ? 'Cân chỉnh' : 'Kiểm tra/Vệ sinh'))}
                      </td>
                      <td className="py-2 px-3 font-mono text-[11px] text-slate-500 dark:text-slate-400 print:text-slate-500">{item.partName || 'Chính hãng'}</td>
                      <td className="py-2 px-3 text-right font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 print:text-slate-900">
                        {item.estimatedCostVnd.toLocaleString()} đ
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-slate-50 dark:bg-slate-900/70 print:bg-slate-50 font-black text-slate-900 dark:text-white print:text-slate-900 text-xs border-t-2 border-slate-300 dark:border-slate-600 print:border-slate-300">
                    <td colSpan={4} className="py-2.5 px-3 text-right uppercase">
                      Tổng Chi Phí Bảo Dưỡng Dự Toán:
                    </td>
                    <td className="py-2.5 px-3 text-right text-sm text-primary-700 dark:text-primary-300 print:text-primary-700 font-black font-mono tabular-nums">
                      {pkg.totalEstimatedCostVnd.toLocaleString()} đ
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Technical Specs Notes */}
          <div className="p-3 bg-slate-50 dark:bg-slate-900/60 print:bg-slate-50 rounded-lg border border-slate-200 dark:border-slate-700 print:border-slate-200 text-[11px] text-slate-600 dark:text-slate-300 print:text-slate-600 space-y-1">
            <div><b>Lưu ý kỹ thuật hãng:</b> {pkg.technicianNotes}</div>
            <div><b>Chủng loại dầu nhớt khuyến nghị:</b> {brand.recommendedOilViscosity} | <b>Nước làm mát:</b> {brand.coolantType} | <b>Dầu cầu/số:</b> {brand.gearOilType}</div>
          </div>

          {/* Signature Blocks */}
          <div className="pt-6 grid grid-cols-4 gap-4 text-center text-xs">
            <div className="space-y-14">
              <div className="font-bold uppercase text-slate-800 dark:text-slate-200 print:text-slate-800">Tài Xế Phụ Trách</div>
              <div className="font-semibold text-slate-600 dark:text-slate-400 print:text-slate-600">{v.driverName || '..............................'}</div>
            </div>
            <div className="space-y-14">
              <div className="font-bold uppercase text-slate-800 dark:text-slate-200 print:text-slate-800">Kỹ Thuật Đội Xe</div>
              <div className="font-semibold text-slate-600 dark:text-slate-400 print:text-slate-600">..............................</div>
            </div>
            <div className="space-y-14">
              <div className="font-bold uppercase text-slate-800 dark:text-slate-200 print:text-slate-800">Kế Toán / Vật Tư</div>
              <div className="font-semibold text-slate-600 dark:text-slate-400 print:text-slate-600">..............................</div>
            </div>
            <div className="space-y-14">
              <div className="font-bold uppercase text-slate-800 dark:text-slate-200 print:text-slate-800">Giám Đốc Duyệt</div>
              <div className="font-semibold text-slate-600 dark:text-slate-400 print:text-slate-600">..............................</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
