const fs = require('fs');
let content = fs.readFileSync('src/pages/AuditLogs.tsx', 'utf8');

content = content.replace("className={\\`", "className={`");
content = content.replace("}\\`}>", "}`}>");

fs.writeFileSync('src/pages/AuditLogs.tsx', content);
