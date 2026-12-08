import React, { useState } from 'react';
import { Vehicle } from '../types';
import { 
  ClipboardCheck, Printer, CheckCircle2, AlertTriangle, 
  X, Truck, ShieldCheck, User, Calendar, FileText, Check, ChevronDown
} from 'lucide-react';
import { formatDateVi } from '../utils/exportExcel';
import { getVehicleDisplayGroup } from '../utils/truckTonnageUtils';
import toast from 'react-hot-toast';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  vehicles: Vehicle[];
  initialSelectedPlate?: string;
}

interface InspectionItem {
  id: string;
  name: string;
  desc: string;
  passed: boolean;
  note: string;
}

const DEFAULT_ITEMS: InspectionItem[] = [
  {
    id: 'tires',
    name: '1. Vỏ Lốp & Áp Suất Lốp',
    desc: 'Độ mòn gai lốp an toàn, đủ số cân áp suất tiêu chuẩn, đã siết chặt tắc-kê bánh xe',
    passed: true,
    note: 'Áp suất đủ cân, tắc-kê đã siết lực'
  },
  {
    id: 'oil',
    name: '2. Dầu Nhớt Động Cơ & Lọc Nhớt',
    desc: 'Mức dầu nhớt nằm giữa vạch Min-Max trên que thăm dầu, không bị rò rỉ dưới gầm',
    passed: true,
    note: 'Mức nhớt chuẩn, máy êm'
  },
  {
    id: 'coolant_brakes',
    name: '3. Nước Làm Mát & Dầu Phanh',
    desc: 'Mực nước bình phụ két giải nhiệt đầy đủ, dầu phanh/ly hợp không bị hao hụt',
    passed: true,
    note: 'Két nước xanh đủ mức'
  },
  {
    id: 'lights_horn',
    name: '4. Đèn Tín Hiệu, Còi & Gạt Mưa',
    desc: 'Đèn pha/cos, đèn xi-nhan 4 góc, đèn thắng sau sáng rõ; còi xe kêu to; gạt mưa êm',
    passed: true,
    note: 'Hệ thống điện hoạt động tốt'
  },
  {
    id: 'cargo_tarpaulin',
    name: '5. Thùng Hàng, Khóa Cửa & Bạt Phủ',
    desc: 'Sàn thùng sạch sẽ, thành bửng chắc chắn, bạt che mưa kín nước, dây chằng tăng đơ đủ',
    passed: true,
    note: 'Thùng kín, bạt che phủ an toàn'
  },
  {
    id: 'fire_safety',
    name: '6. Bình Cứu Hỏa & Tam Giác Cảnh Báo',
    desc: 'Bình chữa cháy còn nguyên tem kiểm định, áp suất kim xanh, có tam giác phản quang',
    passed: true,
    note: 'Đủ 01 bình chữa cháy bột 4kg'
  },
  {
    id: 'legal_docs',
    name: '7. Giấy Tờ Lưu Hành Xe (Đăng Kiểm, Cà Vẹt)',
    desc: 'Tem đăng kiểm còn hạn lưu hành, bảo hiểm bắt buộc TNDS còn hạn, phù hiệu xe tải dán kính',
    passed: true,
    note: 'Giấy tờ đầy đủ hợp lệ'
  },
  {
    id: 'gps_camera',
    name: '8. Thiết Bị Giám Sát Hành Trình & Camera',
    desc: 'Đèn GPS báo tín hiệu xanh truyền dữ liệu về Cục Đường Bộ, camera cabin hoạt động',
    passed: true,
    note: 'Tín hiệu GPS truyền liên tục'
  }
];

export default function VehiclePreTripInspectionModal({
  isOpen,
  onClose,
  vehicles,
  initialSelectedPlate
}: Props) {
  const [selectedPlate, setSelectedPlate] = useState<string>(() => {
    if (initialSelectedPlate && vehicles.some(v => v.plate === initialSelectedPlate)) {
      return initialSelectedPlate;
    }
    return vehicles[0]?.plate || '';
  });

  const [inspectionDate, setInspectionDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [inspectorName, setInspectorName] = useState<string>('Thủ Kho / Kỹ Thuật Bãi');
  const [items, setItems] = useState<InspectionItem[]>(DEFAULT_ITEMS);
  const [generalNote, setGeneralNote] = useState<string>(
    'Phương tiện đủ điều kiện kỹ thuật an toàn xuất bến phục vụ vận chuyển.'
  );

  if (!isOpen) return null;

  const currentVehicle = vehicles.find(v => v.plate === selectedPlate) || vehicles[0];
  const group = currentVehicle ? getVehicleDisplayGroup(currentVehicle) : null;

  const handleToggleItem = (id: string) => {
    setItems(prev => prev.map(item => 
      item.id === id ? { ...item, passed: !item.passed } : item
    ));
  };

  const handleUpdateItemNote = (id: string, note: string) => {
    setItems(prev => prev.map(item => 
      item.id === id ? { ...item, note } : item
    ));
  };

  const handlePrint = () => {
    window.print();
  };

  const handleConfirmPass = () => {
    toast.success(`Đã xác nhận kiểm tra kỹ thuật xe ${selectedPlate}. Đủ tiêu chuẩn xuất bãi!`);
    onClose();
  };

  const allPassed = items.every(i => i.passed);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/70 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden">
        
        {/* Header - Hidden on Print */}
        <div className="px-5 py-3.5 bg-gradient-to-r from-slate-900 via-primary-900 to-slate-900 text-white flex items-center justify-between shrink-0 print:hidden">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary-500/20 rounded-xl text-primary-300">
              <ClipboardCheck size={22} />
            </div>
            <div>
              <h3 className="text-base font-black tracking-tight">
                Phiếu Bàn Giao & Kiểm Tra Kỹ Thuật Trước Khi Lăn Bánh
              </h3>
              <p className="text-xs text-slate-300">
                Tiêu chuẩn kiểm soát an toàn vận tải ISO / Logistics Dispatch Checklist
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <Printer size={14} />
              <span>In Phiếu A4</span>
            </button>
            <button 
              onClick={onClose}
              className="p-1.5 text-white/80 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Vehicle Selection & Top Controls - Hidden on Print */}
        <div className="px-5 py-3 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0 print:hidden text-xs">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-bold text-slate-700 dark:text-slate-300">Chọn xe kiểm tra:</span>
            <select
              value={selectedPlate}
              onChange={(e) => setSelectedPlate(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-black text-slate-900 dark:text-slate-100"
            >
              {vehicles.map(v => (
                <option key={v.id} value={v.plate}>
                  {v.plate} - {v.brand} {v.tonnageTon ? `(${v.tonnageTon}T)` : ''} - {v.driverName || 'Chưa gán'}
                </option>
              ))}
            </select>

            {group && (
              <span className={`text-[10px] px-2 py-0.5 rounded-md font-bold border ${group.badgeClass}`}>
                {group.badgeLabel}
              </span>
            )}
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <span className="text-slate-500 font-medium">Ngày lập:</span>
              <input 
                type="date"
                value={inspectionDate}
                onChange={(e) => setInspectionDate(e.target.value)}
                className="px-2 py-1 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold"
              />
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-slate-500 font-medium">Người lập:</span>
              <input 
                type="text"
                value={inspectorName}
                onChange={(e) => setInspectorName(e.target.value)}
                className="px-2 py-1 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold w-36"
              />
            </div>
          </div>
        </div>

        {/* PRINTABLE / SCROLLABLE CONTENT AREA */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1 bg-white dark:bg-slate-900 print:p-0 print:overflow-visible">
          
          {/* Printable Official Sheet Header (Visible on screen and print) */}
          <div className="border-b-2 border-slate-900 dark:border-slate-100 pb-3">
            <div className="flex items-start justify-between">
              <div>
                <div className="text-xs font-bold tracking-widest uppercase text-slate-500">
                  CÔNG TY VẬN TẢI & LOGISTICS ĐIỀU PHỐI ĐỘI XE
                </div>
                <h1 className="text-lg font-black text-slate-900 dark:text-slate-100 uppercase tracking-tight mt-0.5">
                  BIÊN BẢN KIỂM TRA KỸ THUẬT XE TRƯỚC KHI XUẤT BÃI
                </h1>
                <div className="text-xs text-slate-500 mt-0.5">
                  (Ban hành theo quy trình vận hành an toàn chuỗi cung ứng - Mẫu số 08/BB-KTX)
                </div>
              </div>
              <div className="text-right text-xs space-y-0.5">
                <div>Số: <strong>KT-{currentVehicle?.plate.replace(/[^A-Z0-9]/gi, '')}-{inspectionDate.replace(/-/g, '')}</strong></div>
                <div>Ngày giờ: <strong>{formatDateVi(inspectionDate)}</strong></div>
                <div className="text-[11px] text-emerald-600 font-bold">● Tiêu chuẩn an toàn xuất xe</div>
              </div>
            </div>

            {/* Vehicle Summary Box */}
            <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2 p-2.5 bg-slate-50 dark:bg-slate-800/60 rounded-lg border border-slate-200 dark:border-slate-700 text-xs">
              <div>
                <span className="text-slate-500">Biển số kiểm soát: </span>
                <strong className="font-mono text-sm text-slate-900 dark:text-slate-100">{currentVehicle?.plate}</strong>
              </div>
              <div>
                <span className="text-slate-500">Dòng xe & Tải trọng: </span>
                <strong className="text-slate-900 dark:text-slate-100">{currentVehicle?.brand} {currentVehicle?.model} ({currentVehicle?.tonnageTon} Tấn)</strong>
              </div>
              <div>
                <span className="text-slate-500">Lái xe nhận bàn giao: </span>
                <strong className="text-slate-900 dark:text-slate-100">{currentVehicle?.driverName || 'Lái xe trực ca'}</strong>
              </div>
              <div>
                <span className="text-slate-500">Hạn đăng kiểm (xét xe): </span>
                <strong className="font-mono text-rose-600 dark:text-rose-400">
                  {currentVehicle?.registrationExpiryDate ? formatDateVi(currentVehicle.registrationExpiryDate) : 'Chưa cập nhật'}
                </strong>
              </div>
            </div>
          </div>

          {/* 8 Checklist Items Table */}
          <div className="border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 dark:bg-slate-800 font-bold text-slate-700 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700 text-[11px] uppercase">
                <tr>
                  <th className="py-2 px-3 text-center w-10">STT</th>
                  <th className="py-2 px-3">Hạng Mục Kỹ Thuật Bắt Buộc</th>
                  <th className="py-2 px-3 text-center w-28">Kết Quả</th>
                  <th className="py-2 px-3">Ghi Chú & Tình Trạng Thực Tế</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {items.map((item, idx) => (
                  <tr key={item.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 px-3 text-center font-bold text-slate-400 font-mono">
                      {idx + 1}
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="font-bold text-slate-900 dark:text-slate-100">{item.name}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">{item.desc}</div>
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <button
                        type="button"
                        onClick={() => handleToggleItem(item.id)}
                        className={`px-2.5 py-1 rounded-md text-xs font-bold transition-all cursor-pointer print:border ${
                          item.passed 
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300'
                            : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border border-rose-300'
                        }`}
                      >
                        {item.passed ? '✓ ĐẠT' : '✕ KÉM'}
                      </button>
                    </td>
                    <td className="py-2.5 px-3">
                      <input 
                        type="text"
                        value={item.note}
                        onChange={(e) => handleUpdateItemNote(item.id, e.target.value)}
                        className="w-full px-2 py-1 text-xs rounded border border-transparent hover:border-slate-300 focus:border-primary-500 focus:bg-white dark:focus:bg-slate-800 transition-colors"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* General Notes */}
          <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-200 dark:border-slate-700 text-xs">
            <span className="font-bold text-slate-700 dark:text-slate-300">Ý kiến kết luận của Bộ phận Kỹ thuật: </span>
            <input 
              type="text"
              value={generalNote}
              onChange={(e) => setGeneralNote(e.target.value)}
              className="mt-1 w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-medium"
            />
          </div>

          {/* Signatures Block for A4 Print */}
          <div className="pt-4 grid grid-cols-3 gap-4 text-center text-xs">
            <div className="space-y-12">
              <div>
                <div className="font-bold text-slate-900 dark:text-slate-100 uppercase">LÁI XE NHẬN XE</div>
                <div className="text-[11px] text-slate-400">(Ký và ghi rõ họ tên)</div>
              </div>
              <div className="font-bold text-slate-800 dark:text-slate-200">
                {currentVehicle?.driverName || '................................'}
              </div>
            </div>

            <div className="space-y-12">
              <div>
                <div className="font-bold text-slate-900 dark:text-slate-100 uppercase">KỸ THUẬT / THỦ KHO BÃI</div>
                <div className="text-[11px] text-slate-400">(Ký và ghi rõ họ tên)</div>
              </div>
              <div className="font-bold text-slate-800 dark:text-slate-200">
                {inspectorName}
              </div>
            </div>

            <div className="space-y-12">
              <div>
                <div className="font-bold text-slate-900 dark:text-slate-100 uppercase">ĐIỀU PHỐI VIÊN CA TRỰC</div>
                <div className="text-[11px] text-slate-400">(Ký duyệt xuất bãi)</div>
              </div>
              <div className="font-bold text-slate-800 dark:text-slate-200">
                Xác nhận điều phối
              </div>
            </div>
          </div>

        </div>

        {/* Modal Footer - Hidden on Print */}
        <div className="px-5 py-3 bg-slate-50 dark:bg-slate-800/80 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0 print:hidden">
          <div className="flex items-center gap-2 text-xs">
            {allPassed ? (
              <span className="text-emerald-600 font-bold flex items-center gap-1">
                <CheckCircle2 size={15} />
                <span>Toàn bộ 8/8 hạng mục kỹ thuật đều ĐẠT chuẩn</span>
              </span>
            ) : (
              <span className="text-amber-600 font-bold flex items-center gap-1">
                <AlertTriangle size={15} />
                <span>Có hạng mục chưa đạt, cần xử lý trước khi xuất bãi</span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-200 rounded-lg text-xs font-bold transition-colors cursor-pointer"
            >
              Đóng
            </button>
            <button
              onClick={handleConfirmPass}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 shadow-xs"
            >
              <Check size={14} />
              <span>Xác Nhận Xuất Bãi</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
