import { Vehicle, MaintenanceRecord, Trip, Customer } from '../types';
import { getLocalDateString } from './date';

export type ServiceLevel = 'level_1' | 'level_2' | 'level_3' | 'level_4' | 'level_5';

export interface ServiceItem {
  id: string;
  category: 'engine' | 'transmission' | 'brake_chassis' | 'electrical_filter' | 'inspection';
  name: string;
  action: 'replace' | 'clean_inspect' | 'lubricate' | 'calibrate';
  partName?: string;
  estimatedCostVnd: number;
}

export interface ServicePackage {
  level: ServiceLevel;
  levelName: string;
  intervalKm: number;
  description: string;
  summaryTitle: string;
  totalEstimatedCostVnd: number;
  items: ServiceItem[];
  technicianNotes: string;
}

export interface ManufacturerStandard {
  brandKey: string;
  brandName: string;
  standardName: string;
  recommendedOilViscosity: string;
  coolantType: string;
  gearOilType: string;
  notes: string;
  packages: Record<ServiceLevel, ServicePackage>;
}

// 1. Master standard packages for popular truck brands in Vietnam
export const HINO_STANDARD: ManufacturerStandard = {
  brandKey: 'Hino',
  brandName: 'Hino Motors',
  standardName: 'Tiêu chuẩn bảo dưỡng Hino Care (Hino 300 / 500 Series)',
  recommendedOilViscosity: 'Dầu động cơ Hino Genuine 15W-40 CI-4',
  coolantType: 'Hino Long Life Coolant (Xanh lam)',
  gearOilType: 'Hino Gear Oil GL-5 85W-140 / 80W-90',
  notes: 'Áp dụng cho dòng xe Hino Series 300 (3.5T - 5T) và Series 500 (8T - 15T)',
  packages: {
    level_1: {
      level: 'level_1',
      levelName: 'Cấp 1 - Thay nhớt & Lọc nhớt (Mỗi 7.000 km)',
      intervalKm: 7000,
      summaryTitle: 'Thay dầu nhớt động cơ & Lọc nhớt chính hãng',
      description: 'Quy chuẩn: 1 lần thay nhớt kèm 1 lần thay lọc nhớt chính hãng, vệ sinh lọc gió, siết ốc bánh xe, kiểm tra mức dầu phanh & nước làm mát.',
      totalEstimatedCostVnd: 1730000,
      technicianNotes: 'Dung tích nhớt: 12L - 16L tùy loại động cơ N04C hoặc J08E. Quy tắc bắt buộc: 1 lần thay nhớt đi kèm 1 lần thay lọc nhớt.',
      items: [
        { id: 'h1_1', category: 'engine', name: 'Dầu động cơ Hino 15W-40 CI-4 (14L)', action: 'replace', partName: 'Hino Genuine Engine Oil 15W40', estimatedCostVnd: 1120000 },
        { id: 'h1_oil_filter', category: 'engine', name: 'Lọc dầu nhớt động cơ Hino chính hãng', action: 'replace', partName: '15607-2190', estimatedCostVnd: 380000 },
        { id: 'h1_2', category: 'electrical_filter', name: 'Vệ sinh thổi bụi lọc gió động cơ', action: 'clean_inspect', estimatedCostVnd: 30000 },
        { id: 'h1_3', category: 'brake_chassis', name: 'Kiểm tra siết lực tắc-kê bánh xe & nhíp lá', action: 'clean_inspect', estimatedCostVnd: 50000 },
        { id: 'h1_4', category: 'inspection', name: 'Kiểm tra bổ sung nước làm mát, nước rửa kính', action: 'clean_inspect', estimatedCostVnd: 50000 },
        { id: 'h1_5', category: 'inspection', name: 'Công thợ thay nhớt & thay lọc nhớt', action: 'clean_inspect', estimatedCostVnd: 100000 }
      ]
    },
    level_2: {
      level: 'level_2',
      levelName: 'Cấp 2 - Trung tu nhỏ (Mỗi 10.000 km)',
      intervalKm: 10000,
      summaryTitle: 'Thay nhớt + Lọc nhớt + Tra mỡ gầm & Đảo lốp',
      description: 'Thay nhớt máy, thay lọc nhớt chính hãng Hino, bơm mỡ láp ngang & bi quang treo các-đăng, đảo lốp.',
      totalEstimatedCostVnd: 2450000,
      technicianNotes: 'Cần tra mỡ vào các vú mỡ trục chữ thập các-đăng và ắc phi-dê cầu trước.',
      items: [
        { id: 'h2_1', category: 'engine', name: 'Dầu động cơ Hino 15W-40 CI-4 (14L)', action: 'replace', estimatedCostVnd: 1120000 },
        { id: 'h2_2', category: 'engine', name: 'Lọc dầu nhớt động cơ chính hãng Hino', action: 'replace', partName: '15607-2190 / 15607-2281', estimatedCostVnd: 380000 },
        { id: 'h2_3', category: 'brake_chassis', name: 'Bơm mỡ bôi trơn trục các-đăng, ắc phi-dê, khớp rotuyn', action: 'lubricate', estimatedCostVnd: 150000 },
        { id: 'h2_4', category: 'brake_chassis', name: 'Đảo vị trí các bánh xe chống mòn vẹt', action: 'clean_inspect', estimatedCostVnd: 200000 },
        { id: 'h2_5', category: 'electrical_filter', name: 'Vệ sinh cốc lọc tách nước & kiểm tra phao cảnh báo nước', action: 'clean_inspect', estimatedCostVnd: 100000 },
        { id: 'h2_6', category: 'inspection', name: 'Kiểm tra ắc quy, hệ thống đèn còi & hành trình chân côn/phanh', action: 'clean_inspect', estimatedCostVnd: 150000 },
        { id: 'h2_7', category: 'inspection', name: 'Công thợ bảo dưỡng định kỳ Cấp 2', action: 'clean_inspect', estimatedCostVnd: 350000 }
      ]
    },
    level_3: {
      level: 'level_3',
      levelName: 'Cấp 3 - Trung tu lớn (Mỗi 20.000 km)',
      intervalKm: 20000,
      summaryTitle: 'Thay lọc nhiên liệu + Lọc gió + Bảo dưỡng phanh',
      description: 'Thay nhớt, lọc nhớt, thay lọc dầu Diesel (tinh + thô), thay lọc gió, tháo tăng-bua bảo dưỡng má phanh.',
      totalEstimatedCostVnd: 4850000,
      technicianNotes: 'Đặc biệt kiểm tra má phanh tang trống, láng đĩa/tăng bua nếu có gờ, xả air hệ thống dầu Diesel.',
      items: [
        { id: 'h3_1', category: 'engine', name: 'Dầu nhớt động cơ Hino 15W-40 (14L)', action: 'replace', estimatedCostVnd: 1120000 },
        { id: 'h3_2', category: 'engine', name: 'Lọc nhớt động cơ Hino chính hãng', action: 'replace', estimatedCostVnd: 380000 },
        { id: 'h3_3', category: 'engine', name: 'Lọc nhiên liệu Diesel (tinh + thô tách nước)', action: 'replace', partName: '23304-EV351', estimatedCostVnd: 750000 },
        { id: 'h3_4', category: 'electrical_filter', name: 'Ruột lọc gió động cơ Hino chính hãng', action: 'replace', partName: '17801-E0050', estimatedCostVnd: 550000 },
        { id: 'h3_5', category: 'brake_chassis', name: 'Bảo dưỡng hệ thống phanh 4 bánh (tháo tăng bua, vệ sinh má phanh)', action: 'clean_inspect', estimatedCostVnd: 850000 },
        { id: 'h3_6', category: 'brake_chassis', name: 'Bơm mỡ gầm toàn diện & kiểm tra rotuyn tay lái', action: 'lubricate', estimatedCostVnd: 200000 },
        { id: 'h3_7', category: 'inspection', name: 'Kiểm tra độ chụm góc đặt bánh xe', action: 'calibrate', estimatedCostVnd: 300000 },
        { id: 'h3_8', category: 'inspection', name: 'Công thợ bảo dưỡng định kỳ Cấp 3', action: 'clean_inspect', estimatedCostVnd: 700000 }
      ]
    },
    level_4: {
      level: 'level_4',
      levelName: 'Cấp 4 - Đại tu truyền động (Mỗi 40.000 km)',
      intervalKm: 40000,
      summaryTitle: 'Thay dầu hộp số + Dầu cầu + Nước làm mát + Dầu phanh',
      description: 'Thay toàn bộ dầu hộp số, dầu cầu vi sai, nước giải nhiệt động cơ, dầu trợ lực lái & dầu phanh.',
      totalEstimatedCostVnd: 8200000,
      technicianNotes: 'Dầu hộp số Hino Gear Oil 80W-90 (8-10L), Dầu cầu Hino GL-5 85W-140 (12-14L), Nước mát LLC Hino (16L).',
      items: [
        { id: 'h4_1', category: 'transmission', name: 'Dầu hộp số xe tải Hino Manual Trans Oil (10L)', action: 'replace', estimatedCostVnd: 1250000 },
        { id: 'h4_2', category: 'transmission', name: 'Dầu cầu vi sai Hino Heavy Duty GL-5 (14L)', action: 'replace', estimatedCostVnd: 1650000 },
        { id: 'h4_3', category: 'engine', name: 'Nước làm mát động cơ Hino LLC pha sẵn (16L)', action: 'replace', estimatedCostVnd: 960000 },
        { id: 'h4_4', category: 'brake_chassis', name: 'Dầu phanh & dầu trợ lực lái DOT4 / ATF Dexron III', action: 'replace', estimatedCostVnd: 450000 },
        { id: 'h4_5', category: 'engine', name: 'Gói bảo dưỡng máy (Dầu động cơ + 3 bộ lọc nhớt/dầu/gió)', action: 'replace', estimatedCostVnd: 2450000 },
        { id: 'h4_6', category: 'inspection', name: 'Cân chỉnh góc đặt bánh xe & kiểm tra bi moay-ơ bánh trước', action: 'calibrate', estimatedCostVnd: 450000 },
        { id: 'h4_7', category: 'inspection', name: 'Công thợ bảo dưỡng định kỳ Cấp 4 toàn diện', action: 'clean_inspect', estimatedCostVnd: 990000 }
      ]
    },
    level_5: {
      level: 'level_5',
      levelName: 'Cấp 5 - Mốc lớn tổng kiểm định (Mỗi 80.000 km)',
      intervalKm: 80000,
      summaryTitle: 'Cân chỉnh kim phun Common Rail + Vệ sinh EGR + Dây curoa',
      description: 'Kiểm tra cân chỉnh áp suất kim phun điện tử Common Rail, súc rửa van EGR, thay dây curoa tổng, kiểm tra lá côn.',
      totalEstimatedCostVnd: 14500000,
      technicianNotes: 'Kiểm tra thông số phun máy chẩn đoán Hino DX2. Vệ sinh muội than bám cổ hút và bộ trao đổi nhiệt EGR.',
      items: [
        { id: 'h5_1', category: 'engine', name: 'Kiểm tra & cân chỉnh lưu lượng kim phun Common Rail (4-6 kim)', action: 'calibrate', estimatedCostVnd: 3600000 },
        { id: 'h5_2', category: 'engine', name: 'Vệ sinh van EGR & két làm mát tuần hoàn khí xả', action: 'clean_inspect', estimatedCostVnd: 1400000 },
        { id: 'h5_3', category: 'engine', name: 'Thay bộ dây curoa tổng máy phát, máy lạnh, bơm nước', action: 'replace', estimatedCostVnd: 850000 },
        { id: 'h5_4', category: 'transmission', name: 'Kiểm tra độ mòn đĩa ma sát ly hợp & mâm ép bàn ép', action: 'clean_inspect', estimatedCostVnd: 650000 },
        { id: 'h5_5', category: 'transmission', name: 'Toàn bộ gói thay dầu mỡ cấp 4 (Hộp số, cầu, nước mát, dầu phanh, dầu máy)', action: 'replace', estimatedCostVnd: 6500000 },
        { id: 'h5_6', category: 'inspection', name: 'Công thợ chẩn đoán máy tính & cân chỉnh tổng thể Cấp 5', action: 'calibrate', estimatedCostVnd: 1500000 }
      ]
    }
  }
};

export const ISUZU_STANDARD: ManufacturerStandard = {
  brandKey: 'Isuzu',
  brandName: 'Isuzu Motors',
  standardName: 'Tiêu chuẩn bảo dưỡng Isuzu Blue Power (QKR / N-Series / FVR)',
  recommendedOilViscosity: 'Dầu động cơ Isuzu Besco 15W-40 Turbo / CJ-4',
  coolantType: 'Isuzu Long Life Coolant 50/50',
  gearOilType: 'Isuzu Besco Transaxle GL-4 / Gear Oil GL-5',
  notes: 'Áp dụng cho dòng xe Isuzu QKR (2.4T), Isuzu N-Series (3.5T - 5T), Isuzu FVR/FVM (8T - 15T)',
  packages: {
    level_1: {
      level: 'level_1',
      levelName: 'Cấp 1 - Thay nhớt & Lọc nhớt (Mỗi 7.000 km)',
      intervalKm: 7000,
      summaryTitle: 'Thay dầu máy Isuzu Besco & Lọc nhớt chính hãng',
      description: 'Quy chuẩn: 1 lần thay nhớt kèm 1 lần thay lọc nhớt chính hãng Isuzu Blue Power, vệ sinh lọc gió, kiểm tra rò rỉ dung dịch & bu-lông bánh xe.',
      totalEstimatedCostVnd: 1600000,
      technicianNotes: 'Dung tích nhớt: 10L - 14L tùy dòng động cơ 4JJ1 hoặc 6HK1. Quy tắc bắt buộc: 1 lần thay nhớt đi kèm 1 lần thay lọc nhớt.',
      items: [
        { id: 'iz1_1', category: 'engine', name: 'Dầu động cơ Isuzu Besco 15W-40 (12L)', action: 'replace', estimatedCostVnd: 1050000 },
        { id: 'iz1_oil_filter', category: 'engine', name: 'Lọc dầu nhớt động cơ Isuzu Genuine', action: 'replace', partName: '8-97148801-1', estimatedCostVnd: 350000 },
        { id: 'iz1_2', category: 'electrical_filter', name: 'Thổi bụi làm sạch lọc gió động cơ', action: 'clean_inspect', estimatedCostVnd: 30000 },
        { id: 'iz1_3', category: 'brake_chassis', name: 'Kiểm tra siết tắc-kê bánh xe & quang nhíp', action: 'clean_inspect', estimatedCostVnd: 50000 },
        { id: 'iz1_4', category: 'inspection', name: 'Kiểm tra mức nước làm mát, nước ắc quy & đèn báo taplo', action: 'clean_inspect', estimatedCostVnd: 40000 },
        { id: 'iz1_5', category: 'inspection', name: 'Công thợ thay nhớt & thay lọc nhớt', action: 'clean_inspect', estimatedCostVnd: 80000 }
      ]
    },
    level_2: {
      level: 'level_2',
      levelName: 'Cấp 2 - Trung tu nhỏ (Mỗi 10.000 km)',
      intervalKm: 10000,
      summaryTitle: 'Thay nhớt + Lọc nhớt + Tra mỡ láp các-đăng',
      description: 'Thay nhớt máy, thay lọc nhớt chính hãng Isuzu Genuine, tra mỡ các khớp cầu gầm xe, đảo lốp.',
      totalEstimatedCostVnd: 2300000,
      technicianNotes: 'Kiểm tra lực căng dây curoa điều hòa & máy phát.',
      items: [
        { id: 'iz2_1', category: 'engine', name: 'Dầu động cơ Isuzu Besco 15W-40 (12L)', action: 'replace', estimatedCostVnd: 1050000 },
        { id: 'iz2_2', category: 'engine', name: 'Lọc dầu nhớt động cơ Isuzu Genuine', action: 'replace', partName: '8-97148801-1', estimatedCostVnd: 350000 },
        { id: 'iz2_3', category: 'brake_chassis', name: 'Bơm mỡ gầm bôi trơn trục các-đăng & ắc phi-dê', action: 'lubricate', estimatedCostVnd: 150000 },
        { id: 'iz2_4', category: 'brake_chassis', name: 'Đảo bánh xe trước sau & kiểm tra áp suất lốp', action: 'clean_inspect', estimatedCostVnd: 180000 },
        { id: 'iz2_5', category: 'inspection', name: 'Kiểm tra hệ thống nạp điện bình ắc quy & dây điện khoang máy', action: 'clean_inspect', estimatedCostVnd: 150000 },
        { id: 'iz2_6', category: 'inspection', name: 'Công bảo dưỡng Cấp 2', action: 'clean_inspect', estimatedCostVnd: 420000 }
      ]
    },
    level_3: {
      level: 'level_3',
      levelName: 'Cấp 3 - Trung tu lớn (Mỗi 20.000 km)',
      intervalKm: 20000,
      summaryTitle: 'Thay lọc dầu Diesel + Lọc gió + Bảo dưỡng phanh',
      description: 'Thay nhớt máy, lọc nhớt, thay lọc dầu Diesel sơ cấp & thứ cấp, thay lọc gió, tháo tăng-bua vệ sinh má phanh.',
      totalEstimatedCostVnd: 4650000,
      technicianNotes: 'Đặc biệt quan trọng với hệ thống phun dầu điện tử Common Rail Isuzu: phải dùng lọc dầu chính hãng để tránh nghẹt béc.',
      items: [
        { id: 'iz3_1', category: 'engine', name: 'Dầu nhớt động cơ Isuzu Besco 15W-40 (12L)', action: 'replace', estimatedCostVnd: 1050000 },
        { id: 'iz3_2', category: 'engine', name: 'Lọc nhớt Isuzu Genuine', action: 'replace', estimatedCostVnd: 350000 },
        { id: 'iz3_3', category: 'engine', name: 'Bộ lọc nhiên liệu Isuzu (Lọc tinh + Lọc thô tách nước)', action: 'replace', partName: '8-98159693-0', estimatedCostVnd: 720000 },
        { id: 'iz3_4', category: 'electrical_filter', name: 'Lọc gió động cơ Isuzu chính hãng', action: 'replace', partName: '8-97062294-0', estimatedCostVnd: 520000 },
        { id: 'iz3_5', category: 'brake_chassis', name: 'Bảo dưỡng tháo tăng bua, vệ sinh má phanh & kiểm tra cupen', action: 'clean_inspect', estimatedCostVnd: 850000 },
        { id: 'iz3_6', category: 'brake_chassis', name: 'Bơm mỡ gầm toàn diện, kiểm tra các khớp rotuyn lái', action: 'lubricate', estimatedCostVnd: 200000 },
        { id: 'iz3_7', category: 'inspection', name: 'Chỉnh độ rơ vô lăng & góc đặt bánh trước', action: 'calibrate', estimatedCostVnd: 300000 },
        { id: 'iz3_8', category: 'inspection', name: 'Công thợ bảo dưỡng Cấp 3', action: 'clean_inspect', estimatedCostVnd: 660000 }
      ]
    },
    level_4: {
      level: 'level_4',
      levelName: 'Cấp 4 - Đại tu truyền động (Mỗi 40.000 km)',
      intervalKm: 40000,
      summaryTitle: 'Thay dầu số + Dầu cầu + Nước làm mát + Dầu phanh',
      description: 'Thay toàn bộ dầu hộp số Isuzu Besco Transaxle, dầu cầu sau GL-5, nước làm mát động cơ Isuzu LLC, dầu phanh/côn.',
      totalEstimatedCostVnd: 7800000,
      technicianNotes: 'Dầu hộp số (6-8L), dầu cầu (8-10L), nước mát Isuzu 50/50 (14L).',
      items: [
        { id: 'iz4_1', category: 'transmission', name: 'Dầu hộp số Isuzu Besco Transaxle (8L)', action: 'replace', estimatedCostVnd: 1150000 },
        { id: 'iz4_2', category: 'transmission', name: 'Dầu cầu vi sai Isuzu Besco Gear Oil GL-5 (10L)', action: 'replace', estimatedCostVnd: 1350000 },
        { id: 'iz4_3', category: 'engine', name: 'Nước làm mát Isuzu Long Life Coolant 50/50 (14L)', action: 'replace', estimatedCostVnd: 880000 },
        { id: 'iz4_4', category: 'brake_chassis', name: 'Dầu phanh và dầu ly hợp DOT3/DOT4 Isuzu', action: 'replace', estimatedCostVnd: 380000 },
        { id: 'iz4_5', category: 'engine', name: 'Trọn gói bảo dưỡng máy cấp 3 (Dầu máy + 3 lọc)', action: 'replace', estimatedCostVnd: 2350000 },
        { id: 'iz4_6', category: 'inspection', name: 'Kiểm tra xiết moay-ơ & cân chỉnh trục lái', action: 'calibrate', estimatedCostVnd: 450000 },
        { id: 'iz4_7', category: 'inspection', name: 'Công thợ bảo dưỡng Cấp 4 toàn diện', action: 'clean_inspect', estimatedCostVnd: 1240000 }
      ]
    },
    level_5: {
      level: 'level_5',
      levelName: 'Cấp 5 - Mốc lớn tổng kiểm định (Mỗi 80.000 km)',
      intervalKm: 80000,
      summaryTitle: 'Cân chỉnh kim phun Common Rail + Vệ sinh EGR/DPD + Côn',
      description: 'Kiểm tra cân chỉnh áp suất béc phun Common Rail, súc rửa bộ xử lý khí thải DPD/EGR, thay dây curoa tổng, kiểm tra lá côn.',
      totalEstimatedCostVnd: 13800000,
      technicianNotes: 'Chẩn đoán Isuzu G-IDSS đọc mã lỗi & test áp suất rail, kiểm tra nhiệt độ tái tạo bộ lọc DPD.',
      items: [
        { id: 'iz5_1', category: 'engine', name: 'Kiểm tra & cân chỉnh kim phun điện tử Common Rail Isuzu', action: 'calibrate', estimatedCostVnd: 3400000 },
        { id: 'iz5_2', category: 'engine', name: 'Vệ sinh van tuần hoàn khí xả EGR & sinh hàn EGR', action: 'clean_inspect', estimatedCostVnd: 1300000 },
        { id: 'iz5_3', category: 'engine', name: 'Thay dây curoa tổng máy nén ga & máy phát', action: 'replace', estimatedCostVnd: 780000 },
        { id: 'iz5_4', category: 'transmission', name: 'Kiểm tra độ dày đĩa ly hợp & mâm ép', action: 'clean_inspect', estimatedCostVnd: 600000 },
        { id: 'iz5_5', category: 'transmission', name: 'Toàn bộ gói thay dầu mỡ Cấp 4', action: 'replace', estimatedCostVnd: 6200000 },
        { id: 'iz5_6', category: 'inspection', name: 'Công chẩn đoán G-IDSS & bảo dưỡng tổng thể', action: 'calibrate', estimatedCostVnd: 1520000 }
      ]
    }
  }
};

export const HYUNDAI_STANDARD: ManufacturerStandard = {
  brandKey: 'Hyundai',
  brandName: 'Hyundai Commercial',
  standardName: 'Tiêu chuẩn bảo dưỡng Hyundai Truck & Bus (Mighty / HD Series)',
  recommendedOilViscosity: 'Dầu nhớt động cơ Diesel API CJ-4/CK-4 15W-40',
  coolantType: 'Hyundai Genuine Coolant Long Life',
  gearOilType: 'Hyundai Gear Oil GL-4 75W-90 / GL-5 85W-140',
  notes: 'Áp dụng cho dòng xe New Mighty 75S/110S/110XL (7T - 8T), HD120, HD260/HD320 (3 chân - 4 chân)',
  packages: {
    level_1: {
      level: 'level_1',
      levelName: 'Cấp 1 - Thay nhớt & Lọc nhớt (Mỗi 7.000 km)',
      intervalKm: 7000,
      summaryTitle: 'Thay dầu nhớt động cơ & Lọc nhớt Mobis chính hãng',
      description: 'Quy chuẩn: 1 lần thay nhớt kèm 1 lần thay lọc nhớt chính hãng Hyundai Mobis, vệ sinh lọc gió, kiểm tra rò rỉ dung dịch, siết ốc tắc-kê bánh xe.',
      totalEstimatedCostVnd: 1660000,
      technicianNotes: 'Dung tích nhớt máy: 13L - 18L tùy động cơ D4GA (Mighty) hoặc D6GA/D6AC (HD120/HD260). Quy tắc bắt buộc: 1 lần thay nhớt đi kèm 1 lần thay lọc nhớt.',
      items: [
        { id: 'hd1_1', category: 'engine', name: 'Dầu nhớt động cơ Hyundai Diesel 15W-40 (14L)', action: 'replace', estimatedCostVnd: 1100000 },
        { id: 'hd1_oil_filter', category: 'engine', name: 'Lọc nhớt động cơ Hyundai Mobis chính hãng', action: 'replace', partName: '26311-45001', estimatedCostVnd: 360000 },
        { id: 'hd1_2', category: 'electrical_filter', name: 'Vệ sinh thổi bụi lọc gió', action: 'clean_inspect', estimatedCostVnd: 30000 },
        { id: 'hd1_3', category: 'brake_chassis', name: 'Kiểm tra siết bu-lông bánh xe & nhíp gầm', action: 'clean_inspect', estimatedCostVnd: 50000 },
        { id: 'hd1_4', category: 'inspection', name: 'Kiểm tra nước giải nhiệt, dầu phanh', action: 'clean_inspect', estimatedCostVnd: 40000 },
        { id: 'hd1_5', category: 'inspection', name: 'Công thợ thay nhớt & thay lọc nhớt', action: 'clean_inspect', estimatedCostVnd: 80000 }
      ]
    },
    level_2: {
      level: 'level_2',
      levelName: 'Cấp 2 - Trung tu nhỏ (Mỗi 10.000 km)',
      intervalKm: 10000,
      summaryTitle: 'Thay nhớt + Lọc nhớt Mobis + Bơm mỡ gầm',
      description: 'Thay nhớt máy, thay lọc nhớt Hyundai Mobis, tra mỡ các khớp chữ thập các-đăng & đảo lốp.',
      totalEstimatedCostVnd: 2400000,
      technicianNotes: 'Tra mỡ các vú mỡ cầu trước, quang treo và thanh giằng ngang.',
      items: [
        { id: 'hd2_1', category: 'engine', name: 'Dầu nhớt động cơ Diesel 15W-40 (14L)', action: 'replace', estimatedCostVnd: 1100000 },
        { id: 'hd2_2', category: 'engine', name: 'Lọc nhớt động cơ Hyundai Mobis chính hãng', action: 'replace', partName: '26311-45001', estimatedCostVnd: 360000 },
        { id: 'hd2_3', category: 'brake_chassis', name: 'Bơm mỡ bôi trơn trục các-đăng & ắc phi-dê', action: 'lubricate', estimatedCostVnd: 150000 },
        { id: 'hd2_4', category: 'brake_chassis', name: 'Đảo lốp xe kiểm tra độ mòn hoa lốp', action: 'clean_inspect', estimatedCostVnd: 190000 },
        { id: 'hd2_5', category: 'electrical_filter', name: 'Xả nước và cặn bình lọc tách nước Diesel', action: 'clean_inspect', estimatedCostVnd: 80000 },
        { id: 'hd2_6', category: 'inspection', name: 'Kiểm tra hệ thống nạp ắc quy & đèn tín hiệu', action: 'clean_inspect', estimatedCostVnd: 120000 },
        { id: 'hd2_7', category: 'inspection', name: 'Công thợ Cấp 2', action: 'clean_inspect', estimatedCostVnd: 400000 }
      ]
    },
    level_3: {
      level: 'level_3',
      levelName: 'Cấp 3 - Trung tu lớn (Mỗi 20.000 km)',
      intervalKm: 20000,
      summaryTitle: 'Thay lọc nhiên liệu + Lọc gió + Bảo dưỡng phanh',
      description: 'Thay nhớt, lọc nhớt, thay lọc dầu Diesel Mobis (tinh + thô), thay lọc gió, bảo dưỡng tang trống phanh.',
      totalEstimatedCostVnd: 4750000,
      technicianNotes: 'Kiểm tra khe hở má phanh & độ rơ tay lái rotuyn ngang.',
      items: [
        { id: 'hd3_1', category: 'engine', name: 'Dầu nhớt động cơ Diesel 15W-40 (14L)', action: 'replace', estimatedCostVnd: 1100000 },
        { id: 'hd3_2', category: 'engine', name: 'Lọc nhớt động cơ Mobis', action: 'replace', estimatedCostVnd: 360000 },
        { id: 'hd3_3', category: 'engine', name: 'Bộ lọc nhiên liệu Diesel Hyundai Mobis (tinh + thô)', action: 'replace', partName: '31945-45000', estimatedCostVnd: 740000 },
        { id: 'hd3_4', category: 'electrical_filter', name: 'Lọc gió động cơ Hyundai Mobis', action: 'replace', partName: '28130-5H000', estimatedCostVnd: 540000 },
        { id: 'hd3_5', category: 'brake_chassis', name: 'Bảo dưỡng phanh 4 bánh (tháo tăng bua, vệ sinh má, xả bụi phanh)', action: 'clean_inspect', estimatedCostVnd: 880000 },
        { id: 'hd3_6', category: 'brake_chassis', name: 'Bơm mỡ toàn bộ hệ thống gầm', action: 'lubricate', estimatedCostVnd: 200000 },
        { id: 'hd3_7', category: 'inspection', name: 'Cân chỉnh độ chụm thước lái', action: 'calibrate', estimatedCostVnd: 300000 },
        { id: 'hd3_8', category: 'inspection', name: 'Công thợ bảo dưỡng Cấp 3', action: 'clean_inspect', estimatedCostVnd: 630000 }
      ]
    },
    level_4: {
      level: 'level_4',
      levelName: 'Cấp 4 - Đại tu truyền động (Mỗi 40.000 km)',
      intervalKm: 40000,
      summaryTitle: 'Thay dầu hộp số + Dầu cầu + Nước làm mát + Dầu phanh',
      description: 'Thay dầu hộp số, dầu cầu vi sai Hyundai Gear Oil, thay nước giải nhiệt động cơ, dầu phanh/côn.',
      totalEstimatedCostVnd: 8000000,
      technicianNotes: 'Dầu số (8L - 10L), Dầu cầu sau (12L - 14L), Nước mát Hyundai (16L).',
      items: [
        { id: 'hd4_1', category: 'transmission', name: 'Dầu hộp số xe tải Hyundai Manual Gear (10L)', action: 'replace', estimatedCostVnd: 1200000 },
        { id: 'hd4_2', category: 'transmission', name: 'Dầu cầu vi sai Hyundai Gear Oil GL-5 (14L)', action: 'replace', estimatedCostVnd: 1550000 },
        { id: 'hd4_3', category: 'engine', name: 'Nước làm mát Hyundai Long Life Coolant (16L)', action: 'replace', estimatedCostVnd: 920000 },
        { id: 'hd4_4', category: 'brake_chassis', name: 'Dầu phanh & trợ lực lái DOT4', action: 'replace', estimatedCostVnd: 420000 },
        { id: 'hd4_5', category: 'engine', name: 'Trọn gói dầu máy và 3 lọc Cấp 3', action: 'replace', estimatedCostVnd: 2400000 },
        { id: 'hd4_6', category: 'inspection', name: 'Kiểm tra siết bi moay-ơ & căn chỉnh góc lái', action: 'calibrate', estimatedCostVnd: 450000 },
        { id: 'hd4_7', category: 'inspection', name: 'Công thợ bảo dưỡng Cấp 4 toàn diện', action: 'clean_inspect', estimatedCostVnd: 1060000 }
      ]
    },
    level_5: {
      level: 'level_5',
      levelName: 'Cấp 5 - Mốc lớn tổng kiểm định (Mỗi 80.000 km)',
      intervalKm: 80000,
      summaryTitle: 'Cân chỉnh kim phun Common Rail + Vệ sinh EGR + Côn',
      description: 'Kiểm tra cân chỉnh áp suất kim phun động cơ D4GA/D6GA, vệ sinh cụm van EGR, thay dây curoa tổng, kiểm tra lá côn.',
      totalEstimatedCostVnd: 14800000,
      technicianNotes: 'Dùng thiết bị chẩn đoán Hyundai GDS Commercial đọc dữ liệu trực tiếp cảm biến & áp suất nhiên liệu.',
      items: [
        { id: 'hd5_1', category: 'engine', name: 'Kiểm tra cân chỉnh áp suất kim phun điện tử Common Rail', action: 'calibrate', estimatedCostVnd: 3800000 },
        { id: 'hd5_2', category: 'engine', name: 'Vệ sinh van EGR & đường ống hồi khí xả', action: 'clean_inspect', estimatedCostVnd: 1400000 },
        { id: 'hd5_3', category: 'engine', name: 'Thay dây curoa tổng động cơ', action: 'replace', estimatedCostVnd: 820000 },
        { id: 'hd5_4', category: 'transmission', name: 'Kiểm tra đĩa ma sát ly hợp & mâm ép', action: 'clean_inspect', estimatedCostVnd: 680000 },
        { id: 'hd5_5', category: 'transmission', name: 'Toàn bộ gói thay dầu mỡ Cấp 4', action: 'replace', estimatedCostVnd: 6490000 },
        { id: 'hd5_6', category: 'inspection', name: 'Công chẩn đoán GDS & hiệu chỉnh máy', action: 'calibrate', estimatedCostVnd: 1610000 }
      ]
    }
  }
};

export const THACO_STANDARD: ManufacturerStandard = {
  brandKey: 'Thaco',
  brandName: 'Thaco Truck / Ollin / Foton',
  standardName: 'Tiêu chuẩn bảo dưỡng Thaco Truck (Ollin / Forland / Auman)',
  recommendedOilViscosity: 'Dầu động cơ Diesel Caltex Delo 400 / Thaco 15W-40',
  coolantType: 'Thaco Truck Coolant LLC',
  gearOilType: 'Dầu truyền động Thaco Gear Oil GL-5 85W-140',
  notes: 'Áp dụng cho dòng xe Thaco Ollin (3.5T - 7T), Thaco Forland, Thaco Auman',
  packages: {
    level_1: {
      level: 'level_1',
      levelName: 'Cấp 1 - Thay nhớt & Lọc nhớt (Mỗi 7.000 km)',
      intervalKm: 7000,
      summaryTitle: 'Thay dầu nhớt động cơ Thaco & Lọc nhớt chính hãng',
      description: 'Quy chuẩn: 1 lần thay nhớt kèm 1 lần thay lọc nhớt chính hãng Thaco, vệ sinh lọc gió, siết tắc-kê bánh xe, kiểm tra nước làm mát.',
      totalEstimatedCostVnd: 1430000,
      technicianNotes: 'Dung tích nhớt máy 10L - 14L. Quy tắc bắt buộc: 1 lần thay nhớt đi kèm 1 lần thay lọc nhớt.',
      items: [
        { id: 'th1_1', category: 'engine', name: 'Dầu nhớt động cơ Thaco/Delo 15W-40 (12L)', action: 'replace', estimatedCostVnd: 980000 },
        { id: 'th1_oil_filter', category: 'engine', name: 'Lọc nhớt động cơ chính hãng Thaco', action: 'replace', estimatedCostVnd: 280000 },
        { id: 'th1_2', category: 'electrical_filter', name: 'Vệ sinh lọc gió', action: 'clean_inspect', estimatedCostVnd: 20000 },
        { id: 'th1_3', category: 'brake_chassis', name: 'Kiểm tra siết bu-lông tắc-kê bánh xe', action: 'clean_inspect', estimatedCostVnd: 40000 },
        { id: 'th1_4', category: 'inspection', name: 'Kiểm tra nước làm mát & đèn còi', action: 'clean_inspect', estimatedCostVnd: 30000 },
        { id: 'th1_5', category: 'inspection', name: 'Công thợ thay nhớt & thay lọc nhớt', action: 'clean_inspect', estimatedCostVnd: 80000 }
      ]
    },
    level_2: {
      level: 'level_2',
      levelName: 'Cấp 2 - Trung tu nhỏ (Mỗi 10.000 km)',
      intervalKm: 10000,
      summaryTitle: 'Thay nhớt + Lọc nhớt + Bơm mỡ gầm',
      description: 'Thay nhớt máy, thay lọc nhớt chính hãng Thaco, tra mỡ các khớp chữ thập các-đăng & đảo lốp.',
      totalEstimatedCostVnd: 2100000,
      technicianNotes: 'Bơm mỡ vú mỡ láp ngang & bi quang treo.',
      items: [
        { id: 'th2_1', category: 'engine', name: 'Dầu nhớt động cơ 15W-40 (12L)', action: 'replace', estimatedCostVnd: 980000 },
        { id: 'th2_2', category: 'engine', name: 'Lọc nhớt động cơ chính hãng Thaco', action: 'replace', estimatedCostVnd: 280000 },
        { id: 'th2_3', category: 'brake_chassis', name: 'Bơm mỡ gầm bôi trơn trục các-đăng', action: 'lubricate', estimatedCostVnd: 130000 },
        { id: 'th2_4', category: 'brake_chassis', name: 'Đảo bánh xe trước sau', action: 'clean_inspect', estimatedCostVnd: 160000 },
        { id: 'th2_5', category: 'inspection', name: 'Kiểm tra ắc quy & xả cặn cốc lọc tách nước', action: 'clean_inspect', estimatedCostVnd: 150000 },
        { id: 'th2_6', category: 'inspection', name: 'Công thợ Cấp 2', action: 'clean_inspect', estimatedCostVnd: 400000 }
      ]
    },
    level_3: {
      level: 'level_3',
      levelName: 'Cấp 3 - Trung tu lớn (Mỗi 20.000 km)',
      intervalKm: 20000,
      summaryTitle: 'Thay lọc nhiên liệu + Lọc gió + Bảo dưỡng phanh',
      description: 'Thay nhớt, lọc nhớt, thay lọc dầu Diesel (tinh + thô), thay lọc gió, bảo dưỡng tang trống phanh.',
      totalEstimatedCostVnd: 4100000,
      technicianNotes: 'Tháo tăng-bua phanh kiểm tra độ mòn má phanh.',
      items: [
        { id: 'th3_1', category: 'engine', name: 'Dầu nhớt động cơ 15W-40 (12L)', action: 'replace', estimatedCostVnd: 980000 },
        { id: 'th3_2', category: 'engine', name: 'Lọc nhớt Thaco', action: 'replace', estimatedCostVnd: 280000 },
        { id: 'th3_3', category: 'engine', name: 'Bộ lọc nhiên liệu Thaco Diesel (tinh + thô)', action: 'replace', estimatedCostVnd: 620000 },
        { id: 'th3_4', category: 'electrical_filter', name: 'Lọc gió động cơ Thaco', action: 'replace', estimatedCostVnd: 450000 },
        { id: 'th3_5', category: 'brake_chassis', name: 'Bảo dưỡng phanh 4 bánh (tháo tăng bua, xả bụi, vệ sinh má)', action: 'clean_inspect', estimatedCostVnd: 750000 },
        { id: 'th3_6', category: 'brake_chassis', name: 'Bơm mỡ toàn bộ gầm xe', action: 'lubricate', estimatedCostVnd: 180000 },
        { id: 'th3_7', category: 'inspection', name: 'Cân chỉnh góc lái', action: 'calibrate', estimatedCostVnd: 250000 },
        { id: 'th3_8', category: 'inspection', name: 'Công thợ Cấp 3', action: 'clean_inspect', estimatedCostVnd: 590000 }
      ]
    },
    level_4: {
      level: 'level_4',
      levelName: 'Cấp 4 - Đại tu truyền động (Mỗi 40.000 km)',
      intervalKm: 40000,
      summaryTitle: 'Thay dầu hộp số + Dầu cầu + Nước làm mát + Dầu phanh',
      description: 'Thay dầu hộp số, dầu cầu vi sai, thay nước làm mát, dầu phanh/côn.',
      totalEstimatedCostVnd: 6900000,
      technicianNotes: 'Dầu số (7L), Dầu cầu (9L), Nước mát (12L).',
      items: [
        { id: 'th4_1', category: 'transmission', name: 'Dầu hộp số Thaco Manual Gear (8L)', action: 'replace', estimatedCostVnd: 1050000 },
        { id: 'th4_2', category: 'transmission', name: 'Dầu cầu vi sai Thaco GL-5 (10L)', action: 'replace', estimatedCostVnd: 1250000 },
        { id: 'th4_3', category: 'engine', name: 'Nước làm mát Thaco LLC (12L)', action: 'replace', estimatedCostVnd: 720000 },
        { id: 'th4_4', category: 'brake_chassis', name: 'Dầu phanh & ly hợp DOT4', action: 'replace', estimatedCostVnd: 350000 },
        { id: 'th4_5', category: 'engine', name: 'Gói bảo dưỡng máy & 3 lọc Cấp 3', action: 'replace', estimatedCostVnd: 2150000 },
        { id: 'th4_6', category: 'inspection', name: 'Kiểm tra siết bi moay-ơ', action: 'calibrate', estimatedCostVnd: 380000 },
        { id: 'th4_7', category: 'inspection', name: 'Công thợ Cấp 4 toàn diện', action: 'clean_inspect', estimatedCostVnd: 1000000 }
      ]
    },
    level_5: {
      level: 'level_5',
      levelName: 'Cấp 5 - Mốc lớn tổng kiểm định (Mỗi 80.000 km)',
      intervalKm: 80000,
      summaryTitle: 'Cân chỉnh kim phun Common Rail + Vệ sinh EGR + Côn',
      description: 'Cân chỉnh kim phun điện tử Common Rail, súc rửa van EGR, thay dây curoa, kiểm tra đĩa côn.',
      totalEstimatedCostVnd: 12500000,
      technicianNotes: 'Kiểm tra thông số phun máy chẩn đoán Foton/Weichai/Cummins.',
      items: [
        { id: 'th5_1', category: 'engine', name: 'Kiểm tra cân chỉnh áp suất béc phun Common Rail', action: 'calibrate', estimatedCostVnd: 3100000 },
        { id: 'th5_2', category: 'engine', name: 'Vệ sinh cụm van hồi lưu khí xả EGR', action: 'clean_inspect', estimatedCostVnd: 1200000 },
        { id: 'th5_3', category: 'engine', name: 'Thay dây curoa tổng', action: 'replace', estimatedCostVnd: 680000 },
        { id: 'th5_4', category: 'transmission', name: 'Kiểm tra lá côn & mâm ép', action: 'clean_inspect', estimatedCostVnd: 550000 },
        { id: 'th5_5', category: 'transmission', name: 'Toàn bộ gói thay dầu mỡ Cấp 4', action: 'replace', estimatedCostVnd: 5520000 },
        { id: 'th5_6', category: 'inspection', name: 'Công thợ chẩn đoán & hiệu chỉnh tổng thể', action: 'calibrate', estimatedCostVnd: 1450000 }
      ]
    }
  }
};

export const STANDARDS_MAP: Record<string, ManufacturerStandard> = {
  Hino: HINO_STANDARD,
  Isuzu: ISUZU_STANDARD,
  Hyundai: HYUNDAI_STANDARD,
  Thaco: THACO_STANDARD
};

// Helper to resolve the best-matching brand
export function detectVehicleBrand(vehicle: Vehicle): ManufacturerStandard {
  if (vehicle.brand && STANDARDS_MAP[vehicle.brand]) {
    return STANDARDS_MAP[vehicle.brand];
  }
  const text = `${vehicle.notes || ''} ${vehicle.driverName || ''} ${vehicle.plate || ''}`.toLowerCase();
  if (text.includes('hino')) return HINO_STANDARD;
  if (text.includes('isuzu') || text.includes('fvr') || text.includes('qkr')) return ISUZU_STANDARD;
  if (text.includes('hyundai') || text.includes('hd120') || text.includes('hd260') || text.includes('mighty')) return HYUNDAI_STANDARD;
  if (text.includes('thaco') || text.includes('ollin') || text.includes('auman') || text.includes('forland')) return THACO_STANDARD;
  // Default to Hino standard as golden baseline
  return HINO_STANDARD;
}

// Result structure for vehicle maintenance forecast
export interface VehicleMaintenanceForecast {
  vehicle: Vehicle;
  brandStandard: ManufacturerStandard;
  currentOdometerKm: number;
  totalTripsKm: number;
  avgDailyKm: number;
  lastServiceKm: number;
  lastServiceDate?: string;
  nextMilestoneKm: number;
  remainingKm: number;
  forecastDays: number;
  forecastDateStr: string;
  urgency: 'overdue' | 'critical' | 'warning' | 'normal';
  targetPackage: ServicePackage;
  upcomingMilestones: {
    level: ServiceLevel;
    milestoneKm: number;
    remainingKm: number;
    forecastDateStr: string;
    forecastDays: number;
    pkg: ServicePackage;
    isNext: boolean;
  }[];
}

export interface FleetForecastSummary {
  totalVehicles: number;
  overdueCount: number;
  criticalCount: number;
  warningCount: number;
  normalCount: number;
  totalEstimatedMaintenanceBudgetVnd: number;
  fleetAvgDailyKm: number;
  forecasts: VehicleMaintenanceForecast[];
}

/**
 * Core forecasting engine:
 * Computes exact cumulative KM from trips, calculates daily mileage velocity,
 * compares against manufacturer recommended thresholds (5k, 10k, 20k, 40k, 80k),
 * and predicts target calendar dates with urgency statuses.
 */
export function calculateFleetMaintenanceForecast(
  vehicles: Vehicle[],
  trips: Trip[],
  customers: Customer[],
  maintenanceRecords: MaintenanceRecord[]
): FleetForecastSummary {
  // 1. Build customer distance maps (by ID and normalized Name, no fake fallback distance)
  const customerMap = new Map<string, number>();
  const customerNameMap = new Map<string, number>();
  customers.forEach(c => {
    const dist = Number(c.distanceKm) || 0;
    customerMap.set(c.id, dist);
    if (c.name) {
      customerNameMap.set(c.name.toLowerCase().trim(), dist);
    }
  });

  // Count how many vehicles belong to each driver so we only match by driver name when unambiguous
  const driverVehicleCount = new Map<string, number>();
  vehicles.forEach(v => {
    if (v.driverName) {
      const key = v.driverName.toLowerCase().trim();
      driverVehicleCount.set(key, (driverVehicleCount.get(key) || 0) + 1);
    }
  });

  // 2. Calculate trip mileage & date spans for each vehicle
  const vehicleTripsMap = new Map<string, {
    totalHistoryKm: number;
    postOdoKm: number;
    dates: Set<string>;
    recentKm30Days: number;
  }>();
  const today = new Date();
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(today.getDate() - 30);
  const thirtyDaysAgoStr = getLocalDateString(thirtyDaysAgo);

  trips.forEach(t => {
    // Match strictly by vehicle plate first; only fallback to driverName if that driver has exactly 1 vehicle
    let matchedVehicle = t.vehicle
      ? vehicles.find(v => v.plate.toUpperCase().trim() === t.vehicle!.toUpperCase().trim())
      : undefined;

    if (!matchedVehicle && !t.vehicle && t.driver) {
      const dKey = t.driver.toLowerCase().trim();
      if (driverVehicleCount.get(dKey) === 1) {
        matchedVehicle = vehicles.find(v => v.driverName && v.driverName.toLowerCase().trim() === dKey);
      }
    }

    if (!matchedVehicle) return;

    const vId = matchedVehicle.id;
    if (!vehicleTripsMap.has(vId)) {
      vehicleTripsMap.set(vId, { totalHistoryKm: 0, postOdoKm: 0, dates: new Set(), recentKm30Days: 0 });
    }

    const data = vehicleTripsMap.get(vId)!;
    let oneWayDist = 0;
    if (t.customerId && customerMap.has(t.customerId)) {
      oneWayDist = customerMap.get(t.customerId) || 0;
    } else if (t.customerName) {
      oneWayDist = customerNameMap.get(t.customerName.toLowerCase().trim()) || 0;
    }
    const roundTripDist = oneWayDist * 2;

    data.totalHistoryKm += roundTripDist;
    data.dates.add(t.date);

    if (t.date >= thirtyDaysAgoStr) {
      data.recentKm30Days += roundTripDist;
    }

    // Only add trip distance onto user's entered ODO if the trip occurred AFTER the user last set ODO
    const updatedAt = matchedVehicle.odometerUpdatedAt;
    const isAfterOdoSet = updatedAt
      ? (t.createdAt ? t.createdAt > updatedAt : t.date > updatedAt.slice(0, 10))
      : Boolean(t.createdAt);

    if (isAfterOdoSet) {
      data.postOdoKm += roundTripDist;
    }
  });

  // Calculate fleet-wide average KM/day baseline for vehicles with limited history
  let totalFleetTripKm = 0;
  let totalFleetDays = 0;
  vehicleTripsMap.forEach(d => {
    totalFleetTripKm += d.totalHistoryKm;
    totalFleetDays += Math.max(1, d.dates.size);
  });
  const fleetBaselineAvgKm = totalFleetDays > 0 ? Math.round(totalFleetTripKm / totalFleetDays) : 85;

  const forecasts: VehicleMaintenanceForecast[] = vehicles.map(veh => {
    const tripData = vehicleTripsMap.get(veh.id) || { totalHistoryKm: 0, postOdoKm: 0, dates: new Set(), recentKm30Days: 0 };
    const totalTripsKm = Math.round(tripData.postOdoKm);
    const currentOdometerKm = Math.round((Number(veh.initialOdometerKm) || 0) + totalTripsKm);

    // Calculate daily run rate (KM/day):
    // Prefer 30-day velocity if available, else all-time active days, else baseline
    let avgDailyKm = 85;
    if (tripData.recentKm30Days > 0) {
      avgDailyKm = Math.max(30, Math.round(tripData.recentKm30Days / 30));
    } else if (tripData.dates.size > 0 && tripData.totalHistoryKm > 0) {
      avgDailyKm = Math.max(30, Math.round(tripData.totalHistoryKm / Math.max(5, tripData.dates.size)));
    } else {
      avgDailyKm = fleetBaselineAvgKm > 0 ? fleetBaselineAvgKm : 85;
    }

    const brandStandard = detectVehicleBrand(veh);

    // Find last recorded service or default to lastOilChangeKm
    const vehRecords = maintenanceRecords.filter(r => r.vehiclePlate.toUpperCase() === veh.plate.toUpperCase());
    const sortedRecords = [...vehRecords].sort((a, b) => b.odometerKm - a.odometerKm);
    const lastRecord = sortedRecords[0];

    const manualLastServiceKm = Number(veh.lastOilChangeKm) || 0;
    const lastServiceKm = lastRecord
      ? Math.max(lastRecord.odometerKm, manualLastServiceKm)
      : manualLastServiceKm;
    const lastServiceDate = lastRecord && lastServiceKm === lastRecord.odometerKm ? lastRecord.date : undefined;

    // Check all 5 standard manufacturer levels to find next upcoming milestones
    const levels: ServiceLevel[] = ['level_1', 'level_2', 'level_3', 'level_4', 'level_5'];

    const upcomingMilestones = levels.map(lvl => {
      const pkg = brandStandard.packages[lvl];
      const interval = pkg.intervalKm;

      // Calculate next target milestone for this interval
      // E.g. for 5.000km interval: if at 142.500km and last done at 140.000km -> next is 145.000km
      let nextKm = Math.ceil((currentOdometerKm + 1) / interval) * interval;
      if (nextKm <= currentOdometerKm) {
        nextKm += interval;
      }

      const remKm = nextKm - currentOdometerKm;
      const fDays = remKm <= 0 ? 0 : Math.ceil(remKm / avgDailyKm);
      const fDate = new Date(Date.now() + fDays * 86400000);
      const fDateStr = getLocalDateString(fDate);

      return {
        level: lvl,
        milestoneKm: nextKm,
        remainingKm: remKm,
        forecastDays: fDays,
        forecastDateStr: fDateStr,
        pkg,
        isNext: false
      };
    }).sort((a, b) => a.remainingKm - b.remainingKm);

    // The primary next milestone is the nearest one (usually Level 1 or whichever is closest)
    // Also, if a higher milestone (e.g. 10k, 20k, 40k) coincides with or is within 500km of Level 1,
    // elevate to the higher service level as per manufacturer standard!
    let nextMilestone = upcomingMilestones[0];
    for (let i = upcomingMilestones.length - 1; i >= 0; i--) {
      // If a higher level (Level 4, 3, 2) is at the exact same milestone KM, it takes precedence!
      if (upcomingMilestones[i].milestoneKm === nextMilestone.milestoneKm) {
        nextMilestone = upcomingMilestones[i];
        break;
      }
    }
    nextMilestone.isNext = true;

    // Calculate registration inspection days remaining
    const todayMidnight = new Date();
    todayMidnight.setHours(0, 0, 0, 0);
    const regDaysRemaining = veh.registrationExpiryDate 
      ? Math.ceil((new Date(veh.registrationExpiryDate).getTime() - todayMidnight.getTime()) / 86400000)
      : null;

    // Determine status & urgency linked closely with inspection expiry:
    // 1. Quá hạn đăng kiểm (<= 0) hoặc quá hạn km (<= 0) -> 'overdue' (MÀU ĐỎ)
    // 2. Cận hạn đăng kiểm <= 15 ngày hoặc sắp tới mốc km <= 5 ngày -> 'critical' (MÀU ĐỎ)
    // 3. Hạn đăng kiểm còn <= 30 ngày hoặc sắp tới mốc km <= 14 ngày -> 'warning' (MÀU CAM)
    // 4. Còn trên 30 ngày và km an toàn -> 'normal' (MÀU XANH LÁ)
    let urgency: 'overdue' | 'critical' | 'warning' | 'normal' = 'normal';
    if (nextMilestone.remainingKm <= 0) {
      urgency = 'overdue';
    } else if (nextMilestone.remainingKm <= 350 || nextMilestone.forecastDays <= 5) {
      urgency = 'critical';
    } else if (nextMilestone.remainingKm <= 1200 || nextMilestone.forecastDays <= 14) {
      urgency = 'warning';
    }

    // Elevate urgency based on registration expiry
    if (regDaysRemaining !== null) {
      if (regDaysRemaining <= 0) {
        urgency = 'overdue';
      } else if (regDaysRemaining <= 15) {
        if (urgency !== 'overdue') {
          urgency = 'critical';
        }
      } else if (regDaysRemaining <= 30) {
        if (urgency === 'normal') {
          urgency = 'warning';
        }
      }
    }

    return {
      vehicle: veh,
      brandStandard,
      currentOdometerKm,
      totalTripsKm,
      avgDailyKm,
      lastServiceKm,
      lastServiceDate,
      nextMilestoneKm: nextMilestone.milestoneKm,
      remainingKm: nextMilestone.remainingKm,
      forecastDays: nextMilestone.forecastDays,
      forecastDateStr: nextMilestone.forecastDateStr,
      urgency,
      targetPackage: nextMilestone.pkg,
      upcomingMilestones
    };
  });

  // Sắp xếp danh sách xe theo việc đến hạn đăng kiểm (xét xe): càng gần càng lên đầu
  forecasts.sort((a, b) => {
    const timeA = a.vehicle.registrationExpiryDate ? new Date(a.vehicle.registrationExpiryDate).getTime() : Infinity;
    const timeB = b.vehicle.registrationExpiryDate ? new Date(b.vehicle.registrationExpiryDate).getTime() : Infinity;
    return timeA - timeB;
  });

  const overdueCount = forecasts.filter(f => f.urgency === 'overdue').length;
  const criticalCount = forecasts.filter(f => f.urgency === 'critical').length;
  const warningCount = forecasts.filter(f => f.urgency === 'warning').length;
  const normalCount = forecasts.filter(f => f.urgency === 'normal').length;
  const totalEstimatedMaintenanceBudgetVnd = forecasts
    .filter(f => f.urgency !== 'normal')
    .reduce((sum, f) => sum + f.targetPackage.totalEstimatedCostVnd, 0);

  const fleetAvgDailyKm = forecasts.length > 0 
    ? Math.round(forecasts.reduce((s, f) => s + f.avgDailyKm, 0) / forecasts.length)
    : 85;

  return {
    totalVehicles: vehicles.length,
    overdueCount,
    criticalCount,
    warningCount,
    normalCount,
    totalEstimatedMaintenanceBudgetVnd,
    fleetAvgDailyKm,
    forecasts
  };
}
