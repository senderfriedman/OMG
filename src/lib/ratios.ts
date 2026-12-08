// EYFS ratio check for childminders.
//
// Source: EYFS statutory framework for childminders (section 3, staff:child ratios).
// A childminder may care for a maximum of six children under the age of eight.
// Of these six, a maximum of three may be young children, and there should
// only be one child under the age of one. A child is a young child up until
// 1 September following their fifth birthday. Each childminder or assistant
// may care for the number of children permitted by these ratios. The
// framework allows limited exceptions (e.g. siblings, the childminder's own
// baby, continuity of care), so this check warns rather than blocks.
//
// TODO before release: re-check these numbers against the framework version
// in force (September 2026 edition) — gov.uk was not reachable when this was written.

export const PER_ADULT = { under8: 6, young: 3, under1: 1 } as const;

function addYears(date: Date, years: number) {
  const d = new Date(date);
  d.setUTCFullYear(d.getUTCFullYear() + years);
  return d;
}

/** Young child until 1 September following their fifth birthday. */
export function isYoungChild(dob: Date, on: Date): boolean {
  const fifth = addYears(dob, 5);
  const year = fifth.getUTCMonth() < 8 ? fifth.getUTCFullYear() : fifth.getUTCFullYear() + 1;
  return on < new Date(Date.UTC(year, 8, 1));
}

export function isUnder(dob: Date, years: number, on: Date): boolean {
  return on < addYears(dob, years);
}

export type RatioResult = {
  adults: number;
  under8: number;
  young: number;
  under1: number;
  limits: { under8: number; young: number; under1: number };
  issues: string[];
};

export function checkRatios(adults: number, dobs: Date[], on: Date = new Date()): RatioResult {
  const under8 = dobs.filter((d) => isUnder(d, 8, on)).length;
  const young = dobs.filter((d) => isYoungChild(d, on)).length;
  const under1 = dobs.filter((d) => isUnder(d, 1, on)).length;
  const limits = {
    under8: adults * PER_ADULT.under8,
    young: adults * PER_ADULT.young,
    under1: adults * PER_ADULT.under1,
  };
  const issues: string[] = [];
  if (dobs.length > 0 && adults === 0) {
    issues.push("Children are signed in but no adult is signed in as on duty.");
  } else {
    if (under8 > limits.under8) issues.push(`${under8} children under 8 present — limit is ${limits.under8} for ${adults} adult(s).`);
    if (young > limits.young) issues.push(`${young} young children present — limit is ${limits.young} for ${adults} adult(s).`);
    if (under1 > limits.under1) issues.push(`${under1} children under 1 present — limit is ${limits.under1} for ${adults} adult(s) unless an EYFS exception applies.`);
  }
  return { adults, under8, young, under1, limits, issues };
}
