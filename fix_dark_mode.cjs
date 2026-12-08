const fs = require('fs');
const glob = require('fs').readdirSync;

function updateFiles(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = dir + '/' + file;
    if (fs.statSync(fullPath).isDirectory()) {
      updateFiles(fullPath);
    } else if (fullPath.endsWith('.tsx') && !fullPath.includes('node_modules')) {
      let content = fs.readFileSync(fullPath, 'utf8');
      
      // bg-white -> bg-white dark:bg-slate-800
      content = content.replace(/bg-white([^ ]*)/g, (match) => match.includes('dark:') ? match : match + ' dark:bg-slate-800');
      
      // bg-slate-50 -> bg-slate-50 dark:bg-slate-900
      content = content.replace(/bg-slate-50([^/])/g, (match) => match.includes('dark:') ? match : match.substring(0, match.length-1) + ' dark:bg-slate-900' + match.charAt(match.length-1));
      
      // bg-slate-100 -> bg-slate-100 dark:bg-slate-800
      content = content.replace(/bg-slate-100([^/])/g, (match) => match.includes('dark:') ? match : match.substring(0, match.length-1) + ' dark:bg-slate-700' + match.charAt(match.length-1));
      
      // border-slate-200 -> border-slate-200 dark:border-slate-700
      content = content.replace(/border-slate-200([^ ]*)/g, (match) => match.includes('dark:') ? match : match + ' dark:border-slate-700');
      
      // border-slate-300 -> border-slate-300 dark:border-slate-600
      content = content.replace(/border-slate-300([^ ]*)/g, (match) => match.includes('dark:') ? match : match + ' dark:border-slate-600');
      
      // text-slate-800 -> text-slate-800 dark:text-slate-100
      content = content.replace(/text-slate-800([^ ]*)/g, (match) => match.includes('dark:') ? match : match + ' dark:text-slate-100');
      
      // text-slate-700 -> text-slate-700 dark:text-slate-200
      content = content.replace(/text-slate-700([^ ]*)/g, (match) => match.includes('dark:') ? match : match + ' dark:text-slate-200');
      
      // text-slate-600 -> text-slate-600 dark:text-slate-300
      content = content.replace(/text-slate-600([^ ]*)/g, (match) => match.includes('dark:') ? match : match + ' dark:text-slate-300');
      
      // text-slate-500 -> text-slate-500 dark:text-slate-400
      content = content.replace(/text-slate-500([^ ]*)/g, (match) => match.includes('dark:') ? match : match + ' dark:text-slate-400');

      fs.writeFileSync(fullPath, content);
    }
  }
}

updateFiles('src');
console.log('Dark mode classes added');
