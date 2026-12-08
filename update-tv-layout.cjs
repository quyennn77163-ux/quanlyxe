const fs = require('fs');
let code = fs.readFileSync('src/pages/TVTracking.tsx', 'utf8');

const oldLayout = `      {/* Main Content */}
      <div className="flex-1 overflow-auto p-6 bg-slate-900">
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {sortedDrivers.length === 0 && (
             <div className="col-span-full flex flex-col items-center justify-center p-20 text-slate-500">
                <Truck size={64} className="opacity-20 mb-4" />
                <p className="text-2xl font-bold">Hôm nay chưa có chuyến xe nào</p>
             </div>
          )}
          {sortedDrivers.map(driver => (
            <div key={driver} className="bg-slate-800/50 border border-slate-700 rounded-2xl overflow-hidden shadow-xl backdrop-blur-sm flex flex-col">
              <div className="bg-slate-800 p-4 border-b border-slate-700 flex justify-between items-center">
                <h2 className="text-2xl font-black text-white flex items-center gap-3">
                  <div className="bg-slate-700 p-2 rounded-lg">
                    <Users size={24} className={driver === 'Chưa xếp xe' ? 'text-rose-400' : 'text-sky-400'} />
                  </div>
                  {driver}
                </h2>
                <div className="bg-slate-700 px-3 py-1 rounded-lg text-slate-300 font-bold text-sm">
                  {tripsByDriver[driver].length} chuyến
                </div>
              </div>
              
              <div className="p-4 flex flex-col gap-3">
                {tripsByDriver[driver].sort((a,b) => a.tripNumber - b.tripNumber).map(trip => {
                  
                  let customerName = trip.customerName || 'Chưa chọn KH';
                  if (trip.customerId) {
                    const found = customers.find(c => c.id === trip.customerId);
                    if (found) customerName = found.name;
                  }

                  const tripHelpers = (trip.helperIds || []).map(id => {
                    const h = helpers.find(x => x.id === id);
                    return h ? h.name : '';
                  }).filter(Boolean);

                  return (
                    <div key={trip.id} className="bg-slate-800 border border-slate-700 rounded-xl p-4 flex gap-4 items-center hover:bg-slate-750 transition-colors">
                      {/* Trip Badge */}
                      <div className={\`flex-shrink-0 w-16 h-16 rounded-xl flex items-center justify-center text-2xl font-black shadow-inner \${
                        trip.tripNumber === 1 ? 'bg-blue-900/50 text-blue-400 border border-blue-700/50' :
                        trip.tripNumber === 2 ? 'bg-emerald-900/50 text-emerald-400 border border-emerald-700/50' :
                        trip.tripNumber === 3 ? 'bg-amber-900/50 text-amber-400 border border-amber-700/50' :
                        'bg-purple-900/50 text-purple-400 border border-purple-700/50'
                      }\`}>
                        C{trip.tripNumber}
                      </div>
                      
                      {/* Details */}
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-start mb-2">
                          <h3 className="text-xl font-bold text-white truncate max-w-[70%]">
                            {customerName}
                          </h3>
                          <div className="flex items-center gap-1.5 text-lg font-mono font-bold text-emerald-400 bg-emerald-900/30 px-3 py-1 rounded-lg border border-emerald-800/50">
                            <Package size={18} />
                            {trip.bags} <span className="text-xs text-emerald-500 font-sans">bao</span>
                          </div>
                        </div>
                        
                        <div className="flex flex-wrap items-center gap-3">
                          {trip.warehouse && (
                            <div className="flex gap-1.5">
                              {trip.warehouse.split(',').map(w => w.trim()).filter(Boolean).map((w, idx) => (
                                <span key={idx} className={\`px-2.5 py-1 rounded-md text-xs font-bold border \${
                                  w === 'A' ? 'bg-red-900/40 text-red-400 border-red-800' :
                                  w === 'B' ? 'bg-indigo-900/40 text-indigo-400 border-indigo-800' :
                                  w === 'C' ? 'bg-pink-900/40 text-pink-400 border-pink-800' :
                                  'bg-slate-800 text-slate-300 border-slate-700'
                                }\`}>
                                  Kho {w}
                                </span>
                              ))}
                            </div>
                          )}
                          
                          {tripHelpers.length > 0 && (
                            <div className="flex items-center gap-1.5 text-sm text-slate-300 bg-slate-900/50 px-2.5 py-1 rounded-md border border-slate-700/50">
                              <Users size={14} className="text-slate-500" />
                              Lơ: <span className="font-medium text-white">{tripHelpers.join(', ')}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      </div>`;

const newLayout = `      {/* Main Content */}
      <div className="flex-1 overflow-auto p-4 bg-slate-900">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4">
          {sortedDrivers.length === 0 && (
             <div className="col-span-full flex flex-col items-center justify-center p-20 text-slate-500">
                <Truck size={64} className="opacity-20 mb-4" />
                <p className="text-2xl font-bold">Hôm nay chưa có chuyến xe nào</p>
             </div>
          )}
          {sortedDrivers.map(driver => (
            <div key={driver} className="bg-slate-800/50 border border-slate-700 rounded-xl overflow-hidden shadow-xl backdrop-blur-sm flex flex-col">
              <div className="bg-slate-800 p-2.5 border-b border-slate-700 flex justify-between items-center">
                <h2 className="text-lg font-black text-white flex items-center gap-2 truncate">
                  <div className="bg-slate-700 p-1.5 rounded-lg shrink-0">
                    <Users size={16} className={driver === 'Chưa xếp xe' ? 'text-rose-400' : 'text-sky-400'} />
                  </div>
                  <span className="truncate">{driver}</span>
                </h2>
                <div className="bg-slate-700 px-2 py-0.5 rounded text-slate-300 font-bold text-xs shrink-0">
                  {tripsByDriver[driver].length} chuyến
                </div>
              </div>
              
              <div className="p-2.5 flex flex-col gap-2">
                {tripsByDriver[driver].sort((a,b) => a.tripNumber - b.tripNumber).map(trip => {
                  
                  let customerName = trip.customerName || 'Chưa chọn KH';
                  if (trip.customerId) {
                    const found = customers.find(c => c.id === trip.customerId);
                    if (found) customerName = found.name;
                  }

                  const tripHelpers = (trip.helperIds || []).map(id => {
                    const h = helpers.find(x => x.id === id);
                    return h ? h.name : '';
                  }).filter(Boolean);

                  return (
                    <div key={trip.id} className="bg-slate-800 border border-slate-700 rounded-lg p-2.5 flex gap-3 items-center hover:bg-slate-750 transition-colors">
                      {/* Trip Badge */}
                      <div className={\`flex-shrink-0 w-10 h-10 rounded-lg flex items-center justify-center text-lg font-black shadow-inner \${
                        trip.tripNumber === 1 ? 'bg-blue-900/50 text-blue-400 border border-blue-700/50' :
                        trip.tripNumber === 2 ? 'bg-emerald-900/50 text-emerald-400 border border-emerald-700/50' :
                        trip.tripNumber === 3 ? 'bg-amber-900/50 text-amber-400 border border-amber-700/50' :
                        'bg-purple-900/50 text-purple-400 border border-purple-700/50'
                      }\`}>
                        C{trip.tripNumber}
                      </div>
                      
                      {/* Details */}
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-start mb-1.5">
                          <h3 className="text-sm font-bold text-white truncate pr-2">
                            {customerName}
                          </h3>
                          <div className="flex items-center gap-1 text-sm font-mono font-bold text-emerald-400 bg-emerald-900/30 px-1.5 py-0.5 rounded border border-emerald-800/50 shrink-0">
                            <Package size={12} />
                            {trip.bags}
                          </div>
                        </div>
                        
                        <div className="flex flex-wrap items-center gap-1.5">
                          {trip.warehouse && (
                            <div className="flex gap-1">
                              {trip.warehouse.split(',').map(w => w.trim()).filter(Boolean).map((w, idx) => (
                                <span key={idx} className={\`px-1.5 py-0.5 rounded text-[10px] font-bold border \${
                                  w === 'A' ? 'bg-red-900/40 text-red-400 border-red-800' :
                                  w === 'B' ? 'bg-indigo-900/40 text-indigo-400 border-indigo-800' :
                                  w === 'C' ? 'bg-pink-900/40 text-pink-400 border-pink-800' :
                                  'bg-slate-800 text-slate-300 border-slate-700'
                                }\`}>
                                  Kho {w}
                                </span>
                              ))}
                            </div>
                          )}
                          
                          {tripHelpers.length > 0 && (
                            <div className="flex items-center gap-1 text-[10px] text-slate-300 bg-slate-900/50 px-1.5 py-0.5 rounded border border-slate-700/50">
                              <Users size={10} className="text-slate-500" />
                              <span className="font-medium text-white truncate max-w-[100px]">{tripHelpers.join(', ')}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      </div>`;

code = code.replace(oldLayout, newLayout);
fs.writeFileSync('src/pages/TVTracking.tsx', code);
console.log('Done resize TVTracking');
