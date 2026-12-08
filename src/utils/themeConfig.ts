export interface ThemeSkin {
  id: string;
  name: string;
  vietnameseName: string;
  tagline: string;
  primaryColor: string;
  accentColor: string;
  surfaceColor: string;
  badge: string;
  iconName: string;
  description: string;
}

export const THEME_SKINS: ThemeSkin[] = [
  {
    id: 'pastel',
    name: 'Pastel Modern',
    vietnameseName: 'Pastel Tối Giản (Ảnh Mẫu)',
    tagline: 'Lam Dịu, Bạc Hà & Cam Ấm (Khuyên Dùng)',
    primaryColor: '#0284c7',
    accentColor: '#16a34a',
    surfaceColor: '#ffffff',
    badge: 'Khuyên Dùng',
    iconName: 'Sparkles',
    description: 'Tone sáng tối giản với các thẻ màu pastel dịu mắt (xanh lam, xanh bạc hà, cam pastel), độ tương phản chuẩn doanh nghiệp và phân tách thông tin chuyên nghiệp như ảnh mẫu.'
  },
  {
    id: 'flexport',
    name: 'Flexport Global',
    vietnameseName: 'Doanh Nghiệp Đẳng Cấp',
    tagline: 'Deep Navy & Electric Cyan (Sáng Rõ, Chuyên Nghiệp)',
    primaryColor: '#0284c7',
    accentColor: '#0369a1',
    surfaceColor: '#ffffff',
    badge: 'Chuẩn Doanh Nghiệp',
    iconName: 'Anchor',
    description: 'Tone màu xanh Navy đại dương và lam sáng hiện đại, độ sáng tối ưu, hiển thị số liệu rõ nét, chuẩn mực các tập đoàn vận tải đa quốc gia.'
  },
  {
    id: 'samsara',
    name: 'Samsara Industrial',
    vietnameseName: 'Công Nghiệp Hổ Phách',
    tagline: 'Carbon & Vàng Hổ Phách Cơ Giới',
    primaryColor: '#f59e0b',
    accentColor: '#d97706',
    surfaceColor: '#1c1917',
    badge: 'Logistics Kho',
    iconName: 'Truck',
    description: 'Tone màu than chì phối vàng hổ phách công trình. Độ tương phản cao, số liệu tải trọng và số bao nổi bật rõ ràng.'
  },
  {
    id: 'nordic',
    name: 'Nordic Forest',
    vietnameseName: 'Rừng Thông Bắc Âu',
    tagline: 'Deep Pine & Ngọc Lục Bảo Dịu Mắt',
    primaryColor: '#10b981',
    accentColor: '#059669',
    surfaceColor: '#064e3b',
    badge: 'Chống Mỏi Mắt',
    iconName: 'Leaf',
    description: 'Tone màu xanh thông thẫm và ngọc lục bảo mát mẻ. Giảm căng thẳng thị giác tối đa khi làm việc cả ngày dài.'
  },
  {
    id: 'linear',
    name: 'Linear Obsidian',
    vietnameseName: 'Hắc Thạch Tối Giản',
    tagline: 'Titanium & Tím High-Tech',
    primaryColor: '#7c3aed',
    accentColor: '#6366f1',
    surfaceColor: '#18181b',
    badge: 'Siêu Hiện Đại',
    iconName: 'Zap',
    description: 'Phong cách tối giản lấy cảm hứng từ Linear.app. Viền mỏng thanh mảnh, tinh tế và cực kỳ hiện đại.'
  },
  {
    id: 'terracotta',
    name: 'Sunset Terracotta',
    vietnameseName: 'Nắng Chiều Nam Bộ',
    tagline: 'Đất Nung & Cam Cháy Ấm Áp',
    primaryColor: '#ea580c',
    accentColor: '#c2410c',
    surfaceColor: '#292524',
    badge: 'Năng Động',
    iconName: 'Sun',
    description: 'Tone màu gốm đất nung và cam cháy ấm áp, năng động, rất phù hợp với xe tải chở nông sản và thức ăn gia súc.'
  }
];

// Helper to normalize legacy theme names to current ones
export const normalizeTheme = (themeId: string | null): string => {
  if (!themeId) return 'pastel';
  if (themeId === 'staradmin') return 'terracotta';
  if (themeId === 'skydash') return 'flexport';
  if (themeId === 'emerald') return 'nordic';
  if (themeId === 'purple' || themeId === 'azia') return 'linear';
  const found = THEME_SKINS.find(t => t.id === themeId);
  return found ? found.id : 'pastel';
};
