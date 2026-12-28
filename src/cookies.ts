// =======================================
//  Cookies [GENERATED ENTIRELY BY AI]
// =======================================

const MAX_AGE = 60 * 60 * 24 * 365; // one year

export function readCookie(name: string): string | undefined {
  const entry = document.cookie.split('; ')
                               .find((entry) => entry.startsWith(`${name}=`));
  if (entry === undefined) { return undefined; }
  try { return decodeURIComponent(entry.slice(name.length + 1)); }
  catch { return undefined; }
}

export function writeCookie(name: string, value: string): void {
  document.cookie = `${name}=${encodeURIComponent(value)}` +
    `; path=/; max-age=${MAX_AGE}; samesite=lax`;
}
