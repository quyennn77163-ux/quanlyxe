const fs = require('fs');
let content = fs.readFileSync('server.ts', 'utf8');

const fallbackCode = `
async function generateContentWithFallback(requestOptions: any, maxRetries = 3) {
  const modelsToTry = ["gemini-3.7-flash", "gemini-3.5-flash", "gemini-2.5-flash"];
  let lastError;
  
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    // Switch models on subsequent attempts
    const modelToUse = modelsToTry[Math.min(attempt, modelsToTry.length - 1)];
    try {
      console.log(\`Trying model \${modelToUse} (Attempt \${attempt + 1}/\${maxRetries})...\`);
      const response = await ai.models.generateContent({
        ...requestOptions,
        model: modelToUse
      });
      return response;
    } catch (error: any) {
      console.error(\`Error with model \${modelToUse}:\`, error.message || error);
      lastError = error;
      
      if (attempt < maxRetries - 1) {
        let delayMs = 3000;
        if (error.message && (error.message.includes("429") || error.message.includes("503") || error.message.includes("high demand"))) {
           delayMs = 8000 + Math.floor(Math.random() * 4000); // 8-12 seconds jitter
        }
        console.log(\`Waiting \${delayMs}ms before retry...\`);
        await new Promise(resolve => setTimeout(resolve, delayMs));
      }
    }
  }
  throw lastError;
}
`;

content = content.replace('const PORT = 3000;', fallbackCode + '\nconst PORT = 3000;');

fs.writeFileSync('server.ts', content);
console.log('Inserted fallback function.');
