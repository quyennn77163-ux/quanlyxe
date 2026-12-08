const fs = require('fs');
let archiveCode = fs.readFileSync('src/pages/Archive.tsx', 'utf8');
archiveCode = archiveCode.replace(
  /action: 'restore',\n\s+details: `Khôi phục \${selectedTrips\.size} chuyến xe`,\n\s+timestamp: new Date\(\)\.toISOString\(\)/g,
  `action: 'restore' as any,
            details: \`Khôi phục \${selectedTrips.size} chuyến xe\`,
            timestamp: new Date().toISOString(),
            tripId: '',
            user: 'Admin'`
);
archiveCode = archiveCode.replace(
  /action: 'delete',\n\s+details: `Xóa vĩnh viễn \${selectedTrips\.size} chuyến xe`,\n\s+timestamp: new Date\(\)\.toISOString\(\)/g,
  `action: 'delete' as any,
            details: \`Xóa vĩnh viễn \${selectedTrips.size} chuyến xe\`,
            timestamp: new Date().toISOString(),
            tripId: '',
            user: 'Admin'`
);
fs.writeFileSync('src/pages/Archive.tsx', archiveCode);

console.log('patched TS errors');
