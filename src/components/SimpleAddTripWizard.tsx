import React, { useState, useMemo } from 'react';
import { Customer, Trip, Helper, Driver, Vehicle } from '../types';
import Select from 'react-select';
import { autoSuggestHelpers } from '../utils/helperLogic';
import { Calendar, User, Users, Package, Truck, Navigation, CheckCircle, ArrowLeft, ArrowRight, Sparkles, Warehouse } from 'lucide-react';
import CreatableSelect from 'react-select/creatable';
import { parseWarehouseString, formatWarehouseString } from '../utils/warehouse';
import CustomerDispatchSuggestionCard from './CustomerDispatchSuggestionCard';
import { getLocalDateString, formatDateVN } from '../utils/date';

interface Props {
  driverDailyStats?: Record<string, { trips: number; bags: number }>;
  customers: Customer[];
  helpers?: Helper[];
  allTrips?: Trip[];
  onComplete: (tripData: Partial<Trip>) => void;
  onCancel: () => void;
  drivers?: Driver[];
  vehicles?: Vehicle[];
}

const FALLBACK_DRIVERS = ['Thắng', 'Sương', 'Thuận', 'Tình', 'Hưng', 'Tường', 'Thu', 'Khách', 'Chưa xếp xe'];

export default function SimpleAddTripWizard({ customers, helpers = [], allTrips = [], onComplete, onCancel, driverDailyStats, drivers = [], vehicles = [] }: Props) {
  const [step, setStep] = useState(1);
  const [data, setData] = useState<Partial<Trip>>({
    date: getLocalDateString(),
    tripNumber: 1,
    bags: 0,
    unitType: 'bao25',
    helperIds: [],
  });

  const isDark = typeof document !== 'undefined' && document.documentElement.classList.contains('dark');

  const selectedCustomerObj = useMemo(() => {
    if (data.customerId) {
      return customers.find(c => c.id === data.customerId);
    }
    if (data.customerName) {
      return customers.find(c => c.name.toLowerCase() === data.customerName?.toLowerCase());
    }
    return undefined;
  }, [customers, data.customerId, data.customerName]);

  const handleApplyWizardSuggestion = (suggestion: {
    driverName?: string;
    vehiclePlate?: string;
    helperCount?: number;
  }) => {
    setData(prev => {
      const updated = { ...prev };
      if (suggestion.driverName) {
        updated.driver = suggestion.driverName;
        const matched = (drivers || []).find(d => d.name === suggestion.driverName);
        if (matched?.defaultVehiclePlate) {
          updated.vehicle = matched.defaultVehiclePlate;
        }
      }
      if (suggestion.vehiclePlate) {
        updated.vehicle = suggestion.vehiclePlate;
      }
      if (typeof suggestion.helperCount === 'number') {
        if (suggestion.helperCount === 0) {
          updated.helperIds = [];
        } else if (helpers && helpers.length > 0) {
          updated.helperIds = helpers.slice(0, suggestion.helperCount).map(h => h.id);
        }
      }
      return updated;
    });
  };

  const nextStep = () => setStep(s => Math.min(s + 1, 8));
  const prevStep = () => setStep(s => Math.max(s - 1, 1));

  React.useEffect(() => {
    if (step === 8 && data.driver && data.tripNumber && data.bags) {
      if (!data.helperIds || data.helperIds.length === 0) {
        const suggested = autoSuggestHelpers(data.driver, data.tripNumber, data.bags, allTrips, helpers, data.date || '');
        if (suggested.length > 0) {
          setData(prev => ({ ...prev, helperIds: suggested }));
        }
      }
    }
  }, [step, data.driver, data.tripNumber, data.bags, allTrips, helpers, data.date]);

  const handleComplete = () => {
    onComplete(data);
  };

  const toggleHelper = (helperId: string) => {
    setData(prev => {
      const current = prev.helperIds || [];
      if (current.includes(helperId)) {
        return { ...prev, helperIds: current.filter(id => id !== helperId) };
      }
      return { ...prev, helperIds: [...current, helperId] };
    });
  };

  const isStepValid = () => {
    switch (step) {
      case 1: return !!data.date;
      case 2: return !!data.customerId || !!data.customerName;
      case 3: return true;
      case 4: return (data.bags || 0) > 0;
      case 5: return !!data.tripNumber;
      case 6: return !!data.driver;
      case 7: return true;
      case 8: return true;
      default: return true;
    }
  };

  const selectStyles = {
    control: (base: any) => ({
      ...base,
      minHeight: '50px',
      borderRadius: '0.75rem',
      borderColor: isDark ? '#475569' : '#cbd5e1',
      borderWidth: '2px',
      backgroundColor: isDark ? '#0f172a' : '#ffffff',
      color: isDark ? '#f1f5f9' : '#1e293b',
    }),
    menu: (base: any) => ({
      ...base,
      zIndex: 9999,
      borderRadius: '0.75rem',
      overflow: 'hidden',
      backgroundColor: isDark ? '#1e293b' : '#ffffff',
      border: isDark ? '1px solid #334155' : '1px solid #e2e8f0',
    }),
    option: (base: any, state: any) => ({
      ...base,
      padding: '12px',
      backgroundColor: state.isFocused ? (isDark ? '#334155' : '#f1f5f9') : (isDark ? '#1e293b' : '#ffffff'),
      color: isDark ? '#f1f5f9' : '#334155',
    }),
    singleValue: (base: any) => ({ ...base, color: isDark ? '#f1f5f9' : '#1e293b' }),
    input: (base: any) => ({ ...base, color: isDark ? '#f1f5f9' : '#1e293b' }),
    multiValue: (base: any) => ({ ...base, backgroundColor: isDark ? '#334155' : '#e2e8f0' }),
    multiValueLabel: (base: any) => ({ ...base, color: isDark ? '#f1f5f9' : '#1e293b' }),
  };

  const activeHelpers = useMemo(
    () => [...helpers].sort((a, b) => Number(Boolean(a.isBackup)) - Number(Boolean(b.isBackup))),
    [helpers]
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in">
      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="bg-primary-600 text-white p-4 flex justify-between items-center shrink-0">
          <div>
            <h2 className="font-bold text-lg">Thêm Chuyến Đơn Giản</h2>
            <p className="text-primary-100 text-xs">
              Bước {step}/8:
              {step === 1 && ' Chọn ngày'}
              {step === 2 && ' Khách hàng'}
              {step === 3 && ' Kho bãi'}
              {step === 4 && ' Hàng hóa'}
              {step === 5 && ' Chuyến số'}
              {step === 6 && ' Tài xế'}
              {step === 7 && ' Tăng bo'}
              {step === 8 && ' Lơ xe & Hoàn tất'}
            </p>
          </div>
          <button
            onClick={onCancel}
            aria-label="Đóng"
            className="text-white/75 hover:text-white p-1.5 rounded-full hover:bg-white/10 transition-colors"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12" /></svg>
          </button>
        </div>

        {/* Progress bar */}
        <div className="w-full bg-slate-100 dark:bg-slate-700 h-1.5 flex shrink-0">
          {[1, 2, 3, 4, 5, 6, 7, 8].map(i => (
            <div key={i} className={`h-full flex-1 transition-colors ${i <= step ? 'bg-amber-500' : 'bg-transparent'}`} />
          ))}
        </div>

        {/* Content */}
        <div className="p-6 flex-1 overflow-y-auto min-h-[320px] flex flex-col justify-center relative">
          {step === 1 && (
            <div className="space-y-4 animate-in slide-in-from-right-4">
              <div className="flex justify-center mb-6 text-primary-500"><Calendar size={48} /></div>
              <h3 className="text-center font-bold text-slate-800 dark:text-white text-lg mb-4">Ngày Đi</h3>
              <input
                type="date"
                className="w-full border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 rounded-xl p-4 text-center font-bold text-lg text-slate-700 dark:text-slate-100 outline-none focus:border-primary-500 transition-colors"
                value={data.date || ''}
                onChange={e => setData({ ...data, date: e.target.value })}
              />
              <div className="flex justify-center gap-2 mt-4">
                <button
                  type="button"
                  onClick={() => {
                    const d = new Date();
                    d.setDate(d.getDate() - 1);
                    setData({ ...data, date: getLocalDateString(d) });
                  }}
                  className="min-h-[36px] px-3 py-1.5 bg-slate-100 dark:bg-slate-700 rounded-lg text-xs text-slate-600 dark:text-slate-200 font-bold hover:bg-slate-200 dark:hover:bg-slate-600"
                >
                  Hôm qua
                </button>
                <button
                  type="button"
                  onClick={() => setData({ ...data, date: getLocalDateString() })}
                  className="min-h-[36px] px-3 py-1.5 bg-primary-50 dark:bg-primary-900/40 text-primary-600 dark:text-primary-300 rounded-lg text-xs font-bold hover:bg-primary-100 dark:hover:bg-primary-900/60"
                >
                  Hôm nay
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const d = new Date();
                    d.setDate(d.getDate() + 1);
                    setData({ ...data, date: getLocalDateString(d) });
                  }}
                  className="min-h-[36px] px-3 py-1.5 bg-slate-100 dark:bg-slate-700 rounded-lg text-xs text-slate-600 dark:text-slate-200 font-bold hover:bg-slate-200 dark:hover:bg-slate-600"
                >
                  Ngày mai
                </button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4 animate-in slide-in-from-right-4">
              <div className="flex justify-center mb-6 text-emerald-500"><User size={48} /></div>
              <h3 className="text-center font-bold text-slate-800 dark:text-white text-lg mb-4">Khách Hàng</h3>
              <CreatableSelect
                options={customers.map(c => ({ value: c.id, label: c.name }))}
                value={customers.find(c => c.id === data.customerId) ? { value: data.customerId, label: customers.find(c => c.id === data.customerId)?.name } : (data.customerName ? { value: 'new', label: data.customerName } : null)}
                onChange={(option: any) => {
                  if (!option) {
                    setData({ ...data, customerId: '', customerName: undefined });
                  } else if (option.value !== 'new') {
                    setData({ ...data, customerId: option.value, customerName: undefined });
                  }
                }}
                onCreateOption={(inputValue) => {
                  setData({ ...data, customerId: '', customerName: inputValue });
                }}
                formatCreateLabel={(inputValue) => `Thêm khách hàng "${inputValue}"`}
                placeholder="Tìm và chọn Khách hàng..."
                className="text-base"
                styles={selectStyles}
              />

              {selectedCustomerObj && (
                <div className="mt-4">
                  <CustomerDispatchSuggestionCard
                    customer={selectedCustomerObj}
                    currentDriver={data.driver}
                    currentVehiclePlate={data.vehicle}
                    currentHelperIds={data.helperIds}
                    drivers={drivers}
                    vehicles={vehicles}
                    helpers={helpers}
                    onApplySuggestion={handleApplyWizardSuggestion}
                  />
                </div>
              )}
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4 animate-in slide-in-from-right-4">
              <div className="flex justify-center mb-6 text-amber-500"><Warehouse size={48} /></div>
              <h3 className="text-center font-bold text-slate-800 dark:text-white text-lg mb-4">Kho Xuất / Nhập (Tùy chọn)</h3>
              <div className="mt-4">
                <Select
                  options={[
                    { value: 'Kho A', label: 'Kho A' },
                    { value: 'Kho B', label: 'Kho B' },
                    { value: 'Kho C', label: 'Kho C' },
                    { value: 'Kho Ngoài', label: 'Kho Ngoài' },
                  ]}
                  value={(() => {
                    const sel = parseWarehouseString(data.warehouse);
                    const list: { value: string; label: string }[] = [];
                    if (sel.hasA) list.push({ value: 'Kho A', label: 'Kho A' });
                    if (sel.hasB) list.push({ value: 'Kho B', label: 'Kho B' });
                    if (sel.hasC) list.push({ value: 'Kho C', label: 'Kho C' });
                    if (sel.hasNgoai) list.push({ value: 'Kho Ngoài', label: 'Kho Ngoài' });
                    return list;
                  })()}
                  isMulti
                  onChange={(selected: any) => {
                    const joined = (selected || []).map((s: any) => s.value).join(' ');
                    const parsed = parseWarehouseString(joined);
                    setData({ ...data, warehouse: formatWarehouseString(parsed) });
                  }}
                  placeholder="Chọn kho (có thể chọn nhiều)..."
                  className="text-lg"
                  styles={selectStyles}
                />
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-6 animate-in slide-in-from-right-4">
              <div className="flex justify-center mb-4 text-orange-500"><Package size={48} /></div>
              <h3 className="text-center font-bold text-slate-800 dark:text-white text-lg mb-2">Số lượng & Loại Hàng</h3>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-2 text-center">Số lượng</label>
                  <input
                    type="number"
                    min="1"
                    className="w-full border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 rounded-xl p-4 text-center font-bold text-2xl text-primary-600 dark:text-primary-400 outline-none focus:border-primary-500 transition-colors tabular-nums"
                    value={data.bags || ''}
                    onChange={e => setData({ ...data, bags: parseInt(e.target.value) || 0 })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-2 text-center">Loại bao</label>
                  <select
                    className="w-full border-2 border-slate-300 dark:border-slate-600 rounded-xl p-4 text-center font-bold text-base text-slate-700 dark:text-slate-100 outline-none focus:border-primary-500 transition-colors bg-white dark:bg-slate-900 h-full"
                    value={data.unitType || 'bao25'}
                    onChange={e => setData({ ...data, unitType: e.target.value as any })}
                  >
                    <option value="bao25">Bao 25kg</option>
                    <option value="bao20">Bao 20kg</option>
                    <option value="tui">Túi (Nhập kg riêng)</option>
                  </select>
                </div>
              </div>

              {data.unitType === 'tui' && (
                <div className="mt-4">
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-2 text-center">Tổng Kg thực tế</label>
                  <input
                    type="number"
                    className="w-full border-2 border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900 rounded-xl p-3 text-center font-bold text-lg text-amber-700 dark:text-amber-300 outline-none focus:border-amber-500 transition-colors tabular-nums"
                    value={data.customKg || ''}
                    onChange={e => setData({ ...data, customKg: parseInt(e.target.value) || 0 })}
                    placeholder="VD: 500"
                  />
                </div>
              )}
            </div>
          )}

          {step === 5 && (
            <div className="space-y-4 animate-in slide-in-from-right-4">
              <div className="flex justify-center mb-6 text-purple-500"><Truck size={48} /></div>
              <h3 className="text-center font-bold text-slate-800 dark:text-white text-lg mb-6">Chuyến Trong Ngày</h3>
              <div className="mt-4">
                <Select
                  options={[1, 2, 3, 4, 5, 6, 7].map(num => ({ value: num, label: `Chuyến ${num}` }))}
                  value={data.tripNumber ? { value: data.tripNumber, label: `Chuyến ${data.tripNumber}` } : null}
                  onChange={(selected: any) => setData({ ...data, tripNumber: selected.value })}
                  placeholder="Chọn chuyến..."
                  className="text-lg"
                  styles={selectStyles}
                />
              </div>
            </div>
          )}

          {step === 6 && (
            <div className="space-y-4 animate-in slide-in-from-right-4">
              <div className="flex justify-center mb-4 text-blue-500"><User size={48} /></div>
              <h3 className="text-center font-bold text-slate-800 dark:text-white text-lg mb-2">Tài Xế Phụ Trách</h3>

              <div className="grid grid-cols-3 gap-2.5">
                {(() => {
                  const activeList = (drivers || []).filter(d => d.status === 'active');
                  const driverNames = activeList.length > 0 ? activeList.map(d => d.name) : [...FALLBACK_DRIVERS];
                  if (!driverNames.includes('Khách')) driverNames.push('Khách');
                  if (!driverNames.includes('Chưa xếp xe')) driverNames.push('Chưa xếp xe');

                  return driverNames.map(d => {
                    const matchedDriverObj = (drivers || []).find(x => x.name === d);
                    return (
                      <button
                        key={d}
                        type="button"
                        onClick={() => {
                          const defaultPlate = matchedDriverObj?.defaultVehiclePlate || (d === 'Khách' ? 'Xe Ngoài' : data.vehicle || '');
                          setData({ ...data, driver: d, vehicle: defaultPlate });
                        }}
                        className={`min-h-[46px] py-2 px-1 rounded-xl text-sm font-bold transition-all border-2 flex flex-col items-center justify-center gap-0.5 ${
                          data.driver === d
                            ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/40 text-blue-700 dark:text-blue-200 shadow-sm scale-[1.02]'
                            : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-blue-300 dark:hover:border-blue-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        <span>{d}</span>
                        {driverDailyStats && driverDailyStats[d] && driverDailyStats[d].trips > 0 && (
                          <span className={`text-[10px] tabular-nums ${driverDailyStats[d].trips >= 3 || driverDailyStats[d].bags >= 300 ? 'text-red-600 dark:text-red-300 bg-red-100 dark:bg-red-900/40 px-1 rounded' : 'text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-1 rounded'}`}>
                            {driverDailyStats[d].trips}C - {driverDailyStats[d].bags}B
                          </span>
                        )}
                      </button>
                    );
                  });
                })()}
              </div>

              <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-700">
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-2">
                  Biển số xe (Tùy chọn): {data.vehicle && <span className="font-mono text-blue-600 dark:text-blue-400 font-bold ml-1">({data.vehicle})</span>}
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {(vehicles || []).filter(v => v.status !== 'inactive').map(v => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setData({ ...data, vehicle: v.plate })}
                      className={`text-xs px-2.5 py-1.5 rounded-lg border font-mono font-bold transition-colors ${
                        data.vehicle === v.plate
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-blue-50 dark:hover:bg-slate-700'
                      }`}
                    >
                      {v.plate}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setData({ ...data, vehicle: 'Xe Ngoài' })}
                    className={`text-xs px-2.5 py-1.5 rounded-lg border font-bold transition-colors ${
                      data.vehicle === 'Xe Ngoài'
                        ? 'bg-amber-600 text-white border-amber-600'
                        : 'bg-amber-50 dark:bg-amber-900/30 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800 hover:bg-amber-100 dark:hover:bg-amber-900/50'
                    }`}
                  >
                    Xe Ngoài
                  </button>
                </div>
              </div>
            </div>
          )}

          {step === 7 && (
            <div className="space-y-4 animate-in slide-in-from-right-4">
              <div className="flex justify-center mb-6 text-indigo-500"><Navigation size={48} /></div>
              <h3 className="text-center font-bold text-slate-800 dark:text-white text-lg mb-6">Tăng Bo (Không bắt buộc)</h3>

              <div className="flex justify-center gap-4 mb-6">
                <label className="flex items-center gap-2 cursor-pointer p-4 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700/50 w-full justify-center transition-colors">
                  <input
                    type="radio"
                    name="isTransfer"
                    className="w-5 h-5 accent-indigo-600"
                    checked={!data.isTransfer}
                    onChange={() => setData({ ...data, isTransfer: false, transferDriver: '' })}
                  />
                  <span className="font-bold text-slate-700 dark:text-slate-200">Đi thẳng</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer p-4 border rounded-xl border-indigo-200 dark:border-indigo-700 bg-indigo-50 dark:bg-indigo-900/30 w-full justify-center transition-colors">
                  <input
                    type="radio"
                    name="isTransfer"
                    className="w-5 h-5 accent-indigo-600"
                    checked={!!data.isTransfer}
                    onChange={() => setData({ ...data, isTransfer: true })}
                  />
                  <span className="font-bold text-indigo-800 dark:text-indigo-200">Có Tăng Bo</span>
                </label>
              </div>

              {data.isTransfer && (
                <div className="animate-in fade-in slide-in-from-top-2">
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-2">Tài xế giao cuối (Tăng bo)</label>
                  <Select
                    options={(() => {
                      const activeList = (drivers || []).filter(d => d.status === 'active');
                      const driverNames = activeList.length > 0 ? activeList.map(d => d.name) : [...FALLBACK_DRIVERS];
                      if (!driverNames.includes('Khách')) driverNames.push('Khách');
                      if (!driverNames.includes('Chưa xếp xe')) driverNames.push('Chưa xếp xe');
                      return driverNames.map(d => {
                        const stat = driverDailyStats?.[d];
                        const statStr = stat && stat.trips > 0 ? ` (${stat.trips}C - ${stat.bags}B)` : '';
                        return { value: d, label: `${d}${statStr}` };
                      });
                    })()}
                    value={data.transferDriver ? { value: data.transferDriver, label: data.transferDriver } : null}
                    onChange={(selected: any) => setData({ ...data, transferDriver: selected?.value || '' })}
                    placeholder="Chọn xe tăng bo..."
                    isClearable
                    className="text-lg font-bold"
                    styles={selectStyles}
                  />
                </div>
              )}
            </div>
          )}

          {step === 8 && (
            <div className="space-y-4 animate-in slide-in-from-right-4">
              <div className="flex justify-center mb-2 text-emerald-500"><Users size={44} /></div>
              <h3 className="text-center font-bold text-slate-800 dark:text-white text-lg">Lơ Xe & Xác Nhận</h3>

              <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 p-3 text-xs text-slate-600 dark:text-slate-300 grid grid-cols-2 gap-2">
                <div><span className="text-slate-400">Ngày:</span> <strong className="text-slate-800 dark:text-white tabular-nums">{formatDateVN(data.date)}</strong></div>
                <div><span className="text-slate-400">Chuyến:</span> <strong className="text-slate-800 dark:text-white tabular-nums">Lần {data.tripNumber}</strong></div>
                <div className="truncate"><span className="text-slate-400">Khách:</span> <strong className="text-slate-800 dark:text-white">{selectedCustomerObj?.name || data.customerName || '-'}</strong></div>
                <div><span className="text-slate-400">Tài xế:</span> <strong className="text-slate-800 dark:text-white">{data.driver || '-'}</strong></div>
                <div><span className="text-slate-400">Số lượng:</span> <strong className="text-primary-600 dark:text-primary-400 tabular-nums">{data.bags} {data.unitType === 'bao20' ? 'bao 20kg' : data.unitType === 'tui' ? `túi (${data.customKg || 0}kg)` : 'bao 25kg'}</strong></div>
                <div><span className="text-slate-400">Kho:</span> <strong className="text-slate-800 dark:text-white">{data.warehouse || 'Mặc định'}</strong></div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <label className="text-xs font-bold text-slate-600 dark:text-slate-300 uppercase">Chọn lơ xe đi kèm (Tùy chọn)</label>
                <div className="flex items-center gap-2">
                  {(data.helperIds?.length || 0) > 0 && (
                    <button
                      type="button"
                      onClick={() => setData(prev => ({ ...prev, helperIds: [] }))}
                      className="text-[11px] font-semibold text-slate-500 hover:text-red-500 dark:text-slate-400"
                    >
                      Bỏ chọn hết
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      const suggested = autoSuggestHelpers(data.driver || '', data.tripNumber || 1, data.bags || 0, allTrips, helpers, data.date || '');
                      setData(prev => ({ ...prev, helperIds: suggested }));
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-900/40 px-2.5 py-1 rounded-lg hover:bg-indigo-100 dark:hover:bg-indigo-900/60"
                  >
                    <Sparkles size={12} /> Gợi ý tự động
                  </button>
                </div>
              </div>

              {activeHelpers.length === 0 ? (
                <p className="text-xs text-slate-400 dark:text-slate-500 text-center py-4 italic">Chưa có lơ xe nào đang hoạt động.</p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-[160px] overflow-y-auto pr-1">
                  {activeHelpers.map(h => {
                    const selected = (data.helperIds || []).includes(h.id);
                    return (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() => toggleHelper(h.id)}
                        className={`min-h-[40px] px-3 py-2 rounded-xl text-xs font-bold border-2 transition-all text-left flex items-center justify-between ${
                          selected
                            ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-200'
                            : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-emerald-300'
                        }`}
                      >
                        <span className="truncate">{h.name}</span>
                        {selected && <CheckCircle size={14} className="shrink-0 text-emerald-600 dark:text-emerald-400" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="bg-slate-50 dark:bg-slate-900/60 p-4 border-t border-slate-200 dark:border-slate-700 flex justify-between items-center shrink-0">
          <button
            type="button"
            onClick={prevStep}
            disabled={step === 1}
            className={`min-h-[40px] flex items-center gap-1 px-4 py-2 rounded-xl font-medium transition-colors ${step === 1 ? 'text-slate-300 dark:text-slate-600 cursor-not-allowed' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'}`}
          >
            <ArrowLeft size={16} /> Quay Lại
          </button>

          {step < 8 ? (
            <button
              type="button"
              onClick={nextStep}
              disabled={!isStepValid()}
              className={`min-h-[40px] flex items-center gap-1 px-6 py-2 rounded-xl font-bold text-white transition-all ${!isStepValid() ? 'bg-slate-300 dark:bg-slate-700 dark:text-slate-500 cursor-not-allowed' : 'bg-primary-600 hover:bg-primary-700 hover:shadow-md'}`}
            >
              Tiếp Tục <ArrowRight size={16} />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleComplete}
              disabled={!isStepValid()}
              className={`min-h-[40px] flex items-center gap-1 px-6 py-2 rounded-xl font-bold text-white transition-all shadow-md ${!isStepValid() ? 'bg-slate-300 dark:bg-slate-700 cursor-not-allowed' : 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20'}`}
            >
              <CheckCircle size={18} /> Hoàn Tất
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
