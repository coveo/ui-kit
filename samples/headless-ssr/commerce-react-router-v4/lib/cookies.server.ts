// A production site sends its cookies over HTTPS only. `pnpm dev` keeps them on plain HTTP.
const SECURE = process.env.NODE_ENV === 'production';

/**
 * Returns the value of a cookie of the request, or `undefined` when the request does not have it.
 */
export function readCookie(request: Request, name: string) {
  for (const cookie of request.headers.get('Cookie')?.split(';') ?? []) {
    const [cookieName, ...value] = cookie.trim().split('=');
    if (cookieName === name) {
      return decodeURIComponent(value.join('='));
    }
  }
  return undefined;
}

/**
 * Returns the value of a `Set-Cookie` header that stores a cookie for the whole site, or removes it
 * when `maxAge` is 0.
 */
export function serializeCookie(
  name: string,
  value: string,
  {maxAge, httpOnly = false}: {maxAge: number; httpOnly?: boolean}
) {
  return [
    `${name}=${encodeURIComponent(value)}`,
    'Path=/',
    `Max-Age=${maxAge}`,
    'SameSite=Lax',
    ...(httpOnly ? ['HttpOnly'] : []),
    ...(SECURE ? ['Secure'] : []),
  ].join('; ');
}
