const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf8');

// Import AuditLogs
content = content.replace("import AIAnalysis from './pages/AIAnalysis';", "import AIAnalysis from './pages/AIAnalysis';\nimport AuditLogs from './pages/AuditLogs';");

// Update useAppStore destructuring
content = content.replace("const { customers, setCustomers, trips, setTrips, helpers, setHelpers, loading } = useAppStore();", "const { customers, setCustomers, trips, setTrips, helpers, setHelpers, auditLogs, loading } = useAppStore();");

// Add to menuItems
content = content.replace("{ id: 'history', label: 'Lịch sử', icon: HistoryIcon },", "{ id: 'history', label: 'Lịch sử', icon: HistoryIcon },\n    { id: 'audit-logs', label: 'Nhật ký', icon: HistoryIcon },");

// Add to renderContent
content = content.replace("case 'history': return <History trips={trips} customers={customers} helpers={helpers} />;", "case 'history': return <History trips={trips} customers={customers} helpers={helpers} />;\n      case 'audit-logs': return <AuditLogs auditLogs={auditLogs} />;");

fs.writeFileSync('src/App.tsx', content);
