const fs = require('fs');
let content = fs.readFileSync('server.ts', 'utf8');

const targetStr = `  app.post("/api/ai/dispatch-advice", async (req, res) => {
  try {
    const { stats, timeContext } = req.body;

    const prompt = \`Hãy đóng vai trò là một người quản lý điều phối xe xuất sắc. Dưới đây là thống kê khối lượng vận chuyển của các tài xế trong khoảng thời gian: \${timeContext}.

Dữ liệu thống kê:
\${JSON.stringify(stats, null, 2)}

Yêu cầu:
1. Phân tích tóm tắt: Đánh giá tổng quan về khối lượng (số bao và số tấn) của từng tài xế. Ai đi nhiều, ai đi ít? (Quy ước: 1 bao = 25kg, ví dụ 100 bao = 2500kg = 2.5 tấn).
2. Gợi ý điều phối cho tuần tiếp theo: Dựa vào nguyên tắc cân bằng công việc. Nếu tài xế nào đi nhiều trong khoảng thời gian này, hãy đề xuất giảm tải (xếp đi chuyến ít hơn hoặc nghỉ bù) vào tuần sau. Nếu tài xế nào đi ít, hãy đề xuất tăng cường (xếp đi chuyến nhiều hơn) vào tuần sau.
3. Trình bày bằng tiếng Việt, rõ ràng, dễ hiểu, sử dụng các gạch đầu dòng và bôi đậm những điểm quan trọng. Sử dụng định dạng Markdown. Không cần giải thích thêm.\`;

    const response = await ai.models.generateContent({
      model: "gemini-2.0-flash",
      contents: [{ role: "user", parts: [{ text: prompt }] }],
    });

    res.json({ advice: response.text });
  } catch (error) {
    console.error("AI Error:", error);
    res.status(500).json({ error: "Failed to generate advice" });
  }
});
`;

content = content.replace(targetStr, "");
content = content.replace("async function startServer() {", targetStr + "\nasync function startServer() {");

fs.writeFileSync('server.ts', content);
