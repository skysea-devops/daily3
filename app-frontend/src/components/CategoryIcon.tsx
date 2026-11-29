// app-frontend/src/components/CategoryIcon.tsx
// Kategori ikonları. Arayüzde emoji yerine bunlar kullanılır.
//
// categories.ts'deki `emoji` alanı kaldırılmadı: dosya backend ile birebir
// aynı tutuluyor ve e-posta şablonları hâlâ o alanı okuyor.

import {
  Brain,
  ChartNoAxesCombined,
  Cpu,
  FileText,
  Globe,
  Heart,
  Landmark,
  Leaf,
  Palette,
  SquareActivity,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  technology: Cpu,
  geopolitics: Globe,
  business_economics: ChartNoAxesCombined,
  science_environment: Leaf,
  life_work: Heart,
  culture_style: Palette,
  philosophy: Brain,
  history: Landmark,
  health: SquareActivity,
};

export default function CategoryIcon({
  id,
  size = 18,
  className,
  color = "var(--accent)",
  style,
}: {
  id: string;
  size?: number;
  className?: string;
  color?: string;
  style?: React.CSSProperties;
}) {
  const Icon = ICONS[id] ?? FileText;
  return <Icon size={size} strokeWidth={1.6} color={color} className={className} style={style} aria-hidden="true" focusable="false" />;
}
