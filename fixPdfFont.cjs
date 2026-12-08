const fs = require('fs');
let content = fs.readFileSync('src/utils/pdfHelper.ts', 'utf8');

// Replace the font URL with a CDN link to the full Roboto font
content = content.replace(
  "'https://fonts.gstatic.com/s/roboto/v30/KFOmCnqEu92Fr1Me5WZLCzYlKw.ttf'",
  "'https://cdnjs.cloudflare.com/ajax/libs/pdfmake/0.2.7/fonts/Roboto/Roboto-Regular.ttf'"
);

fs.writeFileSync('src/utils/pdfHelper.ts', content);
console.log('Fixed PDF font URL to include Vietnamese characters');
