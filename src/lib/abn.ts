/** ABN digits without spaces. */
export const abnDigits = (raw: string) => raw.replace(/\s+/g, '');

const WEIGHTS = [10, 1, 3, 5, 7, 9, 11, 13, 15, 17, 19];

/** The ATO's ABN check (same as the server's): 11 digits, first minus 1, weighted sum divisible by 89. */
export function isValidAbn(raw: string): boolean {
  const digits = abnDigits(raw);
  if (!/^\d{11}$/.test(digits)) return false;
  const sum = [...digits].map(Number).reduce((acc, d, i) => acc + (i === 0 ? d - 1 : d) * WEIGHTS[i], 0);
  return sum % 89 === 0;
}

/** Why an ABN won't be accepted, once the person has typed enough to judge; null when it's fine or still being typed. */
export function abnProblem(raw: string): string | null {
  const digits = abnDigits(raw);
  if (!digits) return null;
  if (/\D/.test(digits)) return 'An ABN has numbers only';
  if (digits.length < 11) return null;
  if (digits.length > 11) return 'An ABN has 11 digits';
  return isValidAbn(digits) ? null : 'This isn’t a valid ABN. Check it on abr.business.gov.au';
}
