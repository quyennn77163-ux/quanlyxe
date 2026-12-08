const fs = require('fs');
let content = fs.readFileSync('src/types.ts', 'utf8');

if (!content.includes('interface AuditLog')) {
  content += `\nexport interface AuditLog {
  id: string;
  tripId: string;
  action: 'CREATE' | 'UPDATE' | 'DELETE';
  timestamp: string;
  user: string;
  details: string;
}\n`;
  fs.writeFileSync('src/types.ts', content);
}
