const fs = require('fs');

let content = fs.readFileSync('server.ts', 'utf8');

// The extract-trips retry block
content = content.replace(
  `        } catch (err: any) {
          if (err.message && err.message.includes("429") && retries > 1) {
            let delayMs = 5000;`,
  `        } catch (err: any) {
          if (err.message && (err.message.includes("429") || err.message.includes("503") || err.message.includes("high demand")) && retries > 1) {
            let delayMs = 5000;`
);

fs.writeFileSync('server.ts', content);
console.log('Fixed 503 handling correctly');
