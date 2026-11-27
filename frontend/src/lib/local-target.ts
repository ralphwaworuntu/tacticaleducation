/** Resolve untrusted navigation/media against the two exact local origins. */
export function localTarget(value: string | null | undefined, base: string, api: string) {
  if (!value) return undefined;
  try {
    const url = new URL(value, base);
    if (url.protocol !== 'http:' || url.username || url.password) return undefined;
    return url.origin === base || url.origin === api ? url.href : undefined;
  } catch {
    return undefined;
  }
}
