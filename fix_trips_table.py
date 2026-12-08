import re

with open('src/pages/Trips.tsx', 'r') as f:
    content = f.read()

# 1. Warehouse
old_warehouse = """<input type="text" value={editTrip.warehouse || ''} onChange={e => setEditTrip({...editTrip, warehouse: e.target.value.toUpperCase()})} className="border rounded px-1 w-16 text-[10px] uppercase" placeholder="A, B..." />"""
new_warehouse = """<Select
  isMulti
  options={[
    { value: 'Kho A', label: 'Kho A' },
    { value: 'Kho B', label: 'Kho B' },
    { value: 'Kho C', label: 'Kho C' },
    { value: 'Kho Tân Phú', label: 'Kho Tân Phú' },
    { value: 'Kho Quận 9', label: 'Kho Quận 9' }
  ]}
  value={editTrip.warehouse ? editTrip.warehouse.split(', ').map(k => ({ value: k, label: k })) : []}
  onChange={(selected: any) => setEditTrip({...editTrip, warehouse: selected.map((s:any) => s.value).join(', ')})}
  placeholder="Chọn kho"
  menuPortalTarget={document.body}
  styles={{
    control: (base) => ({ ...base, minHeight: '24px', borderRadius: '0.25rem' }),
    menuPortal: base => ({ ...base, zIndex: 9999 })
  }}
  className="w-32 text-[10px]"
/>"""
content = content.replace(old_warehouse, new_warehouse)

# 2. TripNumber
old_trip = """<input type="number" value={editTrip.tripNumber || ''} onChange={e => setEditTrip({...editTrip, tripNumber: Number(e.target.value)})} className="border rounded px-1 w-12 text-[10px]" />"""
new_trip = """<Select
  options={[1, 2, 3, 4, 5, 6, 7].map(num => ({ value: num, label: `Chuyến ${num}` }))}
  value={editTrip.tripNumber ? { value: editTrip.tripNumber, label: `Chuyến ${editTrip.tripNumber}` } : null}
  onChange={(selected: any) => setEditTrip({...editTrip, tripNumber: selected.value})}
  placeholder="Chọn"
  menuPortalTarget={document.body}
  styles={{
    control: (base) => ({ ...base, minHeight: '24px', borderRadius: '0.25rem' }),
    menuPortal: base => ({ ...base, zIndex: 9999 })
  }}
  className="w-24 text-[10px]"
/>"""
content = content.replace(old_trip, new_trip)

# 3. TransferDriver
old_transfer = """<select value={editTrip.transferDriver || ''} onChange={e => setEditTrip({...editTrip, transferDriver: e.target.value})} className="border rounded px-1.5 py-0.5 w-24 text-[10px]" autoFocus>                                <option value="">- Chọn TB -</option>                                <optgroup label="Tài xế nội bộ">                                  <option value="Thắng">{getDriverLabel("Thắng")}</option>                                  <option value="Sương">{getDriverLabel("Sương")}</option>                                  <option value="Thuận">{getDriverLabel("Thuận")}</option>                                  <option value="Tình">{getDriverLabel("Tình")}</option>                                  <option value="Hưng">{getDriverLabel("Hưng")}</option>                                  <option value="Tường">{getDriverLabel("Tường")}</option>                                  <option value="Thu">{getDriverLabel("Thu")}</option>                                </optgroup>                                <optgroup label="Khác">                                  <option value="Khách">{getDriverLabel("Khách")}</option>                                  <option value="Chưa xếp xe">Chưa xếp xe</option>                                </optgroup>                              </select>"""
new_transfer = """<Select
  options={[
    { label: 'Tài xế nội bộ', options: ["Thắng", "Sương", "Thuận", "Tình", "Hưng", "Tường", "Thu"].map(d => ({ value: d, label: getDriverLabel(d) })) },
    { label: 'Khác', options: [{ value: 'Khách', label: getDriverLabel('Khách') }, { value: 'Chưa xếp xe', label: 'Chưa xếp xe' }] }
  ]}
  value={editTrip.transferDriver ? { value: editTrip.transferDriver, label: editTrip.transferDriver } : null}
  onChange={(selected: any) => setEditTrip({...editTrip, transferDriver: selected?.value || ''})}
  placeholder="Chọn xe..."
  isClearable
  menuPortalTarget={document.body}
  styles={{
    control: (base) => ({ ...base, minHeight: '24px', borderRadius: '0.25rem' }),
    menuPortal: base => ({ ...base, zIndex: 9999 })
  }}
  className="w-32 text-[10px]"
/>"""
# Because it spans multiple lines, we'll use regex or simplify the replacement
content = re.sub(r'<select value=\{editTrip.transferDriver \|\| \'\'\}.*?</select>', new_transfer, content, flags=re.DOTALL)


# 4. HelperIds
old_helper = """<select multiple value={editTrip.helperIds || []} onChange={e => setEditTrip({...editTrip, helperIds: Array.from(e.target.selectedOptions, option => option.value)})} className="border rounded px-1 w-24 text-[10px] h-12">                           {helpers.map(h => <option key={h.id} value={h.id}>{h.name}</option>)}                        </select>"""
new_helper = """<Select
  isMulti
  options={helpers.map(h => ({ value: h.id, label: h.name }))}
  value={(editTrip.helperIds || []).map(hId => {
    const h = helpers.find(x => x.id === hId);
    return h ? { value: h.id, label: h.name } : { value: hId, label: hId };
  })}
  onChange={(selected: any) => setEditTrip({...editTrip, helperIds: selected.map((s:any) => s.value)})}
  placeholder="Lơ xe..."
  menuPortalTarget={document.body}
  styles={{
    control: (base) => ({ ...base, minHeight: '24px', borderRadius: '0.25rem' }),
    menuPortal: base => ({ ...base, zIndex: 9999 })
  }}
  className="w-40 text-[10px]"
/>"""
content = content.replace(old_helper, new_helper)

with open('src/pages/Trips.tsx', 'w') as f:
    f.write(content)
