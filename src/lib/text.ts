/** First letters of the first two words ("Lumen Photography" › "LP"); skips "&" and similar. */
export const initials = (name: string) =>
  name
    .split(' ')
    .filter((w) => /^[A-Za-z]/.test(w))
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');

/** First name and last initial, as reviews show it ("Alex Morgan" › "Alex M."). */
export const shortName = (name: string) => {
  const [first = '', last] = name.trim().split(/\s+/);
  return last ? `${first} ${last[0]}.` : first;
};

/** "1 ticket", "3 tickets". */
export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
