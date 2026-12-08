import { GoogleGenAI } from "@google/genai";
async function test() {
  const ai = new GoogleGenAI({ apiKey: undefined });
  try {
    await ai.models.generateContent({ model: "gemini-3.6-flash", contents: "test" });
    console.log("SUCCESS");
  } catch (e) {
    console.log("ERROR:", e.message);
  }
}
test();
