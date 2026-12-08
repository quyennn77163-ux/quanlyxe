const fs = require('fs');
let content = fs.readFileSync('server.ts', 'utf8');
content = content.replace(/gemini-3.1-flash-lite/g, 'gemini-3.7-flash');
fs.writeFileSync('server.ts', content);
console.log('Upgraded model to 3.7-flash');
