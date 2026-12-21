import { env } from "./env";

export type PlanId = "silver" | "gold" | "setu_sathi";
export type Product = "registration" | PlanId;
export const PLAN_IDS: PlanId[] = ["silver", "gold", "setu_sathi"];
export const PRODUCTS: Product[] = ["registration", ...PLAN_IDS];

/** What each plan gives. Every line here is enforced in code (or, for Setu Sathi's helper, by the team). */
export const PLANS: Record<PlanId, { months: number; interestsPerDay: number; astroPerDay: number; featured: boolean; helper: boolean }> = {
  silver: { months: 3, interestsPerDay: 20, astroPerDay: 10, featured: false, helper: false },
  gold: { months: 6, interestsPerDay: 40, astroPerDay: 25, featured: true, helper: false },
  setu_sathi: { months: 12, interestsPerDay: 40, astroPerDay: 50, featured: true, helper: true },
};

/** AI baba questions a day for someone who has only paid the registration fee. */
export const REGISTERED_ASTRO_PER_DAY = 3;

/** The price of a product, decided on the server only. */
export function pricePaise(p: Product): number {
  const e = env();
  switch (p) {
    case "registration": return e.REGISTRATION_PRICE_PAISE;
    case "silver": return e.SILVER_PRICE_PAISE;
    case "gold": return e.GOLD_PRICE_PAISE;
    case "setu_sathi": return e.SETU_SATHI_PRICE_PAISE;
  }
}

export function isProduct(x: unknown): x is Product {
  return typeof x === "string" && (PRODUCTS as string[]).includes(x);
}

const RANK: Record<PlanId, number> = { silver: 1, gold: 2, setu_sathi: 3 };

/** True when this product is a smaller plan than the one they have now. Buying it would only cut their features, so it is not sold. */
export function isLowerPlan(current: PlanId | null | undefined, active: boolean, product: Product): boolean {
  if (!active || !current || product === "registration") return false;
  return RANK[product] < RANK[current];
}
