const fs = require('fs');
let code = fs.readFileSync('src/pages/Trips.tsx', 'utf8');

// 1. Add "Ghi chú" to table headers
const oldThead = `<thead className="bg-slate-100 sticky top-0 border-b border-slate-200 hidden md:table-header-group">
              <tr>
                <th className="px-3 py-2 font-semibold text-slate-500 w-24">Ngày</th>
                <th className="px-3 py-2 font-semibold text-slate-500 w-32">Tài xế</th>
                <th className="px-3 py-2 font-semibold text-slate-500 w-16">Chuyến</th>
                <th className="px-3 py-2 font-semibold text-slate-500">Khách hàng</th>
                <th className="px-3 py-2 font-semibold text-slate-500 w-16">Kho</th>
                <th className="px-3 py-2 font-semibold text-slate-500 text-right w-20">Số bao</th>
                <th className="px-3 py-2 font-semibold text-slate-500 text-right w-20">Số KM</th>
                <th className="px-3 py-2 font-semibold text-slate-500 w-24">Lơ xe</th>
                <th className="px-3 py-2 font-semibold text-slate-500 text-right w-16"></th>
              </tr>
            </thead>`;
            
const newThead = `<thead className="bg-slate-100 sticky top-0 border-b border-slate-200 hidden md:table-header-group z-10">
              <tr>
                <th className="px-3 py-2 font-semibold text-slate-500 w-24">Ngày</th>
                <th className="px-3 py-2 font-semibold text-slate-500 w-32">Tài xế</th>
                <th className="px-3 py-2 font-semibold text-slate-500 w-16">Chuyến</th>
                <th className="px-3 py-2 font-semibold text-slate-500 min-w-[150px]">Khách hàng</th>
                <th className="px-3 py-2 font-semibold text-slate-500 w-16">Kho</th>
                <th className="px-3 py-2 font-semibold text-slate-500 w-32">Ghi chú</th>
                <th className="px-3 py-2 font-semibold text-slate-500 text-right w-20">Số bao</th>
                <th className="px-3 py-2 font-semibold text-slate-500 text-right w-20">Số KM</th>
                <th className="px-3 py-2 font-semibold text-slate-500 w-24">Lơ xe</th>
                <th className="px-3 py-2 font-semibold text-slate-500 text-right w-16"></th>
              </tr>
            </thead>`;

code = code.replace(oldThead, newThead);

// 2. Add Ghi chú column to the table body
const oldTdKho = `                    <td className="px-0 py-2 md:px-3 md:py-2 text-slate-600 block flex justify-between items-center border-b border-slate-100 md:border-0 md:table-cell group cursor-pointer" onClick={() => { if(!editingId) { setEditingId(t.id); setEditTrip(t); } }}><span className="md:hidden font-bold uppercase text-[10px] text-slate-400">Kho</span>
                      <div className="flex gap-1">
                        {editingId === t.id ? (
                          <input type="text" value={editTrip.warehouse || ''} onChange={e => setEditTrip({...editTrip, warehouse: e.target.value.toUpperCase()})} placeholder="A, B..." className="border rounded px-1 w-16 text-[10px] uppercase" />
                        ) : (
                          t.warehouse && t.warehouse.split(',').map(w => w.trim()).filter(Boolean).map((w, i) => {
                            let colorClass = 'bg-slate-100 text-slate-600 border-slate-200';
                            if (w === 'A') colorClass = 'bg-red-50 text-red-600 border-red-200';
                            if (w === 'B') colorClass = 'bg-indigo-50 text-indigo-600 border-indigo-200';
                            if (w === 'C') colorClass = 'bg-pink-50 text-pink-600 border-pink-200';
                            return (
                              <span key={i} className={\`px-1.5 py-0.5 rounded text-[10px] font-bold border \${colorClass}\`}>
                                {w}
                              </span>
                            );
                          })
                        )}
                        {!editingId && (!t.warehouse || t.warehouse.trim() === '') && <span className="text-slate-300 italic text-[10px] group-hover:text-primary-400">--- <span className="hidden group-hover:inline">✎</span></span>}
                      </div>
                    </td>`;

const newTdKhoAndNote = `                    <td className="px-0 py-2 md:px-3 md:py-2 text-slate-600 block flex justify-between items-center border-b border-slate-100 md:border-0 md:table-cell group cursor-pointer" onClick={() => { if(!editingId) { setEditingId(t.id); setEditTrip(t); } }}><span className="md:hidden font-bold uppercase text-[10px] text-slate-400">Kho</span>
                      <div className="flex gap-1">
                        {editingId === t.id ? (
                          <input type="text" value={editTrip.warehouse || ''} onChange={e => setEditTrip({...editTrip, warehouse: e.target.value.toUpperCase()})} placeholder="A, B..." className="border rounded px-1 w-16 text-[10px] uppercase" />
                        ) : (
                          t.warehouse && t.warehouse.split(',').map(w => w.trim()).filter(Boolean).map((w, i) => {
                            let colorClass = 'bg-slate-100 text-slate-600 border-slate-200';
                            if (w === 'A') colorClass = 'bg-red-50 text-red-600 border-red-200';
                            if (w === 'B') colorClass = 'bg-indigo-50 text-indigo-600 border-indigo-200';
                            if (w === 'C') colorClass = 'bg-pink-50 text-pink-600 border-pink-200';
                            return (
                              <span key={i} className={\`px-1.5 py-0.5 rounded text-[10px] font-bold border \${colorClass}\`}>
                                {w}
                              </span>
                            );
                          })
                        )}
                        {!editingId && (!t.warehouse || t.warehouse.trim() === '') && <span className="text-slate-300 italic text-[10px] group-hover:text-primary-400">--- <span className="hidden group-hover:inline">✎</span></span>}
                      </div>
                    </td>
                    <td className="px-0 py-2 md:px-3 md:py-2 text-slate-600 block flex justify-between items-center border-b border-slate-100 md:border-0 md:table-cell group cursor-pointer" onClick={() => { if(!editingId) { setEditingId(t.id); setEditTrip(t); } }}><span className="md:hidden font-bold uppercase text-[10px] text-slate-400">Ghi chú</span>
                      {editingId === t.id ? (
                        <input type="text" value={editTrip.note || ''} onChange={e => setEditTrip({...editTrip, note: e.target.value})} placeholder="Ghi chú nhanh..." className="border border-yellow-400 bg-yellow-50 rounded px-1 w-full text-[10px] outline-none" autoFocus />
                      ) : (
                        t.note ? (
                          <span className="inline-block px-1.5 py-0.5 bg-yellow-100 text-yellow-800 border border-yellow-300 rounded text-[10px] font-medium max-w-[150px] truncate" title={t.note}>
                            {t.note}
                          </span>
                        ) : (
                          <span className="text-slate-300 italic text-[10px] group-hover:text-primary-400">--- <span className="hidden group-hover:inline">Thêm ghi chú ✎</span></span>
                        )
                      )}
                    </td>`;

if (code.includes(oldTdKho)) {
    code = code.replace(oldTdKho, newTdKhoAndNote);
} else {
    // Attempt fallback if oldTdKho mismatch
    console.log("Could not find exact Kho td to replace.");
}

code = code.replace(/\\`/g, '`');
code = code.replace(/\\\$/g, '$');
fs.writeFileSync('src/pages/Trips.tsx', code);
console.log('done updating Trips notes');
