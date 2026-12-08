const fs = require('fs');
let code = fs.readFileSync('src/types.ts', 'utf8');

code = code.replace(
  "warehouse?: string;",
  "warehouse?: string;\n  isTransfer?: boolean;\n  transferDriver?: string;"
);

fs.writeFileSync('src/types.ts', code);
console.log('done types');
