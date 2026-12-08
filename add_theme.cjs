const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf8');

const stateInsert = `  const [activeTab, setActiveTab] = useState('dashboard');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [theme, setTheme] = useState(localStorage.getItem('fleet_theme') || 'emerald');

  React.useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('fleet_theme', theme);
  }, [theme]);`;

content = content.replace(`  const [activeTab, setActiveTab] = useState('dashboard');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);`, stateInsert);

const uiInsert = `        <div className="px-4 py-4 hidden md:flex justify-between items-start border-b border-primary-800/50">
          <div>
            <h1 className="font-bold text-sm tracking-tight text-white flex items-center gap-2 uppercase">
              <Truck size={16} className="text-primary-400" />
              <span>Đội Xe System</span>
            </h1>
            <p className="text-primary-300 text-[10px] mt-1 uppercase tracking-wider">Hệ thống quản lý</p>
          </div>
          <div className="flex flex-col items-end">
            <span className="text-[9px] uppercase tracking-wider text-primary-300 mb-1">Theme</span>
            <select 
              value={theme}
              onChange={(e) => setTheme(e.target.value)}
              className="bg-primary-800 text-white text-[10px] font-bold outline-none rounded px-1.5 py-1 border border-primary-700 focus:border-primary-400 cursor-pointer"
            >
              <option value="emerald">Emerald</option>
              <option value="purple">Purple</option>
              <option value="skydash">Skydash</option>
              <option value="staradmin">StarAdmin</option>
              <option value="azia">Azia</option>
            </select>
          </div>
        </div>`;

content = content.replace(`<div className="px-4 py-4 hidden md:block border-b border-primary-800/50">
          <h1 className="font-bold text-sm tracking-tight text-white flex items-center gap-2 uppercase">
            <Truck size={16} className="text-primary-400" />
            <span>Đội Xe System</span>
          </h1>
          <p className="text-primary-300 text-[10px] mt-1 uppercase tracking-wider">Hệ thống quản lý</p>
        </div>`, uiInsert);

fs.writeFileSync('src/App.tsx', content);
console.log("App.tsx updated");
