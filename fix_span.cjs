const fs = require('fs');
let content = fs.readFileSync('src/pages/Customers.tsx', 'utf8');

const regex = /<td className="px-3 py-2 font-mono text-slate-700">[\s\S]*?<\/td>/;

const replacement = `<td className="px-3 py-2 font-mono text-slate-700">
                  <div className="flex items-center gap-2">
                  {editingId === c.id ? (
                    <input 
                      type="number" 
                      value={editDistance}
                      onChange={(e) => setEditDistance(e.target.value)}
                      onBlur={() => {
                        setCustomers(customers.map(cust => cust.id === c.id ? { ...cust, distanceKm: Number(editDistance) || 0 } : cust));
                        setEditingId(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          setCustomers(customers.map(cust => cust.id === c.id ? { ...cust, distanceKm: Number(editDistance) || 0 } : cust));
                          setEditingId(null);
                        }
                      }}
                      className="w-16 px-1 py-0.5 text-sm border border-indigo-300 rounded outline-none focus:ring-1 focus:ring-indigo-500"
                      autoFocus
                    />
                  ) : (
                    <span 
                      className="cursor-pointer hover:text-indigo-600 hover:underline" 
                      onClick={() => { setEditingId(c.id); setEditDistance(c.distanceKm.toString()); }}
                      title="Nhấn để sửa khoảng cách"
                    >
                      {c.distanceKm} km
                    </span>
                  )}
                    <button 
                      onClick={() => setMapModalOpen({isOpen: true, customer: c})}
                      className="p-1 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                      title="Xem bản đồ & Tuyến đường"
                    >
                      <MapIcon size={14} />
                    </button>
                  </div>
                </td>`;

content = content.replace(regex, replacement);
fs.writeFileSync('src/pages/Customers.tsx', content);
