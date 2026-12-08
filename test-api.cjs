const { GoogleGenAI } = require("@google/genai");
require("dotenv").config();
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

async function run() {
  const models = ["gemini-3.7-flash", "gemini-3.5-flash", "gemini-2.5-flash", "gemini-3.1-flash-lite"];
  for (const model of models) {
    try {
      console.log("Trying", model);
      const res = await ai.models.generateContent({
        model,
        contents: [{text: "Hello, reply with exactly 'ok'."}]
      });
      console.log(model, "Success:", res.text);
    } catch (e) {
      console.error(model, "Error:", e.message);
    }
  }
}
run();
