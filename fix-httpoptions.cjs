const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

// Restore models
code = code.replace(
  'const modelsToTry = ["gemini-2.5-flash", "gemini-2.0-flash", "gemini-1.5-flash"];',
  'const modelsToTry = ["gemini-3.7-flash", "gemini-3.5-flash", "gemini-3.6-flash"];'
);

// Remove httpOptions from config
code = code.replace(/,\s*httpOptions:\s*{\s*timeout:\s*120000\s*}\s*\/\/[^\n]*/g, '');
code = code.replace(/,\s*httpOptions:\s*{\s*timeout:\s*120000\s*}\s*/g, '');

fs.writeFileSync('server.ts', code);
console.log('patched server.ts httpOptions and models');
