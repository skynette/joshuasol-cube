const CROCKFORD = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

export function cryptoRand(): number {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return a[0] / 2 ** 32;
}

export function orderNumber(rand: () => number = cryptoRand): string {
  let s = "";
  for (let i = 0; i < 6; i++) s += CROCKFORD[Math.min(31, Math.floor(rand() * 32))];
  return `JSC-${s}`;
}
