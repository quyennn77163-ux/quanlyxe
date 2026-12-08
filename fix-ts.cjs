const fs = require('fs');

// Fix Trips.tsx
let tripsCode = fs.readFileSync('src/pages/Trips.tsx', 'utf8');
tripsCode = tripsCode.replace(
  'interface Props {\n  trips: Trip[];\n  setTrips: React.Dispatch<React.SetStateAction<Trip[]>>;\n  customers: Customer[];\n  helpers: Helper[];\n  setAuditLogs: React.Dispatch<React.SetStateAction<import(\'../types\').AuditLog[]>>;\n}',
  `interface Props {
  trips: Trip[];
  setTrips: React.Dispatch<React.SetStateAction<Trip[]>>;
  customers: Customer[];
  setCustomers: React.Dispatch<React.SetStateAction<Customer[]>>;
  helpers: Helper[];
  setAuditLogs: React.Dispatch<React.SetStateAction<import('../types').AuditLog[]>>;
  setArchivedTrips: React.Dispatch<React.SetStateAction<Trip[]>>;
}`
);
tripsCode = tripsCode.replace(
  'setTimeContext(e.target.value)',
  'setTimeContext(e.target.value as "day" | "week" | "range" | "month")'
);
fs.writeFileSync('src/pages/Trips.tsx', tripsCode);

// Fix Archive.tsx
let archiveCode = fs.readFileSync('src/pages/Archive.tsx', 'utf8');
archiveCode = archiveCode.replace(
  /action: 'restore',\n\s+details: `Khôi phục \${selectedTrips\.size} chuyến xe`,\n\s+timestamp: new Date\(\)\.toISOString\(\)/g,
  `action: 'restore',
            details: \`Khôi phục \${selectedTrips.size} chuyến xe\`,
            timestamp: new Date().toISOString(),
            tripId: '',
            user: 'Admin'`
);
archiveCode = archiveCode.replace(
  /action: 'delete',\n\s+details: `Xóa vĩnh viễn \${selectedTrips\.size} chuyến xe`,\n\s+timestamp: new Date\(\)\.toISOString\(\)/g,
  `action: 'delete',
            details: \`Xóa vĩnh viễn \${selectedTrips.size} chuyến xe\`,
            timestamp: new Date().toISOString(),
            tripId: '',
            user: 'Admin'`
);
fs.writeFileSync('src/pages/Archive.tsx', archiveCode);

console.log('patched TS errors');
