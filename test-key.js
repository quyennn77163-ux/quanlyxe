import { GoogleGenAI } from "@google/genai";
try {
  const ai = new GoogleGenAI({ apiKey: undefined });
  console.log("SUCCESS");
} catch (e) {
  console.log("ERROR:", e.message);
}
