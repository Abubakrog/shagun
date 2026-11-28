export type GoalSuggestion = { title: string; icon: string; target: number; description: string };

/** Starting points shown during setup. Couples can rename them, change amounts, or skip them. */
export const GOAL_SUGGESTIONS: GoalSuggestion[] = [
  { title: "Honeymoon", icon: "plane", target: 300000, description: "Our first trip as a married couple." },
  { title: "First home down payment", icon: "home", target: 1000000, description: "A place to call ours." },
  { title: "Furnishing our home", icon: "sofa", target: 200000, description: "A sofa, a bed, a dining table." },
  { title: "Anniversary trip", icon: "mountain", target: 150000, description: "Somewhere new on our first anniversary." },
  { title: "Rainy-day fund", icon: "savings", target: 100000, description: "A safety net to start our life together." },
];

// Specific places and kinds of trip first, so "Trip to Bali" gets the beach, not a plane.
const ICON_HINTS: [RegExp, string][] = [
  [/beach|goa|bali|maldives|island|thailand|phuket/i, "beach"],
  [/cruise|ship|boat/i, "ship"],
  [/trek|mountain|hike|himalaya|ladakh|manali|ski|switzerland/i, "mountain"],
  [/camp|weekend|road ?trip/i, "tent"],
  [/honeymoon|trip|travel|flight|europe|japan|paris|abroad|vacation|holiday/i, "plane"],
  [/home|house|flat|apartment|rent|down ?payment/i, "home"],
  [/sofa|furniture|bed|decor|interior/i, "sofa"],
  [/kitchen|dining|cook|dinner|restaurant/i, "dining"],
  [/car|bike|scooter/i, "car"],
  [/camera|photo|album/i, "camera"],
  [/course|study|degree|mba|learn|class/i, "study"],
  [/baby|kid|family|child/i, "baby"],
  [/save|saving|fund|emergency|invest/i, "savings"],
  [/experience|concert|spa|show/i, "sparkles"],
];

/** Picks a sensible icon from a goal's name; the couple can still change it. */
export function guessIcon(title: string): string {
  for (const [re, icon] of ICON_HINTS) if (re.test(title)) return icon;
  return "gift";
}
