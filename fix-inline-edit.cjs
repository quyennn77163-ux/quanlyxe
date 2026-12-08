const fs = require('fs');
let code = fs.readFileSync('src/pages/Trips.tsx', 'utf8');

const oldInlineEdit = `                      <div className="text-right md:text-left flex flex-wrap gap-1 justify-end md:justify-start">
                        {editingId === t.id ? (
                          <input type="text" value={editTrip.warehouse || ''} onChange={e => setEditTrip({...editTrip, warehouse: e.target.value.toUpperCase()})} className="border rounded px-1 w-16 text-[10px] uppercase" placeholder="A, B..." />
                        ) : (
                          t.warehouse?.split(/[,\\s]+/).filter(Boolean).map((w, i) => {
                            const colorClass = 
                              w === 'A' ? 'bg-blue-100 text-blue-700 border-blue-200' :
                              w === 'B' ? 'bg-orange-100 text-orange-700 border-orange-200' :
                              w === 'C' ? 'bg-purple-100 text-purple-700 border-purple-200' :
                              'bg-slate-100 text-slate-700 border-slate-200';
                            return (
                              <span key={i} className={\`px-1.5 py-0.5 rounded text-[9px] font-bold border \${colorClass}\`}>
                                {w}
                              </span>
                            );
                          })
                        )}
                        {!editingId && (!t.warehouse || t.warehouse.trim() === '') && <span className="text-slate-300 italic text-[10px] group-hover:text-primary-400">--- <span className="hidden group-hover:inline">✎</span></span>}
                      </div>`;

const newInlineEdit = `                      <div className="text-right md:text-left flex flex-wrap gap-1 justify-end md:justify-start">
                        {editingId === t.id ? (
                          <div className="flex gap-1">
                            {['A', 'B', 'C'].map(kho => {
                              const current = editTrip.warehouse ? editTrip.warehouse.split(',').map(s=>s.trim()).filter(Boolean) : [];
                              const isSel = current.includes(kho);
                              return (
                                <button
                                  key={kho}
                                  type="button"
                                  onClick={() => {
                                    let next = [...current];
                                    if (isSel) next = next.filter(w => w !== kho);
                                    else next.push(kho);
                                    setEditTrip({...editTrip, warehouse: next.join(', ')});
                                  }}
                                  className={\`px-1.5 py-0.5 rounded text-[9px] font-bold border \${
                                    isSel 
                                      ? (kho === 'A' ? 'bg-red-100 text-red-700 border-red-300' :
                                         kho === 'B' ? 'bg-indigo-100 text-indigo-700 border-indigo-300' :
                                                       'bg-pink-100 text-pink-700 border-pink-300')
                                      : 'bg-white text-slate-400 border-slate-200 hover:bg-slate-50'
                                  }\`}
                                >
                                  {kho}
                                </button>
                              )
                            })}
                          </div>
                        ) : (
                          t.warehouse?.split(/[,\\s]+/).filter(Boolean).map((w, i) => {
                            const kw = w.trim();
                            const colorClass = 
                              kw === 'A' ? 'bg-red-100 text-red-700 border-red-200' :
                              kw === 'B' ? 'bg-indigo-100 text-indigo-700 border-indigo-200' :
                              kw === 'C' ? 'bg-pink-100 text-pink-700 border-pink-200' :
                              'bg-slate-100 text-slate-700 border-slate-200';
                            return (
                              <span key={i} className={\`px-1.5 py-0.5 rounded text-[9px] font-bold border \${colorClass}\`}>
                                {kw}
                              </span>
                            );
                          })
                        )}
                        {!editingId && (!t.warehouse || t.warehouse.trim() === '') && <span className="text-slate-300 italic text-[10px] group-hover:text-primary-400">--- <span className="hidden group-hover:inline">✎</span></span>}
                      </div>`;

code = code.replace(oldInlineEdit, newInlineEdit);
fs.writeFileSync('src/pages/Trips.tsx', code);
console.log('Done inline edit');
