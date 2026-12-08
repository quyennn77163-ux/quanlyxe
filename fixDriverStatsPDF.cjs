const fs = require('fs');

let content = fs.readFileSync('src/pages/DriverStats.tsx', 'utf8');

// Add import
content = content.replace(
  "import jsPDF from 'jspdf';",
  "import jsPDF from 'jspdf';\nimport { getPdfDoc } from '../utils/pdfHelper';"
);

// Fix first export PDF
content = content.replace(
  `  const handleExportPDF = () => {
    const doc = new jsPDF();`,
  `  const handleExportPDF = async () => {
    const doc = await getPdfDoc();`
);
content = content.replace(
  `styles: { fontSize: 8, font: 'helvetica' },`,
  `styles: { fontSize: 8, font: 'Roboto' },`
);


fs.writeFileSync('src/pages/DriverStats.tsx', content);
console.log('Fixed DriverStats PDF font');
