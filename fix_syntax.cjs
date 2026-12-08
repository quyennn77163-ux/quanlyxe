const fs = require('fs');
const glob = require('fs').readdirSync;

function fixFiles(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = dir + '/' + file;
    if (fs.statSync(fullPath).isDirectory()) {
      fixFiles(fullPath);
    } else if (fullPath.endsWith('.tsx') && !fullPath.includes('node_modules')) {
      let content = fs.readFileSync(fullPath, 'utf8');
      
      const regex = /" dark:([a-z0-9:-]+)/g;
      content = content.replace(regex, ' dark:$1"');
      
      const regex2 = /} dark:([a-z0-9:-]+)/g;
      content = content.replace(regex2, ' dark:$1}');

      // Some might have been like `text-slate-800\n`
      
      // Let's also fix the specific error in Customers.tsx:
      // c.code dark:text-slate-300 ||
      content = content.replace(/c\.code dark:text-slate-300/g, 'c.code');
      // {showAddress && ( dark:text-slate-100
      content = content.replace(/\n\s*dark:text-slate-100/g, '');
      
      fs.writeFileSync(fullPath, content);
    }
  }
}

fixFiles('src');
console.log('Fixed syntax');
