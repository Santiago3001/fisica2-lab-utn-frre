export function promedio(xs: (number | null)[]): number | null {
  const v = xs.filter((x): x is number => x != null)
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null
}

// Recta de mínimos cuadrados y = m·x + b
export function regresion(xs: number[], ys: number[]) {
  const n = xs.length
  if (n < 2) return null
  const mx = xs.reduce((a, b) => a + b, 0) / n
  const my = ys.reduce((a, b) => a + b, 0) / n
  let sxy = 0
  let sxx = 0
  let syy = 0
  for (let i = 0; i < n; i++) {
    sxy += (xs[i] - mx) * (ys[i] - my)
    sxx += (xs[i] - mx) ** 2
    syy += (ys[i] - my) ** 2
  }
  if (sxx === 0) return null
  const m = sxy / sxx
  const b = my - m * mx
  const r2 = syy === 0 ? 1 : (sxy * sxy) / (sxx * syy)
  return { m, b, r2 }
}

// Primer instante en que la serie cruza el valor objetivo (interpolación lineal entre lecturas).
export function cruce(ts: number[], vs: number[], objetivo: number): number | null {
  for (let i = 1; i < ts.length; i++) {
    const a = vs[i - 1] - objetivo
    const b = vs[i] - objetivo
    if (a === 0) return ts[i - 1]
    if (a * b <= 0 && vs[i] !== vs[i - 1]) {
      return ts[i - 1] + ((objetivo - vs[i - 1]) * (ts[i] - ts[i - 1])) / (vs[i] - vs[i - 1])
    }
  }
  return null
}

export function errores(teorico: number | null, experimental: number | null) {
  if (teorico == null || experimental == null || teorico === 0) return null
  const abs = Math.abs(experimental - teorico)
  const rel = abs / Math.abs(teorico)
  return { abs, rel, pct: rel * 100 }
}
