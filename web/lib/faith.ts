/**
 * Matching kundalis is a Hindu and Jain custom. For everyone else the site keeps quiet about gunas, Mangal dosha
 * and birth charts, unless the person added birth details themselves (the kundali page is open to anyone who wants it).
 */
const KUNDALI_FAITHS = new Set(["Hindu", "Jain"]);

export const usesKundali = (religion: string | null | undefined, hasBirth = false): boolean =>
  hasBirth || (!!religion && KUNDALI_FAITHS.has(religion));
