const fs = require('fs');

let archiveCode = fs.readFileSync('src/pages/Archive.tsx', 'utf8');
archiveCode = archiveCode.replace(/action: 'restore',\s*details: `Khôi phục \${selectedTrips\.size} chuyến xe`,\s*timestamp: new Date\(\)\.toISOString\(\)/g, `action: 'restore' as any, details: \`Khôi phục \${selectedTrips.size} chuyến xe\`, timestamp: new Date().toISOString(), tripId: '', user: 'Admin'`);
archiveCode = archiveCode.replace(/action: 'delete',\s*details: `Xóa vĩnh viễn \${selectedTrips\.size} chuyến xe`,\s*timestamp: new Date\(\)\.toISOString\(\)/g, `action: 'delete' as any, details: \`Xóa vĩnh viễn \${selectedTrips.size} chuyến xe\`, timestamp: new Date().toISOString(), tripId: '', user: 'Admin'`);
fs.writeFileSync('src/pages/Archive.tsx', archiveCode);

let tripsCode = fs.readFileSync('src/pages/Trips.tsx', 'utf8');
tripsCode = tripsCode.replace('setTimeContext(e.target.value)', 'setTimeContext(e.target.value as "day" | "week" | "range" | "month")');
fs.writeFileSync('src/pages/Trips.tsx', tripsCode);

console.log('patched TS errors');
