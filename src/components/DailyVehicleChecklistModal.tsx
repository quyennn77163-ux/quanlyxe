import React, { useState, useMemo } from 'react';
import { Vehicle, Driver, DailyVehicleInspection, InspectionCheckItem, InspectionStatus } from '../types';
import { 
  X, CheckCircle2, AlertTriangle, ClipboardCheck, Truck, User, 
  Calendar, Wrench, ShieldAlert, Sparkles, Plus, Clock, FileText, Check
} from 'lucide-react';
import toast from 'react-hot-toast';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  vehicles: Vehicle[];
  drivers: Driver[];
  inspections: DailyVehicleInspection[];
  setInspections: React.Dispatch<React.SetStateAction<DailyVehicleInspection[]>>;
  defaultVehiclePlate?: string;
}

const DEFAULT_INSPECTION_ITEMS: {
  category: InspectionCheckItem['category'];
  title: string;
  sub: string;
  defectsSuggestions: string[];
}[] = [
  {
    category: 'ac',
    title: '1. Hệ Thống Điều Hòa Cabin',
    sub: 'Máy lạnh cabin, quạt gió làm mát, độ mát sâu, không có mùi lạ',
    defectsSuggestions: ['Máy lạnh yếu không mát', 'Quạt gió kêu to bất thường', 'Mùi khét / ẩm mốc', 'Hết gas lạnh']
  },
  {
    category: 'brakes_tires_lights',
    title: '2. Phanh, Lốp Xe & Đèn Tín Hiệu',
    sub: 'Áp suất bánh (đủ kg), độ mòn gai, siết tắc-kê bánh, phanh chân/tay ăn, đèn pha/cos, đèn xi-nhan, đèn hậu',
    defectsSuggestions: ['Lốp non hơi', 'Lốp mòn / nứt mép', 'Tắc-kê lỏng', 'Phanh chân sâu / bì', 'Cháy đèn xi-nhan', 'Cháy đèn lái']
  },
  {
    category: 'coolant_battery',
    title: '3. Nước Làm Mát & Bình Ắc Quy',
    sub: 'Mực nước bình phụ két nước làm mát (giữa Min-Max), cọc bình ắc quy chặt & sạch, điện áp đề nổ nhạy',
    defectsSuggestions: ['Hụt nước làm mát', 'Cọc bình sùi muối trắng', 'Cọc bình lỏng', 'Đề yếu / bình yếu']
  },
  {
    category: 'air_filter',
    title: '4. Vệ Sinh: Lọc Gió & Bô E',
    sub: 'Vệ sinh thổi bụi lọc gió động cơ định kỳ, cụm hút gió (bô e) thông thoáng không tắc nghẽn lá cây, bụi đất',
    defectsSuggestions: ['Lọc gió quá bẩn bám nghẹt bùn bụi', 'Rách màng lọc gió', 'Bô e lỏng ống cao su']
  },
  {
    category: 'safety_other',
    title: '5. Khác (Gương, Còi, Gạt Mưa, Bạt Che)',
    sub: 'Gương chiếu hậu 2 bên, còi xe kêu rõ, cần gạt nước mưa cao su tốt, dây chằng tăng đơ & bạt phủ che mưa, bình chữa cháy',
    defectsSuggestions: ['Còi xe không kêu', 'Gạt mưa mòn rách cao su', 'Nứt vỡ gương', 'Bạt che mưa rách mép', 'Thiếu bình cứu hỏa']
  }
];

export default function DailyVehicleChecklistModal({
  isOpen,
  onClose,
  vehicles,
  drivers,
  inspections,
  setInspections,
  defaultVehiclePlate
}: Props) {
  const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);
  
  // Selection state
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [selectedPlate, setSelectedPlate] = useState<string>(() => {
    if (defaultVehiclePlate && vehicles.some(v => v.plate === defaultVehiclePlate)) {
      return defaultVehiclePlate;
    }
    return vehicles[0]?.plate || '';
  });

  const currentVehicle = useMemo(() => {
    return vehicles.find(v => v.plate === selectedPlate);
  }, [vehicles, selectedPlate]);

  // Find driver name matching vehicle
  const defaultDriverName = useMemo(() => {
    if (currentVehicle?.driverName) return currentVehicle.driverName;
    const foundDriver = drivers.find(d => d.defaultVehiclePlate === selectedPlate);
    return foundDriver?.name || 'Tài xế phụ trách';
  }, [currentVehicle, drivers, selectedPlate]);

  const [driverName, setDriverName] = useState<string>(defaultDriverName);

  // Update driver name when vehicle changes
  React.useEffect(() => {
    setDriverName(defaultDriverName);
  }, [defaultDriverName, selectedPlate]);

  // Check if an inspection already exists for this vehicle on selected date
  const existingInspection = useMemo(() => {
    return inspections.find(i => i.vehiclePlate === selectedPlate && i.date === selectedDate);
  }, [inspections, selectedPlate, selectedDate]);

  // Form State: 5 items
  const [itemsState, setItemsState] = useState<InspectionCheckItem[]>(() => {
    return DEFAULT_INSPECTION_ITEMS.map((item, idx) => ({
      id: `chk-${idx + 1}`,
      category: item.category,
      name: item.title,
      status: 'pass' as InspectionStatus,
      notes: ''
    }));
  });

  const [defectsSummary, setDefectsSummary] = useState<string>('');
  const [inspectorName, setInspectorName] = useState<string>('Tài xế & Điều phối');
  const [viewHistory, setViewHistory] = useState<boolean>(false);

  // When selected vehicle, date or existingInspection changes, populate form
  React.useEffect(() => {
    if (existingInspection) {
      setItemsState(existingInspection.items);
      setDefectsSummary(existingInspection.defectsSummary || '');
      setInspectorName(existingInspection.checkedBy || 'Tài xế & Điều phối');
      if (existingInspection.driverName) setDriverName(existingInspection.driverName);
    } else {
      setItemsState(DEFAULT_INSPECTION_ITEMS.map((item, idx) => ({
        id: `chk-${idx + 1}`,
        category: item.category,
        name: item.title,
        status: 'pass' as InspectionStatus,
        notes: ''
      })));
      setDefectsSummary('');
    }
  }, [existingInspection, selectedPlate, selectedDate]);

  if (!isOpen) return null;

  // Toggle status of an item
  const handleSetStatus = (cat: InspectionCheckItem['category'], status: InspectionStatus) => {
    setItemsState(prev => prev.map(item => {
      if (item.category === cat) {
        return {
          ...item,
          status,
          notes: status === 'pass' ? '' : item.notes
        };
      }
      return item;
    }));
  };

  const handleSetItemNote = (cat: InspectionCheckItem['category'], note: string) => {
    setItemsState(prev => prev.map(item => {
      if (item.category === cat) {
        return { ...item, notes: note };
      }
      return item;
    }));
  };

  // 1-tap pass all
  const handlePassAll = () => {
    setItemsState(prev => prev.map(item => ({
      ...item,
      status: 'pass',
      notes: ''
    })));
    setDefectsSummary('');
    toast.success('Đã chọn ĐẠT cho toàn bộ 5 hạng mục kiểm tra!', { icon: '✅' });
  };

  const hasAnyDefect = itemsState.some(i => i.status === 'defect');
  const overallStatus = hasAnyDefect ? 'defect' : 'pass';

  // Save inspection
  const handleSaveInspection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlate) {
      toast.error('Vui lòng chọn xe!');
      return;
    }

    // Auto summarize defects if not manually specified
    let computedDefectSummary = defectsSummary.trim();
    if (hasAnyDefect && !computedDefectSummary) {
      const defectTitles = itemsState
        .filter(i => i.status === 'defect')
        .map(i => `${i.name.split('.')[1]?.trim() || i.name}${i.notes ? ` (${i.notes})` : ''}`);
      computedDefectSummary = defectTitles.join('; ');
    }

    const nowIso = new Date().toISOString();
    const inspectionRecord: DailyVehicleInspection = {
      id: existingInspection?.id || `insp-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      vehiclePlate: selectedPlate,
      driverName: driverName.trim(),
      date: selectedDate,
      checkedAt: nowIso,
      checkedBy: inspectorName.trim(),
      overallStatus,
      defectsSummary: hasAnyDefect ? computedDefectSummary : undefined,
      items: itemsState
    };

    setInspections(prev => {
      const filtered = prev.filter(i => !(i.vehiclePlate === selectedPlate && i.date === selectedDate));
      return [inspectionRecord, ...filtered];
    });

    if (hasAnyDefect) {
      toast.error(`Đã lưu biên bản kiểm tra: Xe ${selectedPlate} CÓ HẠNG MỤC BÁO HỎNG!`, {
        icon: '⚠️',
        duration: 4000
      });
    } else {
      toast.success(`Đã lưu biên bản kiểm tra xe ${selectedPlate}: 100% ĐẠT TIÊU CHUẨN XUẤT BẾN!`, {
        icon: '🚛',
        duration: 3500
      });
    }

    onClose();
  };

  // Recent inspections for this vehicle
  const vehicleHistory = inspections
    .filter(i => i.vehiclePlate === selectedPlate)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 10);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/70 backdrop-blur-xs animate-fade-in">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden">
        
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-gradient-to-r from-blue-50/80 via-white to-slate-50 dark:from-slate-800/80 dark:via-slate-900 dark:to-slate-800/40">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-blue-600 text-white shadow-xs">
              <ClipboardCheck size={22} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-black text-slate-800 dark:text-slate-100">
                  Tài Xế Kiểm Tra Kỹ Thuật Hằng Ngày
                </h3>
                <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 dark:bg-blue-950/80 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                  Trước khi lăn bánh
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Kiểm tra 5 hạng mục thiết yếu: Máy lạnh, Phanh lốp, Nước làm mát ắc quy, Lọc gió bô e & Khác
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        {/* Standard Info Banner: 7,000 km oil change & filter reminder */}
        <div className="px-5 py-2.5 bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-800/60 flex items-center justify-between text-xs text-amber-900 dark:text-amber-200">
          <div className="flex items-center gap-2 font-semibold">
            <Wrench size={15} className="text-amber-600 dark:text-amber-400 shrink-0" />
            <span>
              <strong>Quy chuẩn thay nhớt:</strong> Cứ mỗi <strong>7.000 km</strong> thay nhớt kèm <strong>1 lần thay lọc nhớt chính hãng</strong> cho toàn bộ đội xe.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setViewHistory(prev => !prev)}
            className="text-[11px] font-bold text-blue-600 dark:text-blue-400 hover:underline shrink-0 ml-2"
          >
            {viewHistory ? 'Quay lại biên bản' : `Lịch sử xe (${vehicleHistory.length})`}
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {viewHistory ? (
            /* History view */
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
                <h4 className="font-extrabold text-sm text-slate-800 dark:text-slate-100 flex items-center gap-2">
                  <Clock size={16} className="text-blue-600" />
                  Lịch Sử Nhật Ký Kiểm Tra Xe {selectedPlate}
                </h4>
                <span className="text-xs text-slate-500 font-medium">{vehicleHistory.length} lần kiểm tra gần nhất</span>
              </div>

              {vehicleHistory.length === 0 ? (
                <div className="py-12 text-center text-slate-400 text-sm">
                  Chưa có biên bản kiểm tra hằng ngày nào được lưu cho xe {selectedPlate}.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {vehicleHistory.map((h) => (
                    <div 
                      key={h.id} 
                      className={`p-3.5 rounded-xl border transition-all ${
                        h.overallStatus === 'defect' 
                          ? 'bg-rose-50/70 border-rose-200 dark:bg-rose-950/30 dark:border-rose-900/60' 
                          : 'bg-white dark:bg-slate-800/60 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 font-bold text-xs text-slate-800 dark:text-slate-100">
                          <Calendar size={13} className="text-slate-400" />
                          <span>Ngày {h.date}</span>
                          <span className="text-slate-400 font-normal">|</span>
                          <span>Tài xế: {h.driverName || 'Chưa rõ'}</span>
                        </div>
                        <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                          h.overallStatus === 'defect' 
                            ? 'bg-rose-600 text-white' 
                            : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                        }`}>
                          {h.overallStatus === 'defect' ? 'Có Báo Hỏng' : 'Đạt Chuẩn'}
                        </span>
                      </div>

                      {h.overallStatus === 'defect' && h.defectsSummary && (
                        <div className="mt-2 text-xs font-semibold text-rose-700 dark:text-rose-300 flex items-start gap-1.5 bg-white/70 dark:bg-slate-900/60 p-2 rounded-lg border border-rose-200 dark:border-rose-800">
                          <AlertTriangle size={14} className="shrink-0 mt-0.5" />
                          <span>Chi tiết hỏng: {h.defectsSummary}</span>
                        </div>
                      )}

                      <div className="mt-2 flex flex-wrap gap-1.5 text-[10px]">
                        {h.items.map((it, iIdx) => (
                          <span 
                            key={iIdx}
                            className={`px-2 py-0.5 rounded font-medium ${
                              it.status === 'defect'
                                ? 'bg-rose-200 text-rose-900 font-bold'
                                : 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                            }`}
                          >
                            {it.name.split('.')[1]?.trim() || it.name}: {it.status === 'defect' ? 'HỎNG' : 'Đạt'}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            /* Main Form */
            <form id="inspection-form" onSubmit={handleSaveInspection} className="space-y-5">
              
              {/* Controls: Vehicle, Date, Driver */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 dark:bg-slate-800/50 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800">
                {/* Vehicle Selection */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1 flex items-center gap-1">
                    <Truck size={13} className="text-primary-600" />
                    Biển Số Xe Kiểm Tra
                  </label>
                  <select
                    value={selectedPlate}
                    onChange={e => setSelectedPlate(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs font-bold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:border-primary-500 outline-none"
                  >
                    {vehicles.map(v => (
                      <option key={v.id} value={v.plate}>
                        {v.plate} ({v.brand} - {v.tonnageTon}T)
                      </option>
                    ))}
                  </select>
                </div>

                {/* Date Selection */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1 flex items-center gap-1">
                    <Calendar size={13} className="text-primary-600" />
                    Ngày Thực Hiện
                  </label>
                  <input
                    type="date"
                    value={selectedDate}
                    onChange={e => setSelectedDate(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs font-bold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:border-primary-500 outline-none"
                  />
                </div>

                {/* Driver / Checker */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1 flex items-center gap-1">
                    <User size={13} className="text-primary-600" />
                    Tài Xế Phụ Trách
                  </label>
                  <input
                    type="text"
                    value={driverName}
                    onChange={e => setDriverName(e.target.value)}
                    placeholder="Tên tài xế..."
                    className="w-full px-3 py-1.5 text-xs font-bold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:border-primary-500 outline-none"
                  />
                </div>
              </div>

              {/* Quick 1-tap pass all button */}
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-slate-700 dark:text-slate-300 uppercase tracking-wide">
                  5 Hạng Mục Kiểm Tra Trước Khi Xe Lăn Bánh:
                </span>
                <button
                  type="button"
                  onClick={handlePassAll}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold bg-emerald-100 hover:bg-emerald-200 text-emerald-800 dark:bg-emerald-950 dark:hover:bg-emerald-900 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-700 transition-colors cursor-pointer shadow-2xs"
                >
                  <CheckCircle2 size={14} className="text-emerald-600 dark:text-emerald-400" />
                  <span>1 Chạm: Đạt Tất Cả [✓]</span>
                </button>
              </div>

              {/* 5 Checklist Items */}
              <div className="space-y-3">
                {DEFAULT_INSPECTION_ITEMS.map((config) => {
                  const currentItem = itemsState.find(it => it.category === config.category);
                  const isPass = currentItem?.status === 'pass';
                  const isDefect = currentItem?.status === 'defect';

                  return (
                    <div 
                      key={config.category}
                      className={`p-3.5 rounded-xl border transition-all ${
                        isDefect
                          ? 'bg-rose-50/80 border-rose-300 dark:bg-rose-950/30 dark:border-rose-900'
                          : 'bg-white dark:bg-slate-800/70 border-slate-200 dark:border-slate-700/80 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                        <div className="min-w-0 pr-2">
                          <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100">
                            {config.title}
                          </h4>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                            {config.sub}
                          </p>
                        </div>

                        {/* Status Toggle Buttons */}
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleSetStatus(config.category, 'pass')}
                            className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                              isPass
                                ? 'bg-emerald-600 text-white shadow-xs'
                                : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                            }`}
                          >
                            <Check size={14} />
                            <span>Đạt [✓]</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleSetStatus(config.category, 'defect')}
                            className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                              isDefect
                                ? 'bg-rose-600 text-white shadow-xs animate-pulse'
                                : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-rose-100 hover:text-rose-700'
                            }`}
                          >
                            <AlertTriangle size={14} />
                            <span>Báo Hỏng [✗]</span>
                          </button>
                        </div>
                      </div>

                      {/* Defect Note Input (Shows when Defect is selected) */}
                      {isDefect && (
                        <div className="mt-3 pt-3 border-t border-rose-200 dark:border-rose-900/60 space-y-2 animate-fade-in">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold text-rose-800 dark:text-rose-300">
                              Chi tiết hư hỏng / tình trạng bất thường:
                            </span>
                            <span className="text-[10px] text-rose-600 italic">Chọn nhanh gợi ý bên dưới:</span>
                          </div>

                          {/* Quick suggestions pills */}
                          <div className="flex flex-wrap gap-1">
                            {config.defectsSuggestions.map((sug, sIdx) => (
                              <button
                                key={sIdx}
                                type="button"
                                onClick={() => handleSetItemNote(config.category, sug)}
                                className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 hover:bg-rose-100 transition-colors"
                              >
                                + {sug}
                              </button>
                            ))}
                          </div>

                          <input
                            type="text"
                            value={currentItem?.notes || ''}
                            onChange={e => handleSetItemNote(config.category, e.target.value)}
                            placeholder="Mô tả cụ thể (ví dụ: máy lạnh chỉ thổi gió nóng, áp suất lốp sau phụ chỉ còn 6kg...)"
                            className="w-full px-3 py-1.5 text-xs rounded-lg border border-rose-300 dark:border-rose-800 bg-white dark:bg-slate-900 text-rose-900 dark:text-rose-100 focus:outline-none focus:ring-1 focus:ring-rose-500"
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Status Summary & Warning Box */}
              <div className={`p-4 rounded-xl border ${
                hasAnyDefect 
                  ? 'bg-rose-500/10 border-rose-300 dark:border-rose-800 text-rose-900 dark:text-rose-200' 
                  : 'bg-emerald-500/10 border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
              }`}>
                <div className="flex items-center gap-2 font-black text-sm">
                  {hasAnyDefect ? (
                    <>
                      <ShieldAlert size={18} className="text-rose-600 shrink-0" />
                      <span>CẢNH BÁO: CÓ HẠNG MỤC BÁO HỎNG ({itemsState.filter(i => i.status === 'defect').length} mục)</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
                      <span>TOÀN BỘ ĐẠT TIÊU CHUẨN KỸ THUẬT - ĐỦ ĐIỀU KIỆN XUẤT BẾN AN TOÀN</span>
                    </>
                  )}
                </div>

                {hasAnyDefect && (
                  <div className="mt-2 text-xs">
                    <p className="font-medium text-rose-800 dark:text-rose-300">
                      Hệ thống sẽ hiển thị cảnh báo đỏ trên Dashboard và Bảng Điều Xe để cảnh báo điều phối viên và bộ phận kỹ thuật xưởng.
                    </p>
                    <input
                      type="text"
                      value={defectsSummary}
                      onChange={e => setDefectsSummary(e.target.value)}
                      placeholder="Ghi chú tổng kết báo hỏng (hoặc để trống hệ thống sẽ tự động tổng hợp)..."
                      className="mt-2 w-full px-3 py-1.5 text-xs rounded-lg border border-rose-300 dark:border-rose-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 outline-none"
                    />
                  </div>
                )}
              </div>
            </form>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 flex items-center justify-between">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            {existingInspection ? (
              <span className="text-blue-600 font-bold">Đang cập nhật biên bản ngày {selectedDate}</span>
            ) : (
              <span>Tạo mới biên bản ngày {selectedDate}</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-colors cursor-pointer"
            >
              Đóng
            </button>

            {!viewHistory && (
              <button
                type="submit"
                form="inspection-form"
                className={`px-5 py-2 text-xs font-extrabold rounded-xl shadow-xs transition-colors cursor-pointer flex items-center gap-1.5 ${
                  hasAnyDefect
                    ? 'bg-rose-600 hover:bg-rose-700 text-white'
                    : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                }`}
              >
                <ClipboardCheck size={16} />
                <span>Lưu Biên Bản Kiểm Tra Xe</span>
              </button>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
