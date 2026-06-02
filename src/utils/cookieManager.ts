/**
 * Cookie Manager Utility
 * Handles setting, getting, and removing cookies with secure settings
 */

interface CookieOptions {
  maxAge?: number; // in seconds
  path?: string;
  secure?: boolean; // HTTPS only
  sameSite?: 'Strict' | 'Lax' | 'None';
}

const DEFAULT_COOKIE_OPTIONS: CookieOptions = {
  maxAge: 7 * 24 * 60 * 60, // 7 days in seconds
  path: '/',
  secure: false, // Set to true in production with HTTPS
  sameSite: 'Lax',
};

/**
 * Set a cookie
 */
export const setCookie = (
  name: string,
  value: string,
  options: CookieOptions = {}
): void => {
  const mergedOptions = { ...DEFAULT_COOKIE_OPTIONS, ...options };

  let cookieString = `${encodeURIComponent(name)}=${encodeURIComponent(value)}`;

  if (mergedOptions.maxAge) {
    cookieString += `; Max-Age=${mergedOptions.maxAge}`;
  }

  if (mergedOptions.path) {
    cookieString += `; Path=${mergedOptions.path}`;
  }

  if (mergedOptions.secure) {
    cookieString += '; Secure';
  }

  if (mergedOptions.sameSite) {
    cookieString += `; SameSite=${mergedOptions.sameSite}`;
  }

  document.cookie = cookieString;
};

/**
 * Get a cookie by name
 */
export const getCookie = (name: string): string | null => {
  const nameEQ = `${encodeURIComponent(name)}=`;
  const cookies = document.cookie.split(';');

  for (let cookie of cookies) {
    cookie = cookie.trim();
    if (cookie.startsWith(nameEQ)) {
      return decodeURIComponent(cookie.substring(nameEQ.length));
    }
  }

  return null;
};

/**
 * Remove a cookie
 */
export const removeCookie = (name: string): void => {
  setCookie(name, '', { maxAge: 0 });
};

/**
 * Get all cookies as an object
 */
export const getAllCookies = (): Record<string, string> => {
  const cookies: Record<string, string> = {};
  document.cookie.split(';').forEach((cookie) => {
    const [name, value] = cookie.trim().split('=');
    if (name && value) {
      cookies[decodeURIComponent(name)] = decodeURIComponent(value);
    }
  });
  return cookies;
};

export default {
  setCookie,
  getCookie,
  removeCookie,
  getAllCookies,
};
