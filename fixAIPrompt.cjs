const fs = require('fs');

let content = fs.readFileSync('server.ts', 'utf8');

const oldPromptPart1 = `CRITICAL RULES FOR DRIVER NAMES:
1. Our fleet drivers are ONLY: Thắng, Sương, Thuận, Tình, Hưng, Tường. (Note: If driver name is "Tính" or "Tỉnh", standardize it to "Tình").
2. If the driver is written as "Khách", "khách", output exactly "Khách".
3. If the driver field contains "u", "ư", "〃", '"', or any ditto mark, it means it is the EXACT SAME driver as the row immediately above it (even if the above row was "Khách").
4. If the driver field is COMPLETELY BLANK/EMPTY, output exactly "Chưa xếp xe". DO NOT assume it's the same as the row above if it is blank.

For each trip, include: date (YYYY-MM-DD), driver (string), tripNumber (integer, 1 for C1, 2 for C2, etc.), bags (integer, number of bags), customerName (string), customerId (string - match carefully from the list below based on abbreviations or short names), distanceKm (integer), warehouse (string, extract the warehouse from the first column if present. e.g. A, B, C. If multiple letters like AC, standardize it to "A C", for ABC standardize to "A B C", for A standardize to "A", etc).`;

const newPromptPart1 = `CRITICAL EXTRACTION RULES:
1. STRICT ROW-BY-ROW: Each handwritten row in the image MUST correspond to exactly ONE trip object in the JSON array. Do not duplicate rows, and do not skip rows.
2. DRIVER NAMES: Read the driver name from the second column carefully. Pay very close attention to handwriting to distinguish between "Tình" and "Hưng". Our fleet drivers are ONLY: Thắng, Sương, Thuận, Tình, Hưng, Tường. (If name is "Tính" or "Tỉnh", output "Tình").
3. "KHÁCH": If the driver is written as "Khách", "khách", output exactly "Khách".
4. DITTO MARKS: If the driver field contains "u", "ư", "〃", '"', or any ditto mark, it means it is the EXACT SAME driver as the row immediately above it.
5. BLANK DRIVER: If the driver field is COMPLETELY BLANK/EMPTY, output exactly "Chưa xếp xe". DO NOT assume it's the same as the row above if it is blank.

For each trip, include: date (YYYY-MM-DD), driver (string), tripNumber (integer, 1 for C1, 2 for C2, etc. If missing, default to 1), bags (integer, number of bags), customerName (string), customerId (string - match carefully from the list below based on abbreviations or short names), distanceKm (integer), warehouse (string, extract the warehouse from the first column if present. e.g. A, B, C. If multiple letters like AC, standardize it to "A C", for ABC standardize to "A B C", for A standardize to "A", etc).`;

content = content.replace(oldPromptPart1, newPromptPart1);

fs.writeFileSync('server.ts', content);
console.log('Fixed AI prompt in server.ts');
