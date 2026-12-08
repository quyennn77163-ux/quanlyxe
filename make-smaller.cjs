const fs = require('fs');
let code = fs.readFileSync('src/pages/TVTracking.tsx', 'utf8');

const oldHeader = `              <div className="bg-slate-800 p-4 border-b border-slate-700 flex justify-between items-center">
                <h2 className="text-2xl font-black text-white flex items-center gap-3 truncate">
                  <div className="bg-slate-700 p-2 rounded-lg shrink-0">
                    <Users size={24} className="text-sky-400" />
                  </div>
                  <span className="truncate">{driver}</span>
                </h2>
                <div className="bg-slate-700 px-3 py-1 rounded-lg text-slate-300 font-bold text-sm shrink-0">
                  {tripsByDriver[driver].length} chuyến
                </div>
              </div>`;

const newHeader = `              <div className="bg-slate-800 p-2.5 border-b border-slate-700 flex justify-between items-center">
                <h2 className="text-xl font-black text-white flex items-center gap-2 truncate">
                  <div className="bg-slate-700 p-1.5 rounded-md shrink-0">
                    <Users size={18} className="text-sky-400" />
                  </div>
                  <span className="truncate">{driver}</span>
                </h2>
                <div className="bg-slate-700 px-2 py-0.5 rounded text-slate-300 font-bold text-xs shrink-0">
                  {tripsByDriver[driver].length} chuyến
                </div>
              </div>`;

code = code.replace(oldHeader, newHeader);

const oldListContainer = `              <div className="p-2.5 flex flex-col gap-2">`;
const newListContainer = `              <div className="p-1.5 flex flex-col gap-1.5">`;
code = code.replace(oldListContainer, newListContainer);

const oldItem = `                    <div key={trip.id} className="bg-slate-800 border border-slate-700 rounded-xl p-4 flex gap-4 items-center hover:bg-slate-750 transition-colors">
                      {/* Trip Badge */}
                      <div className={\`flex-shrink-0 w-14 h-14 rounded-xl flex items-center justify-center text-xl font-black shadow-inner \${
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
                          <h3 className="text-lg font-bold text-white truncate pr-3">
                            {customerName}
                          </h3>
                          <div className="flex items-center gap-1.5 text-base font-mono font-bold text-emerald-400 bg-emerald-900/30 px-2 py-1 rounded-lg border border-emerald-800/50 shrink-0">
                            <Package size={16} />
                            {trip.bags}
                          </div>
                        </div>
                        
                        <div className="flex flex-wrap items-center gap-2">
                          {trip.warehouse && (
                            <div className="flex gap-1.5">
                              {trip.warehouse.split(',').map(w => w.trim()).filter(Boolean).map((w, idx) => (
                                <span key={idx} className={\`px-2 py-0.5 rounded text-xs font-bold border \${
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
                            <div className="flex items-center gap-1.5 text-xs text-slate-300 bg-slate-900/50 px-2 py-0.5 rounded border border-slate-700/50">
                              <Users size={12} className="text-slate-500" />
                              <span className="font-medium text-white truncate max-w-[150px]">{tripHelpers.join(', ')}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>`;

const newItem = `                    <div key={trip.id} className="bg-slate-800 border border-slate-700 rounded-lg p-2 flex gap-2.5 items-center hover:bg-slate-750 transition-colors">
                      {/* Trip Badge */}
                      <div className={\`flex-shrink-0 w-10 h-10 rounded-lg flex items-center justify-center text-base font-black shadow-inner \${
                        trip.tripNumber === 1 ? 'bg-blue-900/50 text-blue-400 border border-blue-700/50' :
                        trip.tripNumber === 2 ? 'bg-emerald-900/50 text-emerald-400 border border-emerald-700/50' :
                        trip.tripNumber === 3 ? 'bg-amber-900/50 text-amber-400 border border-amber-700/50' :
                        'bg-purple-900/50 text-purple-400 border border-purple-700/50'
                      }\`}>
                        C{trip.tripNumber}
                      </div>
                      
                      {/* Details */}
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-start mb-1">
                          <h3 className="text-sm font-bold text-white truncate pr-2">
                            {customerName}
                          </h3>
                          <div className="flex items-center gap-1 text-sm font-mono font-bold text-emerald-400 bg-emerald-900/30 px-1.5 py-0.5 rounded border border-emerald-800/50 shrink-0">
                            <Package size={14} />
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
                              <span className="font-medium text-white truncate max-w-[120px]">{tripHelpers.join(', ')}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>`;

code = code.replace(oldItem, newItem);
code = code.replace(/\\`/g, '`');
code = code.replace(/\\\$/g, '$');

fs.writeFileSync('src/pages/TVTracking.tsx', code);
console.log('done scaling down');
