const fs = require('fs');
let content = fs.readFileSync('src/pages/Customers.tsx', 'utf8');

const oldExtraction = `      const extractedCustomers: {id: string, code?: string, name: string, address: string}[] = [];
      
      for (let i = headerRowIndex + 1; i < jsonData.length; i++) {
         const row = jsonData[i] as any[];
         if (!row || row.length === 0) continue;
         
         // Fix out of bounds or empty cells
         const code = row[colCode] ? row[colCode].toString().trim() : '';
         const name = row[colName] ? row[colName].toString().trim() : '';
         const address = row[colAddress] ? row[colAddress].toString().trim() : '';
         
         if (name || address) {
            extractedCustomers.push({
               id: crypto.randomUUID(),
               code,
               name: name || 'Không có tên',
               address: address || ''
            });
         }
      }`;

const newExtraction = `      const extractedCustomers: {id: string, code?: string, name: string, address: string}[] = [];
      const finalCustomers: any[] = [];
      const customersToFetch: any[] = [];
      
      for (let i = headerRowIndex + 1; i < jsonData.length; i++) {
         const row = jsonData[i] as any[];
         if (!row || row.length === 0) continue;
         
         // Fix out of bounds or empty cells
         const code = row[colCode] ? row[colCode].toString().trim() : '';
         const name = row[colName] ? row[colName].toString().trim() : '';
         const address = row[colAddress] ? row[colAddress].toString().trim() : '';
         
         if (name || address) {
            extractedCustomers.push({
               id: crypto.randomUUID(),
               code,
               name: name || 'Không có tên',
               address: address || ''
            });
         }
      }

      for (const parsed of extractedCustomers) {
         const existing = customers.find(c => c.code === parsed.code && c.name === parsed.name && c.address === parsed.address);
         if (existing && existing.distanceKm > 0) {
             finalCustomers.push({ ...parsed, distanceKm: existing.distanceKm });
         } else {
             customersToFetch.push(parsed);
         }
      }`;

content = content.replace(oldExtraction, newExtraction);


const oldFetchLogic = `      setUploadProgress({ processed: 0, total: extractedCustomers.length });
      
      const finalCustomers: any[] = [];
      const chunkSize = 20; // Process 50 per request to avoid backend timeout and show progress
      
      for (let i = 0; i < extractedCustomers.length; i += chunkSize) {
         const chunk = extractedCustomers.slice(i, i + chunkSize);`;

const newFetchLogic = `      setUploadProgress({ processed: 0, total: customersToFetch.length });
      
      const chunkSize = 20; // Process 20 per request
      
      for (let i = 0; i < customersToFetch.length; i += chunkSize) {
         const chunk = customersToFetch.slice(i, i + chunkSize);`;

content = content.replace(oldFetchLogic, newFetchLogic);

const oldProgress = `setUploadProgress({ processed: Math.min(i + chunkSize, extractedCustomers.length), total: extractedCustomers.length });
            
            // Wait 2 seconds to avoid rate limits
            if (i + chunkSize < extractedCustomers.length) {`;

const newProgress = `setUploadProgress({ processed: Math.min(i + chunkSize, customersToFetch.length), total: customersToFetch.length });
            
            // Wait 2 seconds to avoid rate limits
            if (i + chunkSize < customersToFetch.length) {`;

content = content.replace(oldProgress, newProgress);

const oldSave = `      setCustomers(prev => {
        const next = [...prev];
        for (const newCust of finalCustomers) {`;

const newSave = `      setCustomers(prev => {
        const next = [...prev];
        for (const newCust of finalCustomers) {`;

// We don't need to change oldSave since finalCustomers will contain both skipped and fetched customers

fs.writeFileSync('src/pages/Customers.tsx', content);
