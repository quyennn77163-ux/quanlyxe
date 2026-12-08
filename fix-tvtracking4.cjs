const fs = require('fs');
let code = fs.readFileSync('src/pages/TVTracking.tsx', 'utf8');

const oldMainContent = `{/* Main Content */}
      <div className="flex-1 overflow-auto p-6 bg-slate-900">
        <div className="grid grid-cols-3 gap-6 auto-rows-max h-full">
          {sortedDrivers.length === 0 && (
             <div className="col-span-full flex flex-col items-center justify-center p-20 text-slate-500">
                <Truck size={64} className="opacity-20 mb-4" />
                <p className="text-2xl font-bold">Hôm nay chưa có chuyến xe nào</p>
             </div>
          )}
          {sortedDrivers.map(driver => (`;

const newMainContent = `{/* Main Content */}
      <div className="flex-1 overflow-auto p-6 bg-slate-900">
        {showOnlyTransfer ? (
          <div className="grid grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-6 h-full auto-rows-max">
            {todayTrips.length === 0 && (
              <div className="col-span-full flex flex-col items-center justify-center p-20 text-yellow-500/50">
                 <Truck size={80} className="mb-4 opacity-50" />
                 <p className="text-3xl font-bold">Không có chuyến Tăng bo nào hôm nay</p>
              </div>
            )}
            {todayTrips.map(trip => {
              let customerName = trip.customerName || 'Chưa chọn KH';
              if (trip.customerId) {
                const found = customers.find(c => c.id === trip.customerId);
                if (found) customerName = found.name;
              }
              const isTransferNeeded = !trip.transferDriver;
              
              return (
                <div key={trip.id} className={\`rounded-2xl border-4 p-6 flex flex-col justify-between min-h-[250px] transition-all \${
                  isTransferNeeded
                    ? 'bg-yellow-950/40 border-yellow-400 shadow-[0_0_30px_rgba(250,204,21,0.6)] animate-pulse'
                    : 'bg-slate-800 border-yellow-500 shadow-[0_0_15px_rgba(250,204,21,0.2)]'
                }\`}>
                  <div>
                    <div className="flex justify-between items-start mb-4">
                      <div className="text-yellow-400 font-bold text-xl flex items-center gap-2">
                        <Package size={24} /> {trip.bags} bao
                      </div>
                      <div className="text-slate-400 font-bold text-lg flex items-center gap-2 bg-slate-900/50 px-3 py-1 rounded-lg border border-slate-700/50">
                        Chính: <span className="text-white">{trip.driver}</span>
                      </div>
                    </div>
                    <h2 className="text-3xl lg:text-4xl font-black text-white leading-tight mb-6 line-clamp-3 uppercase">
                      {customerName}
                    </h2>
                  </div>
                  
                  <div className={\`mt-auto rounded-xl p-4 flex items-center justify-center gap-4 \${
                    isTransferNeeded 
                      ? 'bg-red-500/20 text-red-400 border-2 border-red-500/50' 
                      : 'bg-yellow-500/20 text-yellow-400 border-2 border-yellow-500/50'
                  }\`}>
                    <Truck size={40} className={isTransferNeeded ? 'animate-bounce' : ''} />
                    <span className="text-3xl lg:text-4xl font-black uppercase tracking-wider truncate">
                      {isTransferNeeded ? 'CẦN TÀI XẾ' : trip.transferDriver}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
        <div className="grid grid-cols-3 gap-6 auto-rows-max h-full">
          {sortedDrivers.length === 0 && (
             <div className="col-span-full flex flex-col items-center justify-center p-20 text-slate-500">
                <Truck size={64} className="opacity-20 mb-4" />
                <p className="text-2xl font-bold">Hôm nay chưa có chuyến xe nào</p>
             </div>
          )}
          {sortedDrivers.map(driver => (`;

code = code.replace(oldMainContent, newMainContent);

const oldFooter = `            </div>
          ))}
        </div>
      </div>
    </div>
  );
}`;

const newFooter = `            </div>
          ))}
        </div>
        )}
      </div>
    </div>
  );
}`;

code = code.replace(oldFooter, newFooter);

fs.writeFileSync('src/pages/TVTracking.tsx', code);
console.log('patched tvtracking layout');
