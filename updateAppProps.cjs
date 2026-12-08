const fs = require('fs');

let content = fs.readFileSync('src/App.tsx', 'utf8');

content = content.replace(
  `case 'archive': return <Archive archivedTrips={archivedTrips} customers={customers} />;`,
  `case 'archive': return <Archive archivedTrips={archivedTrips} setArchivedTrips={setArchivedTrips} trips={trips} setTrips={setTrips} customers={customers} setAuditLogs={setAuditLogs} />;`
);

content = content.replace(
  `<Trips trips={trips} setTrips={setTrips} customers={customers} helpers={helpers} setAuditLogs={setAuditLogs} />`,
  `<Trips trips={trips} setTrips={setTrips} customers={customers} helpers={helpers} setAuditLogs={setAuditLogs} setArchivedTrips={setArchivedTrips} />`
);

fs.writeFileSync('src/App.tsx', content);
console.log('App props updated');
