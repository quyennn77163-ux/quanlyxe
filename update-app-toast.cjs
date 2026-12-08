const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

if (!code.includes('import { Toaster } from')) {
  code = code.replace(
    "import React, { useState, useEffect } from 'react';",
    "import React, { useState, useEffect } from 'react';\nimport { Toaster } from 'react-hot-toast';"
  );
  
  // Add <Toaster /> inside the main div
  code = code.replace(
    '<div className="min-h-screen bg-slate-50 text-slate-800 font-sans flex flex-col md:flex-row">',
    '<div className="min-h-screen bg-slate-50 text-slate-800 font-sans flex flex-col md:flex-row">\n      <Toaster position="top-right" />'
  );
  
  fs.writeFileSync('src/App.tsx', code);
  console.log('App.tsx updated with Toaster');
}
