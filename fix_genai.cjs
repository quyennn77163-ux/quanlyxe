const fs = require('fs');
let content = fs.readFileSync('server.ts', 'utf8');

content = content.replace(
  /const ai = new GoogleGenAI\(\{ apiKey: process\.env\.GEMINI_API_KEY \}\);/,
  'const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY, httpOptions: { timeout: 120000 } });'
);

fs.writeFileSync('server.ts', content);
