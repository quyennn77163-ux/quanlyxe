const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

// Update imports
if (!code.includes('Monitor')) {
  code = code.replace("import { LayoutDashboard, Users, Truck, History as HistoryIcon, Calendar as CalendarIcon, Menu, X, BrainCircuit, Moon, Sun, Settings, LogOut, Loader2, Play } from 'lucide-react';", 
  "import { LayoutDashboard, Users, Truck, History as HistoryIcon, Calendar as CalendarIcon, Menu, X, BrainCircuit, Moon, Sun, Settings, LogOut, Loader2, Play, Monitor } from 'lucide-react';");
}
if (!code.includes('TVTracking')) {
  code = code.replace("import AIAnalysis from './pages/AIAnalysis';", "import AIAnalysis from './pages/AIAnalysis';\nimport TVTracking from './pages/TVTracking';");
}

// Update menuItems
const oldMenuItems = `  const menuItems = [
    { id: 'dashboard', label: 'Tổng quan', icon: LayoutDashboard },
    { id: 'trips', label: 'Quản lý Chuyến', icon: Truck },
    { id: 'customers', label: 'Khách hàng', icon: Users },
    { id: 'helpers', label: 'Lịch Lơ xe', icon: CalendarIcon },
    { id: 'driver-stats', label: 'Đối Soát Tài Xế', icon: Truck },
    { id: 'history', label: 'Lịch sử', icon: HistoryIcon },
    { id: 'audit-logs', label: 'Nhật ký', icon: HistoryIcon },
    { id: 'ai-analysis', label: 'AI Phân Tích', icon: BrainCircuit },
  ];`;

const newMenuItems = `  const menuItems = [
    { id: 'dashboard', label: 'Tổng quan', icon: LayoutDashboard },
    { id: 'trips', label: 'Quản lý Chuyến', icon: Truck },
    { id: 'tv-tracking', label: 'Theo dõi chuyến', icon: Monitor },
    { id: 'customers', label: 'Khách hàng', icon: Users },
    { id: 'helpers', label: 'Lịch Lơ xe', icon: CalendarIcon },
    { id: 'driver-stats', label: 'Đối Soát Tài Xế', icon: Truck },
    { id: 'history', label: 'Lịch sử', icon: HistoryIcon },
    { id: 'audit-logs', label: 'Nhật ký', icon: HistoryIcon },
    { id: 'ai-analysis', label: 'AI Phân Tích', icon: BrainCircuit },
  ];`;
code = code.replace(oldMenuItems, newMenuItems);

// Update renderContent
const oldRender = `      case 'ai-analysis': return <AIAnalysis trips={trips} helpers={helpers} customers={customers} />;`;
const newRender = `      case 'ai-analysis': return <AIAnalysis trips={trips} helpers={helpers} customers={customers} />;\n      case 'tv-tracking': return <TVTracking trips={trips} customers={customers} helpers={helpers} />;`;
code = code.replace(oldRender, newRender);

fs.writeFileSync('src/App.tsx', code);
console.log('done app replace');
