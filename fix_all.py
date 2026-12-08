with open('src/components/SimpleAddTripWizard.tsx', 'r') as f:
    content = f.read()

import re

# Fix step 3 Kho
step3_regex = r'\{step === 3 && \(\s*<div className="space-y-4 animate-in slide-in-from-right-4">.*?</div>\s*\)\}'
step3_new = """{step === 3 && (
            <div className="space-y-4 animate-in slide-in-from-right-4">
              <div className="flex justify-center mb-6 text-amber-500"><Warehouse size={48} /></div>
              <h3 className="text-center font-bold text-slate-800 text-lg mb-4">Kho Xuất / Nhập (Tùy chọn)</h3>
              <div className="mt-4">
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
                    control: (base) => ({ ...base, padding: '8px', borderRadius: '0.75rem', borderColor: '#cbd5e1' }),
                    menu: (base) => ({ ...base, zIndex: 9999, borderRadius: '0.75rem', overflow: 'hidden' }),
                    option: (base, state) => ({ ...base, padding: '12px', backgroundColor: state.isFocused ? '#f1f5f9' : 'white', color: '#334155' })
                  }}
                />
              </div>
            </div>
          )}"""

content = re.sub(step3_regex, step3_new, content, flags=re.DOTALL)

with open('src/components/SimpleAddTripWizard.tsx', 'w') as f:
    f.write(content)
