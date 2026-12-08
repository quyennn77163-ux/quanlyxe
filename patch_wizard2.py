with open('src/components/SimpleAddTripWizard.tsx', 'r') as f:
    content = f.read()

import re

# Update imports
content = content.replace(
    "import { Customer, Trip } from '../types';",
    "import { Customer, Trip, Helper } from '../types';\nimport Select from 'react-select';\nimport { autoSuggestHelpers } from '../utils/helperLogic';"
)

content = content.replace(
    "import CreatableSelect from 'react-select/creatable';",
    "import CreatableSelect from 'react-select/creatable';"
)

# Update Props
content = content.replace(
    "  customers: Customer[];",
    "  customers: Customer[];\n  helpers?: Helper[];\n  allTrips?: Trip[];"
)

# Update component signature
content = content.replace(
    "export default function SimpleAddTripWizard({ customers, onComplete, onCancel, driverDailyStats }: Props) {",
    "export default function SimpleAddTripWizard({ customers, helpers = [], allTrips = [], onComplete, onCancel, driverDailyStats }: Props) {"
)

# Update state validation for 8 steps
content = content.replace(
    "const nextStep = () => setStep(s => Math.min(s + 1, 7));",
    "const nextStep = () => setStep(s => Math.min(s + 1, 8));"
)

content = content.replace(
    "case 7: return true; // Transfer is optional\n      default: return true;",
    "case 7: return true; // Transfer is optional\n      case 8: return true; // Lơ xe is optional\n      default: return true;"
)

# Fix Footer buttons
content = content.replace(
    "{step < 7 ?",
    "{step < 8 ?"
)

# Auto-suggest effect
auto_suggest_effect = """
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
"""

content = content.replace(
    "const handleComplete = () => {",
    auto_suggest_effect + "\n  const handleComplete = () => {"
)

# Re-implement Kho, Chuyến, Tăng Bo, and add Lơ Xe
# Kho (step 3): make it a Select
kho_old = """              <div className="flex flex-wrap gap-2 justify-center">
                {['Kho A', 'Kho B', 'Kho C', 'Kho Tân Phú', 'Kho Quận 9'].map(kho => {"""
kho_new = """              <div className="mt-4">
                <Select
                  options={[
                    { value: 'Kho A', label: 'Kho A' },
                    { value: 'Kho B', label: 'Kho B' },
                    { value: 'Kho C', label: 'Kho C' },
                    { value: 'Kho Tân Phú', label: 'Kho Tân Phú' },
                    { value: 'Kho Quận 9', label: 'Kho Quận 9' }
                  ]}
                  value={data.warehouse ? data.warehouse.split(', ').map(k => ({ value: k, label: k })) : []}
                  isMulti
                  onChange={(selected: any) => setData({...data, warehouse: selected.map((s:any) => s.value).join(', ')})}
                  placeholder="Chọn kho (có thể chọn nhiều)..."
                  className="text-lg"
                  styles={{
                    control: (base) => ({ ...base, padding: '8px', borderRadius: '0.75rem', borderColor: '#cbd5e1' })
                  }}
                />
              </div>
              <div className="hidden">"""
content = content.replace(kho_old, kho_new)

# Chuyến (step 5): make it a Select
chuyen_old = """              <div className="grid grid-cols-2 gap-4">
                {[1, 2, 3, 4].map(num => ("""
chuyen_new = """              <div className="mt-4">
                <Select
                  options={[1, 2, 3, 4, 5, 6, 7].map(num => ({ value: num, label: `Chuyến ${num}` }))}
                  value={data.tripNumber ? { value: data.tripNumber, label: `Chuyến ${data.tripNumber}` } : null}
                  onChange={(selected: any) => setData({...data, tripNumber: selected.value})}
                  placeholder="Chọn chuyến..."
                  className="text-lg"
                  styles={{
                    control: (base) => ({ ...base, padding: '8px', borderRadius: '0.75rem', borderColor: '#cbd5e1' })
                  }}
                />
              </div>
              <div className="hidden">"""
content = content.replace(chuyen_old, chuyen_new)

# Tăng bo (step 7): make it a Select
tang_bo_old = """                  <select 
                    className="w-full border-2 border-indigo-300 rounded-xl p-3 font-medium text-slate-700 outline-none focus:border-indigo-500 transition-colors bg-white"
                    value={data.transferDriver || ''}
                    onChange={e => setData({...data, transferDriver: e.target.value})}
                  >
                    <option value="">Chọn tài xế...</option>
                    {FLEET_DRIVERS.map(d => {
                      const stat = driverDailyStats?.[d];
                      const statStr = stat && stat.trips > 0 ? ` (${stat.trips}C - ${stat.bags}B)` : '';
                      return (
                        <option key={d} value={d}>{d}{statStr}</option>
                      );
                    })}
                  </select>"""
                  
tang_bo_new = """                  <Select
                    options={FLEET_DRIVERS.map(d => {
                      const stat = driverDailyStats?.[d];
                      const statStr = stat && stat.trips > 0 ? ` (${stat.trips}C - ${stat.bags}B)` : '';
                      return { value: d, label: `${d}${statStr}` };
                    })}
                    value={data.transferDriver ? { value: data.transferDriver, label: data.transferDriver } : null}
                    onChange={(selected: any) => setData({...data, transferDriver: selected?.value || ''})}
                    placeholder="Chọn xe tăng bo..."
                    isClearable
                    className="text-lg font-bold"
                    styles={{
                      control: (base) => ({ ...base, padding: '8px', borderRadius: '0.75rem', borderColor: '#a5b4fc', backgroundColor: '#eef2ff' })
                    }}
                  />"""
content = content.replace(tang_bo_old, tang_bo_new)

# Add Step 8 (Lơ xe)
step8 = """
          {step === 8 && (
            <div className="space-y-4 animate-in slide-in-from-right-4">
              <div className="flex justify-center mb-6 text-emerald-500"><Users size={48} /></div>
              <h3 className="text-center font-bold text-slate-800 text-lg mb-6">Lơ Xe Phụ Trách</h3>
              <p className="text-sm text-center text-slate-500 mb-4">Hệ thống đã tự động gợi ý lơ xe dựa trên lịch sử và số lượng ({data.bags} bao).</p>
              
              <Select
                options={helpers.filter(h => !h.isBackup).map(h => ({ value: h.id, label: h.name }))}
                value={(data.helperIds || []).map(hId => {
                  const h = helpers.find(x => x.id === hId);
                  return h ? { value: h.id, label: h.name } : { value: hId, label: hId };
                })}
                isMulti
                onChange={(selected: any) => setData({...data, helperIds: selected.map((s:any) => s.value)})}
                placeholder="Chọn lơ xe (1 hoặc 2 người)..."
                className="text-lg font-bold"
                styles={{
                  control: (base) => ({ ...base, padding: '8px', borderRadius: '0.75rem', borderColor: '#6ee7b7' })
                }}
              />
            </div>
          )}
"""

content = content.replace(
    "        </div>\n        {/* Footer Actions */}",
    step8 + "\n        </div>\n        {/* Footer Actions */}"
)

with open('src/components/SimpleAddTripWizard.tsx', 'w') as f:
    f.write(content)
