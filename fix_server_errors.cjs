const fs = require('fs');
let content = fs.readFileSync('server.ts', 'utf8');

// Replace generic 500s with ones including the error message
content = content.replace(/res\.status\(500\)\.json\(\{ error: "([^"]+)" \}\);/g, 
  'res.status(500).json({ error: "$1", details: error instanceof Error ? error.message : String(error) });');

fs.writeFileSync('server.ts', content);
console.log('Fixed server.ts errors');
