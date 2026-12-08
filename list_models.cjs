const { GoogleGenAI } = require("@google/genai");

async function run() {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const response = await ai.models.generateContent({
      model: "gemini-1.5-flash-8b",
      contents: "hello"
  });
  console.log(response.text);
}
run().catch(console.error);
