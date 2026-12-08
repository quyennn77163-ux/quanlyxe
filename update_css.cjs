const fs = require('fs');
let content = fs.readFileSync('src/index.css', 'utf8');

const themeVars = `
@theme {
  --color-primary-50: var(--theme-50);
  --color-primary-100: var(--theme-100);
  --color-primary-200: var(--theme-200);
  --color-primary-300: var(--theme-300);
  --color-primary-400: var(--theme-400);
  --color-primary-500: var(--theme-500);
  --color-primary-600: var(--theme-600);
  --color-primary-700: var(--theme-700);
  --color-primary-800: var(--theme-800);
  --color-primary-900: var(--theme-900);
}

:root {
  /* Emerald */
  --theme-50: #ecfdf5;
  --theme-100: #d1fae5;
  --theme-200: #a7f3d0;
  --theme-300: #6ee7b7;
  --theme-400: #34d399;
  --theme-500: #10b981;
  --theme-600: #059669;
  --theme-700: #047857;
  --theme-800: #065f46;
  --theme-900: #064e3b;
}

:root[data-theme="purple"] {
  --theme-50: #f3e8ff;
  --theme-100: #e9d5ff;
  --theme-200: #d8b4fe;
  --theme-300: #c084fc;
  --theme-400: #a855f7;
  --theme-500: #9333ea;
  --theme-600: #A05AFF;
  --theme-700: #7e22ce;
  --theme-800: #6b21a8;
  --theme-900: #581c87;
}

:root[data-theme="skydash"] {
  --theme-50: #eef2ff;
  --theme-100: #e0e7ff;
  --theme-200: #c7d2fe;
  --theme-300: #a5b4fc;
  --theme-400: #818cf8;
  --theme-500: #6366f1;
  --theme-600: #4B49AC;
  --theme-700: #4338ca;
  --theme-800: #3730a3;
  --theme-900: #312e81;
}

:root[data-theme="staradmin"] {
  --theme-50: #fef8f4;
  --theme-100: #fdf0e6;
  --theme-200: #fbdfc9;
  --theme-300: #f9c7a2;
  --theme-400: #f6ab73;
  --theme-500: #F29F67;
  --theme-600: #e88241;
  --theme-700: #c2612b;
  --theme-800: #1E1E2C;
  --theme-900: #14141d;
}

:root[data-theme="azia"] {
  --theme-50: #f5f3ff;
  --theme-100: #ede9fe;
  --theme-200: #ddd6fe;
  --theme-300: #c4b5fd;
  --theme-400: #a78bfa;
  --theme-500: #8b5cf6;
  --theme-600: #6F42C1;
  --theme-700: #5b21b6;
  --theme-800: #4c1d95;
  --theme-900: #3b0764;
}

`;

if (!content.includes('@theme {')) {
  content = content.replace('@import "tailwindcss";', '@import "tailwindcss";\n' + themeVars);
  fs.writeFileSync('src/index.css', content);
  console.log("Updated index.css");
} else {
  console.log("Already updated");
}
