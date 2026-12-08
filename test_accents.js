const removeAccents = (str) => {
        if (!str) return '';
        return str
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/đ/g, 'd')
          .replace(/Đ/g, 'D')
          .replace(/\s+/g, ' ')
          .toLowerCase()
          .trim();
      };
console.log(removeAccents('Mã KH'));
console.log(removeAccents('Tên KH'));
console.log(removeAccents('Địa chỉ'));
