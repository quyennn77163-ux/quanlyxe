import jsPDF, { jsPDFOptions } from 'jspdf';

let cachedFontBase64: string | null = null;
let cachedFontBoldBase64: string | null = null;

export const getPdfDoc = async (options?: jsPDFOptions): Promise<jsPDF> => {
  const doc = new jsPDF(options || { orientation: 'portrait', unit: 'mm', format: 'a4' });
  
  try {
    if (!cachedFontBase64) {
      const response = await fetch('https://cdnjs.cloudflare.com/ajax/libs/pdfmake/0.2.7/fonts/Roboto/Roboto-Regular.ttf');
      const arrayBuffer = await response.arrayBuffer();
      
      let binary = '';
      const bytes = new Uint8Array(arrayBuffer);
      for (let i = 0; i < bytes.byteLength; i++) {
        binary += String.fromCharCode(bytes[i]);
      }
      cachedFontBase64 = window.btoa(binary);
    }

    if (!cachedFontBoldBase64) {
      const responseBold = await fetch('https://cdnjs.cloudflare.com/ajax/libs/pdfmake/0.2.7/fonts/Roboto/Roboto-Medium.ttf');
      const arrayBufferBold = await responseBold.arrayBuffer();
      
      let binaryBold = '';
      const bytesBold = new Uint8Array(arrayBufferBold);
      for (let i = 0; i < bytesBold.byteLength; i++) {
        binaryBold += String.fromCharCode(bytesBold[i]);
      }
      cachedFontBoldBase64 = window.btoa(binaryBold);
    }
    
    doc.addFileToVFS('Roboto-Regular.ttf', cachedFontBase64);
    doc.addFont('Roboto-Regular.ttf', 'Roboto', 'normal');
    
    doc.addFileToVFS('Roboto-Medium.ttf', cachedFontBoldBase64);
    doc.addFont('Roboto-Medium.ttf', 'Roboto', 'bold');
    
    doc.setFont('Roboto');
  } catch (err) {
    console.error('Could not load custom font, falling back to default', err);
  }
  
  return doc;
};
