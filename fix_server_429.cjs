const fs = require('fs');
let content = fs.readFileSync('server.ts', 'utf8');

// 1. Increase chunk size
content = content.replace("const chunkSize = 25;", "const chunkSize = 100;");

// 2. Fix retry logic
const oldRetryLogic = `        } catch (err: any) {
          if (err.message && err.message.includes("429") && retries > 1) {
            console.log("Rate limited, retrying in 5 seconds...");
            await new Promise(r => setTimeout(r, 5000));
            retries--;
          } else {
            console.error("AI Generation Error in calculate-distances:", err);
            aiFailed = true;
            break;
          }
        }`;

const newRetryLogic = `        } catch (err: any) {
          if (err.message && err.message.includes("429") && retries > 1) {
            let delayMs = 5000;
            const match = err.message.match(/retry in (\\d+(?:\\.\\d+)?)s/i);
            if (match && match[1]) {
               delayMs = (parseFloat(match[1]) * 1000) + 2000; // wait extra 2 seconds
            } else {
               delayMs = 35000; // Default to 35s if can't parse
            }
            console.log(\`Rate limited, retrying in \${delayMs}ms...\`);
            await new Promise(r => setTimeout(r, delayMs));
            retries--;
          } else {
            console.error("AI Generation Error in calculate-distances:", err);
            aiFailed = true;
            break;
          }
        }`;

content = content.replace(oldRetryLogic, newRetryLogic);

fs.writeFileSync('server.ts', content);
