const { GoogleGenAI } = require("@google/genai");
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
async function test() {
  const response = await ai.models.list();
  console.log(response.pageInternal.map(m => m.name).join("\n"));
}
test();
