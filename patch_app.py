with open('src/App.tsx', 'r') as f:
    content = f.read()

import re

# Add Import
content = content.replace(
    "import Archive from './pages/Archive';",
    "import Archive from './pages/Archive';\nimport SettingsPage from './pages/SettingsPage';"
)

# Add icon
content = content.replace(
    "import { Truck, Users, LayoutDashboard, History as HistoryIcon, Calendar as CalendarIcon, Monitor, LogOut, Sun, Moon, BrainCircuit, Move } from 'lucide-react';",
    "import { Truck, Users, LayoutDashboard, History as HistoryIcon, Calendar as CalendarIcon, Monitor, LogOut, Sun, Moon, BrainCircuit, Move, Settings } from 'lucide-react';"
)

# Update menuItems
old_menu = """    { id: 'audit-logs', label: 'Nhật ký', icon: HistoryIcon },
    { id: 'ai-analysis', label: 'AI Phân Tích', icon: BrainCircuit },
  ];"""

new_menu = """    { id: 'audit-logs', label: 'Nhật ký', icon: HistoryIcon },
    { id: 'ai-analysis', label: 'AI Phân Tích', icon: BrainCircuit },
    { id: 'settings', label: 'Cài đặt', icon: Settings },
  ];"""

content = content.replace(old_menu, new_menu)

# Update store destructuring
content = content.replace(
    "const { trips, setTrips, archivedTrips, setArchivedTrips, auditLogs, setAuditLogs, customers, setCustomers, helpers, setHelpers, loading } = useAppStore();",
    "const { trips, setTrips, archivedTrips, setArchivedTrips, auditLogs, setAuditLogs, customers, setCustomers, helpers, setHelpers, settings, setSettings, loading } = useAppStore();"
)

# Update renderContent
old_render = """      case 'archive': return <Archive archivedTrips={archivedTrips} setArchivedTrips={setArchivedTrips} trips={trips} setTrips={setTrips} customers={customers} setAuditLogs={setAuditLogs} />;
      default: return <Dashboard trips={trips} customers={customers} globalFilterMode={globalFilterMode} setGlobalFilterMode={setGlobalFilterMode} globalFilterDateStr={globalFilterDateStr} setGlobalFilterDateStr={setGlobalFilterDateStr} globalFilterStartDate={globalFilterStartDate} setGlobalFilterStartDate={setGlobalFilterStartDate} globalFilterEndDate={globalFilterEndDate} setGlobalFilterEndDate={setGlobalFilterEndDate} globalCargoFilter={globalCargoFilter} setGlobalCargoFilter={setGlobalCargoFilter} />;
    }
  };"""

new_render = """      case 'archive': return <Archive archivedTrips={archivedTrips} setArchivedTrips={setArchivedTrips} trips={trips} setTrips={setTrips} customers={customers} setAuditLogs={setAuditLogs} />;
      case 'settings': return <SettingsPage settings={settings} setSettings={setSettings} />;
      default: return <Dashboard trips={trips} customers={customers} settings={settings} globalFilterMode={globalFilterMode} setGlobalFilterMode={setGlobalFilterMode} globalFilterDateStr={globalFilterDateStr} setGlobalFilterDateStr={setGlobalFilterDateStr} globalFilterStartDate={globalFilterStartDate} setGlobalFilterStartDate={setGlobalFilterStartDate} globalFilterEndDate={globalFilterEndDate} setGlobalFilterEndDate={setGlobalFilterEndDate} globalCargoFilter={globalCargoFilter} setGlobalCargoFilter={setGlobalCargoFilter} />;
    }
  };"""

content = content.replace(old_render, new_render)

with open('src/App.tsx', 'w') as f:
    f.write(content)
