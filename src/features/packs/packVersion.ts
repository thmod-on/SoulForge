/** Ordena as revisões da coleção. Versões desconhecidas exigem revisão manual. */
export function comparePackVersions(left: string, right: string): number | undefined {
  const parse = (version: string) => /^(\d+)\.(\d+)\.(\d+)(?:-local)?$/.exec(version)?.slice(1).map(Number);
  const a = parse(left), b = parse(right);
  if (!a || !b || [...a, ...b].some((part) => !Number.isSafeInteger(part))) return undefined;
  for (let index = 0; index < a.length; index++) {
    if (a[index] !== b[index]) return Math.sign(a[index] - b[index]);
  }
  return 0;
}
