export interface CourseColorStyle {
  id: string;
  label: string;
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
  topAccent: string;
  railAccent: string;
  glowRing: string;
  dot: string;
}

export const COURSE_COLORS: CourseColorStyle[] = [
  {
    id: "indigo",
    label: "Indigo",
    badgeBg: "bg-blue-950/70",
    badgeText: "text-blue-300",
    badgeBorder: "border-blue-500/30",
    topAccent: "border-t-blue-500",
    railAccent: "bg-blue-500",
    glowRing: "hover:border-blue-500/40",
    dot: "bg-blue-400",
  },
  {
    id: "emerald",
    label: "Emerald",
    badgeBg: "bg-emerald-950/70",
    badgeText: "text-emerald-300",
    badgeBorder: "border-emerald-500/30",
    topAccent: "border-t-emerald-500",
    railAccent: "bg-emerald-500",
    glowRing: "hover:border-emerald-500/40",
    dot: "bg-emerald-400",
  },
  {
    id: "amber",
    label: "Amber",
    badgeBg: "bg-amber-950/70",
    badgeText: "text-amber-300",
    badgeBorder: "border-amber-500/30",
    topAccent: "border-t-amber-500",
    railAccent: "bg-amber-500",
    glowRing: "hover:border-amber-500/40",
    dot: "bg-amber-400",
  },
  {
    id: "rose",
    label: "Rose",
    badgeBg: "bg-rose-950/70",
    badgeText: "text-rose-300",
    badgeBorder: "border-rose-500/30",
    topAccent: "border-t-rose-500",
    railAccent: "bg-rose-500",
    glowRing: "hover:border-rose-500/40",
    dot: "bg-rose-400",
  },
  {
    id: "sky",
    label: "Sky",
    badgeBg: "bg-sky-950/70",
    badgeText: "text-sky-300",
    badgeBorder: "border-sky-500/30",
    topAccent: "border-t-sky-500",
    railAccent: "bg-sky-500",
    glowRing: "hover:border-sky-500/40",
    dot: "bg-sky-400",
  },
  {
    id: "purple",
    label: "Purple",
    badgeBg: "bg-purple-950/70",
    badgeText: "text-purple-300",
    badgeBorder: "border-purple-500/30",
    topAccent: "border-t-purple-500",
    railAccent: "bg-purple-500",
    glowRing: "hover:border-purple-500/40",
    dot: "bg-purple-400",
  },
];

export function getCourseColor(colorId: string | null | undefined): CourseColorStyle {
  return COURSE_COLORS.find((c) => c.id === colorId) ?? COURSE_COLORS[0];
}
