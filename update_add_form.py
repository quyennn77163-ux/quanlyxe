import re

with open('src/pages/Trips.tsx', 'r') as f:
    content = f.read()

# 1. Update Kho hàng (Warehouse) from buttons to Select
old_warehouse_html = """<div className="col-span-2">
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Kho xuất hàng</label>
                  <div className="flex gap-2">
                    {['A', 'B', 'C'].map(kho => {
                       const currentWarehouses = newTrip.warehouse ? newTrip.warehouse.split(',').map(s=>s.trim()).filter(Boolean) : [];
                       const isSelected = currentWarehouses.includes(kho);
                       return (
                         <button
                           key={kho}
                           type="button"
                           onClick={() => {
                             let newWarehouses = [...currentWarehouses];
                             if (isSelected) {
                               newWarehouses = newWarehouses.filter(w => w !== kho);
                             } else {
                               newWarehouses.push(kho);
                             }
                             setNewTrip({...newTrip, warehouse: newWarehouses.join(', ')});
                           }}
                           className={`flex-1 rounded-xl text-xs font-bold transition-all border-2 py-1.5 shadow-sm ${
                             isSelected
                               ? (kho === 'A' ? 'bg-red-100 text-red-700 border-red-300 scale-[1.02]' :
                                  kho === 'B' ? 'bg-indigo-100 text-indigo-700 border-indigo-300 scale-[1.02]' :
                                                'bg-pink-100 text-pink-700 border-pink-300 scale-[1.02]')
                               : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'
                           }`}
                         >
                           Kho {kho}
                         </button>
                       );
                    })}
                  </div>
                </div>"""

new_warehouse_html = """<div className="col-span-2">
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Kho xuất hàng</label>
                  <Select
                    isMulti
                    options={[
                      { value: 'Kho A', label: 'Kho A' },
                      { value: 'Kho B', label: 'Kho B' },
                      { value: 'Kho C', label: 'Kho C' },
                      { value: 'Kho Tân Phú', label: 'Kho Tân Phú' },
                      { value: 'Kho Quận 9', label: 'Kho Quận 9' }
                    ]}
                    value={newTrip.warehouse ? newTrip.warehouse.split(', ').map(k => ({ value: k, label: k })) : []}
                    onChange={(selected: any) => setNewTrip({...newTrip, warehouse: selected.map((s:any) => s.value).join(', ')})}
                    placeholder="Chọn kho..."
                    className="text-xs"
                    menuPortalTarget={document.body}
                    styles={{
                      control: (base, state) => ({ 
                        ...base, 
                        minHeight: '42px', 
                        borderRadius: '0.75rem',
                        borderWidth: '2px',
                        borderColor: state.isFocused ? '#3b82f6' : '#e2e8f0',
                        boxShadow: state.isFocused ? '0 0 0 4px rgba(59, 130, 246, 0.2)' : 'none',
                        transition: 'all 0.2s ease',
                        '&:hover': {
                          borderColor: state.isFocused ? '#3b82f6' : '#cbd5e1'
                        }
                      }),
                      menuPortal: base => ({ ...base, zIndex: 9999 }),
                      menu: base => ({ ...base, borderRadius: '0.75rem', overflow: 'hidden', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)' })
                    }}
                  />
                </div>"""
content = content.replace(old_warehouse_html, new_warehouse_html)


# 2. Update Tăng bo
old_transfer_html = """<select value={newTrip.transferDriver || ''} onChange={e => setNewTrip({...newTrip, transferDriver: e.target.value})} className="border-2 border-orange-200 rounded-xl px-3 py-2 flex-1 text-sm font-medium text-slate-700 outline-none focus:ring-4 focus:ring-orange-500/20 focus:border-orange-500 transition-all bg-white hover:border-orange-300">
                    <option value="">-- Chọn tài xế TB --</option>
                    <optgroup label="Tài xế nội bộ">
                      <option value="Thắng">{getDriverLabel("Thắng")}</option>
                      <option value="Sương">{getDriverLabel("Sương")}</option>
                      <option value="Thuận">{getDriverLabel("Thuận")}</option>
                      <option value="Tình">{getDriverLabel("Tình")}</option>
                      <option value="Hưng">{getDriverLabel("Hưng")}</option>
                      <option value="Tường">{getDriverLabel("Tường")}</option>
                      <option value="Thu">{getDriverLabel("Thu")}</option>
                    </optgroup>
                    <optgroup label="Khác">
                      <option value="Khách">{getDriverLabel("Khách")}</option>
                      <option value="Chưa xếp xe">Chưa xếp xe</option>
                    </optgroup>
                  </select>"""
new_transfer_html = """<Select
                    options={[
                      { label: 'Tài xế nội bộ', options: ["Thắng", "Sương", "Thuận", "Tình", "Hưng", "Tường", "Thu"].map(d => ({ value: d, label: getDriverLabel(d) })) },
                      { label: 'Khác', options: [{ value: 'Khách', label: getDriverLabel('Khách') }, { value: 'Chưa xếp xe', label: 'Chưa xếp xe' }] }
                    ]}
                    value={newTrip.transferDriver ? { value: newTrip.transferDriver, label: newTrip.transferDriver } : null}
                    onChange={(selected: any) => setNewTrip({...newTrip, transferDriver: selected?.value || ''})}
                    placeholder="Chọn xe tăng bo..."
                    isClearable
                    className="flex-1 text-xs"
                    menuPortalTarget={document.body}
                    styles={{
                      control: (base, state) => ({
                        ...base,
                        minHeight: '42px',
                        borderRadius: '0.75rem',
                        borderWidth: '2px',
                        borderColor: state.isFocused ? '#f97316' : '#fed7aa',
                        boxShadow: state.isFocused ? '0 0 0 4px rgba(249, 115, 22, 0.2)' : 'none',
                        transition: 'all 0.2s ease',
                        '&:hover': {
                          borderColor: state.isFocused ? '#f97316' : '#fdba74'
                        }
                      }),
                      menuPortal: base => ({ ...base, zIndex: 9999 }),
                      menu: base => ({ ...base, borderRadius: '0.75rem', overflow: 'hidden' })
                    }}
                  />"""
content = content.replace(old_transfer_html, new_transfer_html)


with open('src/pages/Trips.tsx', 'w') as f:
    f.write(content)

