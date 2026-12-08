const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

// Add the Focus icon import
code = code.replace(
  "LayoutDashboard, Users, Truck, Calendar as CalendarIcon, Menu, X, History as HistoryIcon, BrainCircuit, Archive as ArchiveIcon, Moon, Sun } from 'lucide-react';",
  "LayoutDashboard, Users, Truck, Calendar as CalendarIcon, Menu, X, History as HistoryIcon, BrainCircuit, Archive as ArchiveIcon, Moon, Sun, Focus } from 'lucide-react';"
);

// Add isFocusMode state
code = code.replace(
  "const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);",
  "const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);\n  const [isFocusMode, setIsFocusMode] = useState(false);"
);

// Modify Sidebar className to respect Focus mode
code = code.replace(
  "className={`${isMobileMenuOpen ? 'block' : 'hidden'} md:flex flex-col w-full md:w-56 bg-primary-900 text-white flex-shrink-0 border-r border-primary-800 transition-all duration-300 z-10 print:hidden`}",
  "className={`${isMobileMenuOpen ? 'block' : 'hidden'} ${isFocusMode ? 'md:hidden' : 'md:flex'} flex-col w-full md:w-56 bg-primary-900 text-white flex-shrink-0 border-r border-primary-800 transition-all duration-300 z-10 print:hidden`}"
);

// Modify header to hide in focus mode and add button
const oldHeader = `<header className="bg-primary-900 text-white px-6 py-3 flex justify-between items-center shrink-0 hidden md:flex print:hidden">
          <div>
            <h1 className="text-lg font-bold tracking-tight uppercase">Hệ Thống Điều Phối Vận Tải & Xếp Xe</h1>
            <p className="text-xs text-primary-200">Lộ trình Tuần: Thứ 5 → Thứ 4</p>
          </div>
          <div className="flex gap-4">
            <div className="bg-primary-800 px-3 py-1 rounded border border-primary-700">
              <span className="text-[10px] block uppercase opacity-70">Tổng Sản Lượng (Bao)</span>
              <span className="font-mono font-bold text-lg">{trips.filter(t => t.date === new Date().toISOString().split('T')[0]).reduce((s, t) => s + t.bags, 0)}</span>
            </div>
            <div className="bg-primary-800 px-3 py-1 rounded border border-primary-700">
              <span className="text-[10px] block uppercase opacity-70">Chuyến Xe Hôm Nay</span>
              <span className="font-mono font-bold text-lg text-primary-400">{trips.filter(t => t.date === new Date().toISOString().split('T')[0]).length}</span>
            </div>
          </div>
        </header>`;

const newHeader = `<header className={\`bg-primary-900 text-white px-6 py-3 justify-between items-center shrink-0 hidden md:flex print:hidden \${isFocusMode ? 'h-14 py-2' : ''}\`}>
          <div>
            <h1 className="text-lg font-bold tracking-tight uppercase">Hệ Thống Điều Phối Vận Tải & Xếp Xe</h1>
            {!isFocusMode && <p className="text-xs text-primary-200">Lộ trình Tuần: Thứ 5 → Thứ 4</p>}
          </div>
          <div className="flex gap-4 items-center">
            {!isFocusMode && (
              <>
                <div className="bg-primary-800 px-3 py-1 rounded border border-primary-700">
                  <span className="text-[10px] block uppercase opacity-70">Tổng Sản Lượng (Bao)</span>
                  <span className="font-mono font-bold text-lg">{trips.filter(t => t.date === new Date().toISOString().split('T')[0]).reduce((s, t) => s + t.bags, 0)}</span>
                </div>
                <div className="bg-primary-800 px-3 py-1 rounded border border-primary-700">
                  <span className="text-[10px] block uppercase opacity-70">Chuyến Xe Hôm Nay</span>
                  <span className="font-mono font-bold text-lg text-primary-400">{trips.filter(t => t.date === new Date().toISOString().split('T')[0]).length}</span>
                </div>
              </>
            )}
            <button 
              onClick={() => setIsFocusMode(!isFocusMode)}
              className={\`flex items-center gap-2 px-3 py-1.5 rounded font-bold transition-colors \${isFocusMode ? 'bg-amber-500 text-slate-900 hover:bg-amber-400' : 'bg-primary-800 text-primary-200 hover:bg-primary-700 hover:text-white border border-primary-700'}\`}
              title={isFocusMode ? 'Tắt chế độ tập trung' : 'Bật chế độ tập trung'}
            >
              <Focus size={16} />
              <span className="text-xs uppercase">{isFocusMode ? 'Thoát Tập Trung' : 'Tập Trung'}</span>
            </button>
          </div>
        </header>`;

code = code.replace(oldHeader, newHeader);
fs.writeFileSync('src/App.tsx', code);
console.log('Done App.tsx');
