import {
  Baby,
  Camera,
  Car,
  Gift,
  GraduationCap,
  Heart,
  House,
  Mountain,
  PiggyBank,
  Plane,
  Ship,
  Sofa,
  Sparkles,
  Tent,
  TreePalm,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";

export const GOAL_ICONS: Record<string, { icon: LucideIcon; label: string }> = {
  plane: { icon: Plane, label: "Travel" },
  home: { icon: House, label: "Home" },
  mountain: { icon: Mountain, label: "Adventure" },
  beach: { icon: TreePalm, label: "Beach" },
  ship: { icon: Ship, label: "Cruise" },
  car: { icon: Car, label: "Car" },
  sofa: { icon: Sofa, label: "Furniture" },
  dining: { icon: UtensilsCrossed, label: "Dining" },
  camera: { icon: Camera, label: "Memories" },
  tent: { icon: Tent, label: "Weekend trip" },
  study: { icon: GraduationCap, label: "Learning" },
  baby: { icon: Baby, label: "Future family" },
  savings: { icon: PiggyBank, label: "Savings" },
  heart: { icon: Heart, label: "Something special" },
  sparkles: { icon: Sparkles, label: "Experience" },
  gift: { icon: Gift, label: "Gift" },
};

export const ICON_KEYS = Object.keys(GOAL_ICONS);

export function GoalIcon({ name, className }: { name: string; className?: string }) {
  const Icon = GOAL_ICONS[name]?.icon ?? Gift;
  return <Icon className={className} strokeWidth={1.75} aria-hidden />;
}
