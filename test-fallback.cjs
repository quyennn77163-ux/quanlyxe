const { GoogleGenAI, Type } = require("@google/genai");
require("dotenv").config();
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

async function generateContentWithFallback(requestOptions, maxRetries = 3) {
  const modelsToTry = ["gemini-3.7-flash", "gemini-3.5-flash", "gemini-2.5-flash"];
  let lastError;
  
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    const modelToUse = modelsToTry[Math.min(attempt, modelsToTry.length - 1)];
    try {
      console.log(`Trying model ${modelToUse} (Attempt ${attempt + 1}/${maxRetries})...`);
      const response = await ai.models.generateContent({
        ...requestOptions,
        model: modelToUse
      });
      return response;
    } catch (error) {
      console.error(`Error with model ${modelToUse}:`, error.message || error);
      lastError = error;
      
      if (attempt < maxRetries - 1) {
        let delayMs = 1000;
        console.log(`Waiting ${delayMs}ms before retry...`);
        await new Promise(resolve => setTimeout(resolve, delayMs));
      }
    }
  }
  throw lastError;
}

generateContentWithFallback({
  model: "gemini-3.7-flash",
  contents: [{ text: "Hello" }]
}).then(res => console.log("Success!", res.text)).catch(e => console.log("Final error:", e.message));
