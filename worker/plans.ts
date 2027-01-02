/* What is sold. The server charges by this and the app shows it, so the two cannot disagree. */
export const ITEMS: Record<string, { plan: string; days: number; rupees: number }> = {
  day: { plan: 'pass', days: 1, rupees: 5 }, week: { plan: 'pass', days: 7, rupees: 15 },
  'basic-month': { plan: 'basic', days: 30, rupees: 30 }, 'basic-year': { plan: 'basic', days: 365, rupees: 300 },
  'plus-month': { plan: 'plus', days: 30, rupees: 129 }, 'plus-year': { plan: 'plus', days: 365, rupees: 999 },
  'pro-month': { plan: 'pro', days: 30, rupees: 299 }, 'pro-year': { plan: 'pro', days: 365, rupees: 2499 },
};
/** Cloud storage of each plan, in GB. A pass has none. */
export const STORAGE: Record<string, number> = { basic: 5, plus: 30, pro: 100 };
