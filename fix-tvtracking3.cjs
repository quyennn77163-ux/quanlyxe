const fs = require('fs');
let code = fs.readFileSync('src/pages/TVTracking.tsx', 'utf8');

// 1. Add showOnlyTransfer state
code = code.replace(
  'const [isFullscreen, setIsFullscreen] = useState(false);',
  'const [isFullscreen, setIsFullscreen] = useState(false);\n  const [showOnlyTransfer, setShowOnlyTransfer] = useState(false);'
);

// 2. Add filter logic for showOnlyTransfer
code = code.replace(
  'const todayTrips = trips.filter(t => t.date === localToday);',
  `let todayTrips = trips.filter(t => t.date === localToday);\n  if (showOnlyTransfer) { todayTrips = todayTrips.filter(t => t.isTransfer); }`
);

// 3. Add checkbox in header (replace the realtime sync area)
const oldHeaderRight = `<div className="flex flex-col items-end">
          <div className="flex items-center gap-3 text-5xl font-mono font-bold text-white tracking-widest drop-shadow-md">
            <Clock size={36} className="text-primary-500 animate-pulse" />
            {timeString}
          </div>
          <div className="text-emerald-400 font-bold tracking-wide mt-1 text-sm flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span> REALTIME SYNC
          </div>
        </div>`;

const newHeaderRight = `<div className="flex flex-col items-end gap-2">
          <div className="flex items-center gap-3 text-5xl font-mono font-bold text-white tracking-widest drop-shadow-md">
            <Clock size={36} className="text-primary-500 animate-pulse" />
            {timeString}
          </div>
          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 text-sm font-medium text-slate-300 bg-slate-800 border border-slate-700 px-3 py-1.5 rounded-lg cursor-pointer hover:bg-slate-700 transition-colors">
              <input 
                type="checkbox" 
                checked={showOnlyTransfer} 
                onChange={e => setShowOnlyTransfer(e.target.checked)} 
                className="w-4 h-4 rounded border-slate-600 text-orange-500 focus:ring-orange-500 bg-slate-700" 
              />
              Chỉ hiện chuyến Tăng bo
            </label>
            <div className="text-emerald-400 font-bold tracking-wide text-sm flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span> REALTIME
            </div>
          </div>
        </div>`;

code = code.replace(oldHeaderRight, newHeaderRight);

// 4. Update Trip Card styling and Transfer Badge
const oldTripCard = `<div key={trip.id} className="bg-slate-800 border border-slate-700 rounded-lg p-2 flex gap-2.5 items-center hover:bg-slate-700/80 hover:shadow-lg hover:shadow-sky-500/10 hover:-translate-y-0.5 transition-all duration-300">`;

const newTripCard = `                    const isTransferNeeded = trip.isTransfer && !trip.transferDriver;
                    const isTransferAssigned = trip.isTransfer && trip.transferDriver;
                    return (
                    <div key={trip.id} className={\`border rounded-lg p-2 flex gap-2.5 items-center hover:-translate-y-0.5 transition-all duration-300 \${
                      isTransferNeeded ? 'bg-orange-950/40 border-orange-500/80 shadow-[0_0_10px_rgba(249,115,22,0.2)]' :
                      isTransferAssigned ? 'bg-slate-800 border-orange-700/50 hover:bg-slate-700/80' :
                      'bg-slate-800 border-slate-700 hover:bg-slate-700/80 hover:shadow-lg hover:shadow-sky-500/10'
                    }\`}>`;

code = code.replace(`return (\n                    <div key={trip.id} className="bg-slate-800 border border-slate-700 rounded-lg p-2 flex gap-2.5 items-center hover:bg-slate-700/80 hover:shadow-lg hover:shadow-sky-500/10 hover:-translate-y-0.5 transition-all duration-300">`, newTripCard);

const oldTransferBadge = `{trip.isTransfer && (
                            <div className="flex items-center gap-1 text-[10px] text-orange-300 bg-orange-900/40 px-1.5 py-0.5 rounded border border-orange-700/50">
                              <span className="font-bold">T.Bo: {trip.transferDriver || '...'}</span>
                            </div>
                          )}
                        </div>`;

const newTransferBadge = `                        </div>
                          {trip.isTransfer && (
                            <div className={\`mt-1.5 flex items-center justify-center gap-1.5 text-xs px-2 py-1 rounded-md border \${
                              !trip.transferDriver 
                                ? 'bg-orange-500/20 text-orange-300 border-orange-500/50 animate-pulse' 
                                : 'bg-orange-900/40 text-orange-400 border-orange-700/50'
                            }\`}>
                              <Truck size={14} className={!trip.transferDriver ? "text-orange-400" : "text-orange-500"} />
                              <span className="font-bold uppercase tracking-wide">
                                {!trip.transferDriver ? '⚠️ CẦN XE TĂNG BO' : \`TĂNG BO: \${trip.transferDriver}\`}
                              </span>
                            </div>
                          )}`;

code = code.replace(oldTransferBadge, newTransferBadge);

fs.writeFileSync('src/pages/TVTracking.tsx', code);
console.log('done tvtracking updates');
