import { GoogleGenAI } from "@google/genai";
async function test() {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  try {
    const res = await ai.models.generateContent({ model: "gemini-3.6-flash", contents: "test" });
    console.log("SUCCESS for gemini-3.6-flash");
  } catch (e) {
    console.log("ERROR for gemini-3.6-flash:", e.message);
  }
}
test();
