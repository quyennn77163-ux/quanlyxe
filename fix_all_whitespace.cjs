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
      
      const regex = /<\/td>[ \t]+<td/g;
      content = content.replace(regex, '</td>\n<td');
      
      fs.writeFileSync(fullPath, content);
    }
  }
}

fixFiles('src');
console.log('Fixed all whitespace');
