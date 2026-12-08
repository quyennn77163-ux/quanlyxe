const fs = require('fs');
let app = fs.readFileSync('src/App.tsx', 'utf8');

if (!app.includes('Moon')) {
  app = app.replace(
    "import { LayoutDashboard, Users, Truck, Calendar as CalendarIcon, Menu, X, History as HistoryIcon, BrainCircuit, Archive as ArchiveIcon } from 'lucide-react';",
    "import { LayoutDashboard, Users, Truck, Calendar as CalendarIcon, Menu, X, History as HistoryIcon, BrainCircuit, Archive as ArchiveIcon, Moon, Sun } from 'lucide-react';"
  );
}

const toggleStateCode = `  const [isDarkMode, setIsDarkMode] = useState(localStorage.getItem('fleet_dark_mode') === 'true');
  
  React.useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('fleet_dark_mode', 'true');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('fleet_dark_mode', 'false');
    }
  }, [isDarkMode]);`;

if (!app.includes('isDarkMode')) {
  app = app.replace(
    "  const [theme, setTheme] = useState(localStorage.getItem('fleet_theme') || 'emerald');",
    "  const [theme, setTheme] = useState(localStorage.getItem('fleet_theme') || 'emerald');\n" + toggleStateCode
  );
}

const toggleUICode = `          <div className="flex flex-col items-end mr-4">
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
          <button 
            onClick={() => setIsDarkMode(!isDarkMode)}
            className="p-2 bg-primary-800 text-primary-200 rounded-full hover:bg-primary-700 hover:text-white transition-colors self-end"
            title={isDarkMode ? 'Chuyển sang nền sáng' : 'Chuyển sang nền tối'}
          >
            {isDarkMode ? <Sun size={16} /> : <Moon size={16} />}
          </button>`;

if (!app.includes('setIsDarkMode(')) {
  app = app.replace(
    `<div className="flex flex-col items-end">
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
          </div>`,
    toggleUICode
  );
  
  // also add it to mobile menu
  const mobileToggleCode = `
          <button 
            onClick={() => setIsDarkMode(!isDarkMode)}
            className="p-2 ml-2 bg-primary-800 text-primary-200 rounded-full hover:bg-primary-700 hover:text-white transition-colors"
          >
            {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
          </button>`;
  app = app.replace(
    `<button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}>`,
    `<div className="flex items-center">` + mobileToggleCode + `\n        <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="ml-2">`
  );
  app = app.replace(
    `{isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}\n        </button>`,
    `{isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}\n        </button>\n        </div>`
  );

  fs.writeFileSync('src/App.tsx', app);
  console.log('App.tsx updated with dark mode toggle');
}
