const fs = require('fs');

let content = fs.readFileSync('src/pages/Trips.tsx', 'utf8');

content = content.replace(
  /<select\s+required\s+className="w-full border border-slate-300 rounded p-1.5 text-xs focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none"\s+value=\{newTrip.customerId\}\s+onChange=\{e => setNewTrip\(\{\.\.\.newTrip, customerId: e\.target\.value\}\)\}\s*>\s*<option value="">-- Chọn KH --<\/option>\s*\{customers\.map\(c => \(\s*<option key=\{c\.id\} value=\{c\.id\}>\{c\.name\}<\/option>\s*\)\)\}\s*<\/select>/g,
  `<Select
                required
                options={customers.map(c => ({ value: c.id, label: c.name }))}
                value={customers.find(c => c.id === newTrip.customerId) ? { value: newTrip.customerId, label: customers.find(c => c.id === newTrip.customerId)?.name } : null}
                onChange={(option: any) => setNewTrip({...newTrip, customerId: option?.value || ''})}
                placeholder="-- Chọn KH --"
                className="text-xs"
                styles={{
                  control: (base) => ({ ...base, minHeight: '30px', borderRadius: '0.375rem', borderColor: '#cbd5e1' }),
                  menu: (base) => ({ ...base, zIndex: 9999 })
                }}
              />`
);

content = content.replace(
  /<select value=\{editTrip.customerId \|\| ''\} onChange=\{e => setEditTrip\(\{\.\.\.editTrip, customerId: e.target.value\}\)\} className="border rounded px-1 w-32 text-\[10px\]">\s*<option value="">Chọn KH<\/option>\s*\{customers\.map\(c => <option key=\{c.id\} value=\{c.id\}>\{c.name\}<\/option>\)\}\s*<\/select>/g,
  `<Select
                           options={customers.map(c => ({ value: c.id, label: c.name }))}
                           value={customers.find(c => c.id === editTrip.customerId) ? { value: editTrip.customerId, label: customers.find(c => c.id === editTrip.customerId)?.name } : null}
                           onChange={(option: any) => setEditTrip({...editTrip, customerId: option?.value || ''})}
                           placeholder="Chọn KH"
                           className="w-48 text-[10px]"
                           menuPortalTarget={document.body}
                           menuPosition="fixed"
                           styles={{
                             control: (base) => ({ ...base, minHeight: '24px', borderRadius: '0.25rem' }),
                             menuPortal: base => ({ ...base, zIndex: 9999 })
                           }}
                         />`
);

fs.writeFileSync('src/pages/Trips.tsx', content);
console.log('Select replaced');
