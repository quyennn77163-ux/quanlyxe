const fs = require('fs');
let code = fs.readFileSync('src/pages/TVTracking.tsx', 'utf8');

const oldCode = `                          {tripHelpers.length > 0 && (
                            <div className="flex items-center gap-1 text-[10px] text-slate-300 bg-slate-900/50 px-1.5 py-0.5 rounded border border-slate-700/50">
                              <Users size={10} className="text-slate-500" />
                              <span className="font-medium text-white truncate max-w-[120px]">{tripHelpers.join(', ')}</span>
                            </div>
                          )}
                        </div>`;

const newCode = `                          {tripHelpers.length > 0 && (
                            <div className="flex items-center gap-1 text-[10px] text-slate-300 bg-slate-900/50 px-1.5 py-0.5 rounded border border-slate-700/50">
                              <Users size={10} className="text-slate-500" />
                              <span className="font-medium text-white truncate max-w-[120px]">{tripHelpers.join(', ')}</span>
                            </div>
                          )}
                          {trip.isTransfer && (
                            <div className="flex items-center gap-1 text-[10px] text-orange-300 bg-orange-900/40 px-1.5 py-0.5 rounded border border-orange-700/50">
                              <span className="font-bold">T.Bo: {trip.transferDriver || '...'}</span>
                            </div>
                          )}
                        </div>`;

code = code.replace(oldCode, newCode);
fs.writeFileSync('src/pages/TVTracking.tsx', code);
console.log('done tvtracking');
