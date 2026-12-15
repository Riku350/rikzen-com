import {
  AppWindow,
  BedDouble,
  BookOpen,
  Building2,
  Cpu,
  Database,
  Globe,
  GraduationCap,
  LayoutDashboard,
  ShoppingBag,
  UtensilsCrossed,
  Workflow,
  type LucideIcon,
} from 'lucide-react';

const SLUG_TO_ICON: Record<string, LucideIcon> = {
  'business-website-development': Globe,
  'hotel-room-booking-systems': BedDouble,
  'hotel-management-systems': Building2,
  'restaurant-table-management': UtensilsCrossed,
  'school-management-systems': GraduationCap,
  'coaching-institute-management': BookOpen,
  'e-commerce-development': ShoppingBag,
  'custom-web-applications': AppWindow,
  'custom-software-development': Cpu,
  'admin-dashboard-development': LayoutDashboard,
  'business-automation': Workflow,
  'database-solutions': Database,
};

export function ServiceIcon({ slug, className = 'w-5 h-5' }: { slug: string; className?: string }) {
  const Icon = SLUG_TO_ICON[slug] ?? Globe;
  return <Icon className={className} strokeWidth={1.75} aria-hidden="true" />;
}
