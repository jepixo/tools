/** A fair pick below `n`: numbers past the last full round are thrown away, so none comes up more often. */
export function below(n: number): number { const top = Math.floor(2 ** 32 / n) * n, a = new Uint32Array(1); do crypto.getRandomValues(a); while (a[0] >= top); return a[0] % n; }
