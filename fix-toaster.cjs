const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

if (!code.includes("import { Toaster } from 'react-hot-toast';")) {
  code = code.replace(
    "import React, { useState } from 'react';",
    "import React, { useState } from 'react';\nimport { Toaster } from 'react-hot-toast';"
  );
  fs.writeFileSync('src/App.tsx', code);
  console.log('Fixed Toaster import');
}
