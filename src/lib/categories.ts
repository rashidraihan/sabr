export const CATEGORIES = [
  { id: "health", label: "Health", dot: "bg-cat-health", text: "text-cat-health" },
  { id: "work", label: "Work", dot: "bg-cat-work", text: "text-cat-work" },
  { id: "learning", label: "Learning", dot: "bg-cat-learning", text: "text-cat-learning" },
  { id: "mind", label: "Mind", dot: "bg-cat-mind", text: "text-cat-mind" },
  { id: "personal", label: "Personal", dot: "bg-cat-personal", text: "text-cat-personal" },
] as const;

export type CategoryId = (typeof CATEGORIES)[number]["id"];

export function categoryOf(id: string) {
  return CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[4];
}
