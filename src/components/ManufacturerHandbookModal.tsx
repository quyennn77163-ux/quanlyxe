import React, { useState } from 'react';
import { STANDARDS_MAP, ServiceLevel } from '../utils/maintenanceForecast';
import { BookOpen, X, Check, Fuel, ShieldCheck, Wrench, Droplet, Layers, AlertCircle } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  defaultBrandKey?: string;
}

export default function ManufacturerHandbookModal({
  isOpen,
  onClose,
  defaultBrandKey = 'Hino'
}: Props) {
  const [selectedBrandKey, setSelectedBrandKey] = useState<string>(defaultBrandKey);
  const [selectedLevel, setSelectedLevel] = useState<ServiceLevel>('level_1');

  if (!isOpen) return null;

  const currentStandard = STANDARDS_MAP[selectedBrandKey] || STANDARDS_MAP['Hino'];
  const currentPackage = currentStandard.packages[selectedLevel];

  const levels: { key: ServiceLevel; label: string; km: string }[] = [
    { key: 'level_1', label: 'Cấp 1 - Tiểu tu / Thay nhớt', km: '5.000 km' },
    { key: 'level_2', label: 'Cấp 2 - Trung tu nhỏ', km: '10.000 km' },
    { key: 'level_3', label: 'Cấp 3 - Trung tu lớn', km: '20.000 km' },
    { key: 'level_4', label: 'Cấp 4 - Đại tu truyền động', km: '40.000 km' },
    { key: 'level_5', label: 'Cấp 5 - Mốc lớn kiểm định', km: '80.000 km' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in overflow-y-auto">
      <div 
        className="w-full max-w-4xl bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col my-auto max-h-[90vh]"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-slate-800 text-white">
          <div className="flex items-center gap-2">
            <BookOpen className="text-primary-400" size={20} />
            <div>
              <h3 className="font-bold text-base">
                Sổ Tay Định Mức Bảo Dưỡng Khuyến Nghị Của Hãng Xe
              </h3>
              <p className="text-[11px] text-slate-300">
                Tiêu chuẩn kỹ thuật định kỳ chính thức từ các hãng xe tải Hino, Isuzu, Hyundai, Thaco
              </p>
            </div>
          </div>
          <button 
            onClick={onClose} 
            className="p-1.5 text-slate-300 hover:text-white rounded-lg transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Brand Selector Tabs */}
        <div className="flex items-center gap-2 px-6 pt-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 overflow-x-auto">
          {Object.entries(STANDARDS_MAP).map(([key, std]) => (
            <button
              key={key}
              onClick={() => setSelectedBrandKey(key)}
              className={`px-4 py-2.5 text-xs font-bold rounded-t-xl transition-all border-b-2 flex items-center gap-1.5 whitespace-nowrap ${
                selectedBrandKey === key
                  ? 'border-primary-600 text-primary-600 bg-white dark:bg-slate-900 shadow-2xs'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <span>{std.brandName}</span>
            </button>
          ))}
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-6 text-xs flex-1">
          {/* Brand Spec Card */}
          <div className="p-4 bg-primary-50/60 dark:bg-primary-950/30 rounded-xl border border-primary-200 dark:border-primary-800/50 space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="font-black text-sm text-primary-900 dark:text-primary-200">
                {currentStandard.standardName}
              </h4>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-primary-100 text-primary-800 dark:bg-primary-900 dark:text-primary-300">
                {currentStandard.brandKey} Official
              </span>
            </div>
            <p className="text-slate-600 dark:text-slate-400">{currentStandard.notes}</p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 text-[11px]">
              <div className="flex items-center gap-2 p-2 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
                <Fuel size={16} className="text-amber-500 shrink-0" />
                <div>
                  <div className="text-slate-400 font-semibold">Dầu động cơ khuyến nghị</div>
                  <div className="font-bold text-slate-800 dark:text-slate-200">{currentStandard.recommendedOilViscosity}</div>
                </div>
              </div>
              <div className="flex items-center gap-2 p-2 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
                <Droplet size={16} className="text-blue-500 shrink-0" />
                <div>
                  <div className="text-slate-400 font-semibold">Nước làm mát</div>
                  <div className="font-bold text-slate-800 dark:text-slate-200">{currentStandard.coolantType}</div>
                </div>
              </div>
              <div className="flex items-center gap-2 p-2 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
                <Layers size={16} className="text-purple-500 shrink-0" />
                <div>
                  <div className="text-slate-400 font-semibold">Dầu truyền động (Số & Cầu)</div>
                  <div className="font-bold text-slate-800 dark:text-slate-200">{currentStandard.gearOilType}</div>
                </div>
              </div>
            </div>
          </div>

          {/* Service Level Buttons */}
          <div className="space-y-2">
            <label className="font-bold text-slate-700 dark:text-slate-300 block">
              Chọn Cấp Độ Bảo Dưỡng Khuyến Nghị Của Hãng:
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {levels.map(lvl => (
                <button
                  key={lvl.key}
                  onClick={() => setSelectedLevel(lvl.key)}
                  className={`p-2.5 rounded-xl border text-left transition-all flex flex-col justify-between ${
                    selectedLevel === lvl.key
                      ? 'border-primary-600 bg-primary-50 dark:bg-primary-950/40 text-primary-700 dark:text-primary-300 ring-2 ring-primary-500/20'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <div className="font-bold text-xs">{lvl.label.split(' - ')[0]}</div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-1">{lvl.label.split(' - ')[1]}</div>
                  <div className="mt-2 text-[11px] font-black text-primary-600 dark:text-primary-400">{lvl.km}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Current Package Detail */}
          <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-700 pb-3">
              <div>
                <h4 className="font-black text-sm text-slate-900 dark:text-slate-100">
                  {currentPackage.levelName}
                </h4>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {currentPackage.summaryTitle}
                </div>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-slate-400 block font-semibold uppercase">Chi phí hãng dự toán</span>
                <span className="text-base font-black text-primary-600 dark:text-primary-400">
                  {currentPackage.totalEstimatedCostVnd.toLocaleString()} đ
                </span>
              </div>
            </div>

            <p className="text-slate-600 dark:text-slate-300 italic text-[11px]">
              {currentPackage.description}
            </p>

            {/* Checklist table */}
            <div className="border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
                  <tr>
                    <th className="py-2.5 px-3">Hạng mục công việc / Phụ tùng</th>
                    <th className="py-2.5 px-3 w-28">Thao tác</th>
                    <th className="py-2.5 px-3 w-32">Mã Ref</th>
                    <th className="py-2.5 px-3 text-right w-28">Chi phí</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {currentPackage.items.map(it => (
                    <tr key={it.id} className="hover:bg-slate-100/50 dark:hover:bg-slate-800/40">
                      <td className="py-2 px-3 font-semibold text-slate-800 dark:text-slate-200">{it.name}</td>
                      <td className="py-2 px-3 text-slate-500">
                        {it.action === 'replace' ? 'Thay mới' : (it.action === 'lubricate' ? 'Tra mỡ gầm' : (it.action === 'calibrate' ? 'Cân chỉnh' : 'Kiểm tra'))}
                      </td>
                      <td className="py-2 px-3 font-mono text-[11px] text-slate-400">{it.partName || 'Chính hãng'}</td>
                      <td className="py-2 px-3 text-right font-bold text-slate-700 dark:text-slate-300">
                        {it.estimatedCostVnd.toLocaleString()} đ
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Tech notes */}
            <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-400 flex items-start gap-2">
              <AlertCircle size={15} className="text-amber-500 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold text-slate-800 dark:text-slate-200">Khuyến cáo kỹ thuật trưởng hãng: </span>
                {currentPackage.technicianNotes}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors text-xs"
          >
            Đóng Sổ Tay
          </button>
        </div>
      </div>
    </div>
  );
}
