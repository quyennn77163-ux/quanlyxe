const fs = require('fs');

// 1. Update TVTracking.tsx
let tvCode = fs.readFileSync('src/pages/TVTracking.tsx', 'utf8');

// Update Props
tvCode = tvCode.replace(
  'interface Props {\n  trips: Trip[];\n  customers: Customer[];\n  helpers: Helper[];\n}',
  'interface Props {\n  trips: Trip[];\n  customers: Customer[];\n  helpers: Helper[];\n  onBack?: () => void;\n}'
);

// Update component signature
tvCode = tvCode.replace(
  'export default function TVTracking({ trips, customers, helpers }: Props) {',
  'export default function TVTracking({ trips, customers, helpers, onBack }: Props) {'
);

// Filter out drivers
const oldSort = `  // Sort drivers alphabetically, but put "Chưa xếp xe" at the end
  const sortedDrivers = Object.keys(tripsByDriver).sort((a, b) => {
    if (a === 'Chưa xếp xe') return 1;
    if (b === 'Chưa xếp xe') return -1;
    return a.localeCompare(b);
  });`;

const newSort = `  // Filter out "Khách" and "Chưa xếp xe", sort alphabetically
  const sortedDrivers = Object.keys(tripsByDriver)
    .filter(d => d !== 'Chưa xếp xe' && d !== 'Khách' && d.trim() !== '')
    .sort((a, b) => a.localeCompare(b));`;

tvCode = tvCode.replace(oldSort, newSort);

// Make the icon a button to go back
const oldIcon = `<div className="bg-primary-600 p-3 rounded-xl shadow-lg shadow-primary-900/50">
            <Truck size={32} className="text-white" />
          </div>`;

const newIcon = `<button 
            onClick={onBack}
            className="bg-primary-600 p-3 rounded-xl shadow-lg shadow-primary-900/50 hover:bg-primary-500 transition-colors cursor-pointer active:scale-95"
            title="Quay lại bảng điều khiển"
          >
            <Truck size={32} className="text-white" />
          </button>`;

tvCode = tvCode.replace(oldIcon, newIcon);

fs.writeFileSync('src/pages/TVTracking.tsx', tvCode);

// 2. Update App.tsx
let appCode = fs.readFileSync('src/App.tsx', 'utf8');
appCode = appCode.replace(
  `case 'tv-tracking': return <TVTracking trips={trips} customers={customers} helpers={helpers} />;`,
  `case 'tv-tracking': return <TVTracking trips={trips} customers={customers} helpers={helpers} onBack={() => setActiveTab('dashboard')} />;`
);

fs.writeFileSync('src/App.tsx', appCode);

console.log('done updating tv tracking 2');
