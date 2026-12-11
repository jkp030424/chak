export type GarmentCategory = "top" | "bottom";

export const CATEGORY_LABELS: Record<GarmentCategory, string> = {
  top: "상의",
  bottom: "하의",
};

export const CATEGORIES: GarmentCategory[] = ["top", "bottom"];

export function isCategory(value: unknown): value is GarmentCategory {
  return value === "top" || value === "bottom";
}
