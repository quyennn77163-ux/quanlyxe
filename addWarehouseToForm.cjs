const fs = require('fs');

let content = fs.readFileSync('src/pages/Trips.tsx', 'utf8');

const khElement = `            <div className="col-span-2 md:col-span-6">
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Khách hàng</label>
              <Select
                required
                options={customers.map(c => ({ value: c.id, label: c.name }))}
                value={customers.find(c => c.id === newTrip.customerId) ? { value: newTrip.customerId, label: customers.find(c => c.id === newTrip.customerId)?.name } : null}
                onChange={(option: any) => setNewTrip({...newTrip, customerId: option?.value || ''})}
                placeholder="-- Chọn KH --"
                className="text-sm"
              />
            </div>`;

const newKhElement = khElement + `
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Kho</label>
              <input 
                type="text" 
                placeholder="A, B, C..."
                className="w-full border border-slate-300 rounded p-1.5 text-xs focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none uppercase"
                value={newTrip.warehouse || ''}
                onChange={e => setNewTrip({...newTrip, warehouse: e.target.value.toUpperCase()})}
              />
            </div>`;

content = content.replace(khElement, newKhElement);

fs.writeFileSync('src/pages/Trips.tsx', content);
console.log('Form updated');
