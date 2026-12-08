const fs = require('fs');
let css = fs.readFileSync('src/index.css', 'utf8');

const darkOverrides = `
:root.dark {
  --color-white: #1e293b; /* maps to slate-800 */
  --color-slate-50: #0f172a; /* maps to slate-900 */
  --color-slate-100: #1e293b;
  --color-slate-200: #334155;
  --color-slate-300: #475569;
  --color-slate-400: #94a3b8;
  --color-slate-500: #cbd5e1;
  --color-slate-600: #e2e8f0;
  --color-slate-700: #f1f5f9;
  --color-slate-800: #f8fafc;
  --color-slate-900: #ffffff;
}
`;

if (!css.includes(':root.dark')) {
  css = css + '\n' + darkOverrides;
  fs.writeFileSync('src/index.css', css);
  console.log('Added dark overrides to css');
}
