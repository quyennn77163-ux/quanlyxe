const fs = require('fs');
let content = fs.readFileSync('server.ts', 'utf8');

const targetStr = `    const response = await ai.models.generateContent({
      model: "gemini-flash-latest",
      contents: {
        parts: [
          {
            inlineData: {
              data: base64Data,
              mimeType: mimeType,
            },
          },
          {
            text: \`Extract the trip data from this image of a schedule/record. Return a JSON array of objects representing trips. For each trip, include: date (YYYY-MM-DD), driver (string), tripNumber (integer, 1 for C1, 2 for C2, etc.), bags (integer, number of bags), customerName (string), customerId (string - match carefully from the list below based on abbreviations or short names), distanceKm (integer). 
                        Customer List: \${customersStr}\`
          },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    date: { type: Type.STRING },
                    driver: { type: Type.STRING },
                    tripNumber: { type: Type.INTEGER },
                    bags: { type: Type.INTEGER },
                    customerName: { type: Type.STRING },
                    customerId: { type: Type.STRING },
                    distanceKm: { type: Type.INTEGER },
                  },
                  required: ["date", "driver", "tripNumber", "bags", "customerName", "customerId", "distanceKm"]
                }
              },
              httpOptions: { timeout: 25000 }
      }
    });

    const text = response.text || "[]";
    const data = JSON.parse(text);
    res.json(data);`;

const replacement = `
    let response;
    let retries = 3;
    while (retries > 0) {
      try {
        response = await ai.models.generateContent({
          model: "gemini-flash-latest",
          contents: {
            parts: [
              {
                inlineData: {
                  data: base64Data,
                  mimeType: mimeType,
                },
              },
              {
                text: \`Extract the trip data from this image of a schedule/record. Return a JSON array of objects representing trips. For each trip, include: date (YYYY-MM-DD), driver (string), tripNumber (integer, 1 for C1, 2 for C2, etc.), bags (integer, number of bags), customerName (string), customerId (string - match carefully from the list below based on abbreviations or short names), distanceKm (integer). 
                            Customer List: \${customersStr}\`
              },
            ],
          },
          config: {
            responseMimeType: "application/json",
            responseSchema: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        date: { type: Type.STRING },
                        driver: { type: Type.STRING },
                        tripNumber: { type: Type.INTEGER },
                        bags: { type: Type.INTEGER },
                        customerName: { type: Type.STRING },
                        customerId: { type: Type.STRING },
                        distanceKm: { type: Type.INTEGER },
                      },
                      required: ["date", "driver", "tripNumber", "bags", "customerName", "customerId", "distanceKm"]
                    }
                  }
          }
        });
        break; // Success
      } catch (err) {
        console.error("Attempt failed:", err.message);
        retries--;
        if (retries === 0) throw err;
        await new Promise(r => setTimeout(r, 10000));
      }
    }

    const text = response.text || "[]";
    const data = JSON.parse(text);
    res.json(data);
`;

content = content.replace(targetStr, replacement);
fs.writeFileSync('server.ts', content);
