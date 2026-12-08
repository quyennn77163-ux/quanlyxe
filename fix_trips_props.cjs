const fs = require('fs');
let content = fs.readFileSync('src/pages/Trips.tsx', 'utf8');

if (!content.includes('setAuditLogs:')) {
  content = content.replace("helpers: Helper[];", "helpers: Helper[];\n  setAuditLogs: React.Dispatch<React.SetStateAction<import('../types').AuditLog[]>>;\n");
  content = content.replace("export default function Trips({ trips, setTrips, customers, helpers }: Props) {", "export default function Trips({ trips, setTrips, customers, helpers, setAuditLogs }: Props) {");
  fs.writeFileSync('src/pages/Trips.tsx', content);
}
