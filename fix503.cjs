const fs = require('fs');

let content = fs.readFileSync('server.ts', 'utf8');

// The extract-trips retry block
content = content.replace(
  `      } catch (err: any) {
        if (err.message && err.message.includes("429") && retries > 1) {
          retries--;
          await new Promise(r => setTimeout(r, 2000));
        } else {
          throw err;
        }
      }`,
  `      } catch (err: any) {
        if (err.message && (err.message.includes("429") || err.message.includes("503")) && retries > 1) {
          console.warn("API 429/503 encountered, retrying in 3s...", err.message);
          retries--;
          await new Promise(r => setTimeout(r, 3000));
        } else {
          throw err;
        }
      }`
);

// The calculate-distance retry block
content = content.replace(
  `        } catch (err: any) {
          if (err.message && err.message.includes("429") && retries > 1) {
            retries--;
            await new Promise(r => setTimeout(r, 2000));
          } else {
            aiFailed = true;
            console.error("AI distance extraction failed:", err);
            break;
          }
        }`,
  `        } catch (err: any) {
          if (err.message && (err.message.includes("429") || err.message.includes("503")) && retries > 1) {
            console.warn("API 429/503 encountered for distance calculation, retrying in 2s...", err.message);
            retries--;
            await new Promise(r => setTimeout(r, 2000));
          } else {
            aiFailed = true;
            console.error("AI distance extraction failed:", err);
            break;
          }
        }`
);

fs.writeFileSync('server.ts', content);
console.log('Fixed 503 handling');
