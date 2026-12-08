const fs = require('fs');
let code = fs.readFileSync('src/pages/Trips.tsx', 'utf8');

const oldThead = `<th className="px-3 py-2 font-semibold text-slate-500 min-w-[150px]">Khách hàng</th>
                <th className="px-3 py-2 font-semibold text-slate-500 w-16">Kho</th>`;

const newThead = `<th className="px-3 py-2 font-semibold text-slate-500 min-w-[150px]">Khách hàng</th>
                <th className="px-3 py-2 font-semibold text-slate-500 w-24">Tăng bo</th>
                <th className="px-3 py-2 font-semibold text-slate-500 w-16">Kho</th>`;

code = code.replace(oldThead, newThead);

const oldTd = `{!editingId && t.note && <div className="text-[10px] text-red-500 font-bold mt-0.5">⚠️ {t.note}</div>}</div></td>
                    <td className="px-0 py-2 md:px-3 md:py-2 cursor-pointer group block flex justify-between items-center border-b border-slate-100 md:border-0 md:table-cell" onClick={() => { if(editingId !== t.id) { setEditingId(t.id); setEditTrip(t); } }}>
                      <span className="md:hidden font-bold uppercase text-[10px] text-slate-400">Kho</span>`;

const newTd = `{!editingId && t.note && <div className="text-[10px] text-red-500 font-bold mt-0.5">⚠️ {t.note}</div>}</div></td>
                    <td className="px-0 py-2 md:px-3 md:py-2 cursor-pointer group block flex justify-between items-center border-b border-slate-100 md:border-0 md:table-cell" onClick={() => { if(editingId !== t.id) { setEditingId(t.id); setEditTrip(t); } }}>
                      <span className="md:hidden font-bold uppercase text-[10px] text-slate-400">Tăng bo</span>
                      <div className="text-right md:text-left">
                        {editingId === t.id ? (
                          <div className="flex flex-col gap-1 items-end md:items-start" onClick={e => e.stopPropagation()}>
                            <label className="flex items-center gap-1 text-[10px] cursor-pointer font-bold text-slate-600">
                              <input type="checkbox" checked={editTrip.isTransfer || false} onChange={e => setEditTrip({...editTrip, isTransfer: e.target.checked})} className="accent-orange-500" />
                              Tăng bo
                            </label>
                            {editTrip.isTransfer && (
                              <input type="text" value={editTrip.transferDriver || ''} onChange={e => setEditTrip({...editTrip, transferDriver: e.target.value})} placeholder="Tài xế TB..." className="border rounded px-1.5 py-0.5 w-20 text-[10px]" autoFocus />
                            )}
                          </div>
                        ) : (
                          t.isTransfer ? (
                            <div className="flex flex-col">
                              <span className="text-[10px] font-bold text-orange-600 bg-orange-100 border border-orange-200 px-1 py-0.5 rounded w-fit">Tăng bo</span>
                              {t.transferDriver && <span className="text-[10px] text-slate-700 font-bold mt-0.5">Tài xế: {t.transferDriver}</span>}
                            </div>
                          ) : (
                            <span className="text-slate-300 italic text-[10px] group-hover:text-primary-400">---</span>
                          )
                        )}
                      </div>
                    </td>
                    <td className="px-0 py-2 md:px-3 md:py-2 cursor-pointer group block flex justify-between items-center border-b border-slate-100 md:border-0 md:table-cell" onClick={() => { if(editingId !== t.id) { setEditingId(t.id); setEditTrip(t); } }}>
                      <span className="md:hidden font-bold uppercase text-[10px] text-slate-400">Kho</span>`;

code = code.replace(oldTd, newTd);
fs.writeFileSync('src/pages/Trips.tsx', code);
console.log('done tangbo table edit');
