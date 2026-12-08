const fs = require('fs');

let content = fs.readFileSync('src/pages/Trips.tsx', 'utf8');

const driverOptions = `
              <option value="">Chọn tài xế</option>
              <optgroup label="Tài xế nội bộ">
                <option value="Thắng">Thắng</option>
                <option value="Sương">Sương</option>
                <option value="Thuận">Thuận</option>
                <option value="Tình">Tình</option>
                <option value="Hưng">Hưng</option>
                <option value="Tường">Tường</option>
              </optgroup>
              <optgroup label="Khác">
                <option value="Khách">Khách</option>
                <option value="Chưa xếp xe">Chưa xếp xe</option>
              </optgroup>
`;

content = content.replace(
  /<input\s+type="text"\s+required\s+className="w-full border border-slate-300 rounded p-1.5 text-xs focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none"\s+value=\{newTrip.driver\}\s+onChange=\{e => setNewTrip\(\{\.\.\.newTrip, driver: e\.target\.value\}\)\}\s+placeholder="Nhập tên tài xế"\s+\/>/g,
  `<select required className="w-full border border-slate-300 rounded p-1.5 text-xs focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none" value={newTrip.driver} onChange={e => setNewTrip({...newTrip, driver: e.target.value})}>${driverOptions}</select>`
);

content = content.replace(
  /\{editingId === t\.id \? <input type="text" value=\{editTrip\.driver \|\| ''\} onChange=\{e => setEditTrip\(\{\.\.\.editTrip, driver: e\.target\.value\}\)\} className="border rounded px-1 w-20 text-\[10px\]" \/> : t\.driver\}/g,
  `{editingId === t.id ? <select value={editTrip.driver || ''} onChange={e => setEditTrip({...editTrip, driver: e.target.value})} className="border rounded px-1 w-24 text-[10px]">${driverOptions}</select> : t.driver === 'Khách' ? <span className="text-rose-600 font-bold">Khách</span> : t.driver === 'Chưa xếp xe' ? <span className="text-slate-400 italic">Chưa xếp xe</span> : t.driver}`
);

fs.writeFileSync('src/pages/Trips.tsx', content);
