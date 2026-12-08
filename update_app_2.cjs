const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf8');

// Update useAppStore destructuring
content = content.replace("const { customers, setCustomers, trips, setTrips, helpers, setHelpers, auditLogs, loading } = useAppStore();", "const { customers, setCustomers, trips, setTrips, helpers, setHelpers, auditLogs, setAuditLogs, loading } = useAppStore();");

// Update renderContent
content = content.replace("case 'trips': return <Trips trips={trips} setTrips={setTrips} customers={customers} helpers={helpers} />;", "case 'trips': return <Trips trips={trips} setTrips={setTrips} customers={customers} helpers={helpers} setAuditLogs={setAuditLogs} />;");

fs.writeFileSync('src/App.tsx', content);
