const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

const oldComp = `<Trips trips={trips} setTrips={setTrips} customers={customers} helpers={helpers} setAuditLogs={setAuditLogs} setArchivedTrips={setArchivedTrips} />`;
const newComp = `<Trips trips={trips} setTrips={setTrips} customers={customers} setCustomers={setCustomers} helpers={helpers} setAuditLogs={setAuditLogs} setArchivedTrips={setArchivedTrips} />`;

code = code.replace(oldComp, newComp);

fs.writeFileSync('src/App.tsx', code);
console.log('done App.tsx props');
