const fs = require('fs');

let content = fs.readFileSync('src/pages/Trips.tsx', 'utf8');

content = content.replace(
  `      } catch (err) {
        console.error('Error extracting trips:', err);
        alert('Lỗi khi đọc dữ liệu từ ảnh. Vui lòng thử lại.');
      } finally {`,
  `      } catch (err: any) {
        console.error('Error extracting trips:', err);
        if (err.message && (err.message.includes("503") || err.message.includes("high demand") || err.message.includes("UNAVAILABLE"))) {
           alert('Máy chủ AI hiện đang quá tải do nhu cầu cao (Lỗi 503). Vui lòng thử lại sau vài giây!');
        } else {
           alert('Lỗi khi đọc dữ liệu từ ảnh. Vui lòng thử lại.');
        }
      } finally {`
);

fs.writeFileSync('src/pages/Trips.tsx', content);
console.log('Fixed client error message for 503');
