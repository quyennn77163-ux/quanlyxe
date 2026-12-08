const fs = require('fs');
let app = fs.readFileSync('src/App.tsx', 'utf8');

if (!app.includes('Archive as ArchiveIcon')) {
  app = app.replace(
    "import { LayoutDashboard, Users, Truck, Calendar as CalendarIcon, Menu, X, History as HistoryIcon, BrainCircuit } from 'lucide-react';",
    "import { LayoutDashboard, Users, Truck, Calendar as CalendarIcon, Menu, X, History as HistoryIcon, BrainCircuit, Archive as ArchiveIcon } from 'lucide-react';"
  );
}

if (!app.includes('Archive from \'./pages/Archive\'')) {
  app = app.replace(
    "import AuditLogs from './pages/AuditLogs';",
    "import AuditLogs from './pages/AuditLogs';\nimport Archive from './pages/Archive';"
  );
}

if (!app.includes('archivedTrips')) {
  app = app.replace(
    "const { customers, setCustomers, trips, setTrips, helpers, setHelpers, auditLogs, setAuditLogs, loading } = useAppStore();",
    "const { customers, setCustomers, trips, setTrips, archivedTrips, setArchivedTrips, helpers, setHelpers, auditLogs, setAuditLogs, loading } = useAppStore();"
  );
}

if (!app.includes('case \'archive\':')) {
  app = app.replace(
    "case 'ai-analysis': return <AIAnalysis trips={trips} helpers={helpers} customers={customers} />;",
    "case 'ai-analysis': return <AIAnalysis trips={trips} helpers={helpers} customers={customers} />;\n      case 'archive': return <Archive archivedTrips={archivedTrips} customers={customers} />;"
  );
}

if (!app.includes('Kho Lưu Trữ')) {
  const menuInsert = `
          <button 
            onClick={() => { setActiveTab('archive'); setIsMobileMenuOpen(false); }}
            className={\`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors \${activeTab === 'archive' ? 'bg-primary-800 text-white' : 'text-primary-100 hover:bg-primary-800/50 hover:text-white'}\`}
          >
            <ArchiveIcon size={18} className={activeTab === 'archive' ? 'text-primary-400' : 'text-primary-400'} />
            Kho Lưu Trữ
          </button>`;
  app = app.replace(
    "{/* END MENU ITEM AI */}",
    "{/* END MENU ITEM AI */}\n" + menuInsert
  );
  // also add before END MENU ITEM AI if I don't have the comment... wait I don't know if I have that comment.
  app = app.replace(
    `<BrainCircuit size={18} className={activeTab === 'ai-analysis' ? 'text-primary-400' : 'text-primary-400'} />
            AI Phân Tích
          </button>`,
    `<BrainCircuit size={18} className={activeTab === 'ai-analysis' ? 'text-primary-400' : 'text-primary-400'} />
            AI Phân Tích
          </button>` + menuInsert
  );
}

fs.writeFileSync('src/App.tsx', app);
console.log('App.tsx updated with archive tab');
