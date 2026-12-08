const fs = require('fs');

function revertFiles(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = dir + '/' + file;
    if (fs.statSync(fullPath).isDirectory()) {
      revertFiles(fullPath);
    } else if (fullPath.endsWith('.tsx') && !fullPath.includes('node_modules')) {
      let content = fs.readFileSync(fullPath, 'utf8');
      
      const darkClasses = [
        ' dark:bg-slate-800',
        ' dark:bg-slate-900',
        ' dark:bg-slate-700',
        ' dark:border-slate-700',
        ' dark:border-slate-600',
        ' dark:text-slate-100',
        ' dark:text-slate-200',
        ' dark:text-slate-300',
        ' dark:text-slate-400',
      ];
      
      for (const cls of darkClasses) {
        // use regex to remove it globally
        const re = new RegExp(cls, 'g');
        content = content.replace(re, '');
      }
      
      fs.writeFileSync(fullPath, content);
    }
  }
}

revertFiles('src');
console.log('Reverted bad dark mode classes');
