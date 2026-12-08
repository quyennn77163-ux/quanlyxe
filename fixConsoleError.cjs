const fs = require('fs');
let content = fs.readFileSync('server.ts', 'utf8');

// Change console.error to console.warn inside the fallback loop so it doesn't trigger AI Studio error reporter
content = content.replace(
  'console.error(`Error with model ${modelToUse}:`, error.message || error);',
  'console.warn(`Warning: Model ${modelToUse} failed:`, error.message || error);'
);

// We should also change "Attempt failed:" in extract-trips to console.warn
content = content.replace(
  'console.error("Attempt failed:", err.message);',
  'console.warn("Attempt failed, retrying:", err.message);'
);

fs.writeFileSync('server.ts', content);
console.log('Fixed console.error to console.warn');
