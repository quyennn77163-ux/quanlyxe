const { GoogleGenAI, Type } = require("@google/genai");

async function run() {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const prompt = `Calculate the driving distance from "VPPX+53V, Đường số 3, Dĩ An, Hồ Chí Minh, Việt Nam" to "219/43 DS5, BHH, Bình tân, Hồ Chí Minh".
Return ONLY a valid JSON array of objects. Example:
[{"id": "1", "distanceKm": 26}]
Do not include markdown blocks. Just the JSON.`;
  const response = await ai.models.generateContent({
      model: "gemini-flash-latest",
      contents: prompt,
      config: {
          tools: [{ googleSearch: {} }]
      }
  });
  console.log(response.text);
}
run().catch(console.error);
