/** First letters of the first two words ("Lumen Photography" › "LP"); skips "&" and similar. */
export const initials = (name: string) =>
  name
    .split(' ')
    .filter((w) => /^[A-Za-z]/.test(w))
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');
