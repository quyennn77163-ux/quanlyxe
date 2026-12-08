const fs = require('fs');

let code = fs.readFileSync('src/pages/TVTracking.tsx', 'utf8');

const helperCode = `
const getLocalDateString = (d: Date) => {
  const offset = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - offset).toISOString().split('T')[0];
};

export default function TVTracking({ trips, customers, helpers, onBack }: Props) {
  const [selectedDate, setSelectedDate] = useState(() => getLocalDateString(new Date()));
`;
code = code.replace("export default function TVTracking({ trips, customers, helpers, onBack }: Props) {", helperCode);

const oldTripsFilter = `  // Format today as YYYY-MM-DD
  const todayDate = new Date();
  // We need to account for timezone to match local date
  const offset = todayDate.getTimezoneOffset();
  const localToday = new Date(todayDate.getTime() - (offset*60*1000)).toISOString().split('T')[0];

  let todayTrips = trips.filter(t => t.date === localToday);`;

const newTripsFilter = `  let todayTrips = trips.filter(t => t.date === selectedDate);`;

code = code.replace(oldTripsFilter, newTripsFilter);

const oldHeader = `          <div>
            <h1 className="text-3xl font-black text-white uppercase tracking-wider bg-gradient-to-r from-primary-400 to-emerald-400 bg-clip-text text-transparent">Lịch Trình Hôm Nay</h1>
            <div className="flex items-center gap-2 text-slate-400 mt-1">
              <Calendar size={16} />
              <span className="text-sm font-medium">{dateString}</span>
            </div>
          </div>`;

const newHeader = `          <div>
            <h1 className="text-3xl font-black text-white uppercase tracking-wider flex items-center gap-3">
              <span className="bg-gradient-to-r from-primary-400 to-emerald-400 bg-clip-text text-transparent">LỊCH TRÌNH</span>
              <input 
                type="date" 
                value={selectedDate} 
                onChange={e => setSelectedDate(e.target.value)}
                className="bg-slate-800 text-white text-xl p-1.5 rounded-lg border border-slate-600 focus:border-primary-500 outline-none cursor-pointer"
              />
            </h1>
            <div className="flex items-center gap-2 mt-2">
              <button 
                onClick={() => {
                  const d = new Date(); d.setDate(d.getDate() - 1);
                  setSelectedDate(getLocalDateString(d));
                }} 
                className="text-xs font-bold px-3 py-1 rounded bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 border border-slate-600 transition-colors"
              >
                Hôm qua
              </button>
              <button 
                onClick={() => setSelectedDate(getLocalDateString(new Date()))} 
                className="text-xs font-bold px-3 py-1 rounded bg-primary-900/50 text-primary-400 hover:text-primary-300 hover:bg-primary-800 border border-primary-700/50 transition-colors"
              >
                Hôm nay
              </button>
              <button 
                onClick={() => {
                  const d = new Date(); d.setDate(d.getDate() + 1);
                  setSelectedDate(getLocalDateString(d));
                }} 
                className="text-xs font-bold px-3 py-1 rounded bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 border border-slate-600 transition-colors"
              >
                Ngày mai
              </button>
            </div>
          </div>`;

code = code.replace(oldHeader, newHeader);

// Replace "Không có chuyến Tăng bo nào hôm nay" with dynamic text
code = code.replace(
  'Không có chuyến Tăng bo nào hôm nay',
  'Không có chuyến Tăng bo nào trong ngày này'
);
// Replace "Hôm nay chưa có chuyến xe nào" with dynamic text
code = code.replace(
  /Hôm nay chưa có chuyến xe nào/g,
  'Chưa có chuyến xe nào trong ngày này'
);

fs.writeFileSync('src/pages/TVTracking.tsx', code);
console.log('patched tvtracking dates');
