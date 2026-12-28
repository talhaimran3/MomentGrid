function cookieOptions(env, path, maxAge) {
  const secure = env.NODE_ENV === 'production' ? '; Secure' : '';
  return `Path=${path}; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`;
}

export function readCookie(req, name) {
  const header = req.headers.cookie || '';

  for (const item of header.split(';')) {
    const separator = item.indexOf('=');
    if (separator === -1) continue;

    const key = item.slice(0, separator).trim();
    if (key !== name) continue;

    try {
      return decodeURIComponent(item.slice(separator + 1).trim());
    } catch {
      return null;
    }
  }

  return null;
}

export function setHttpOnlyCookie(res, name, value, options = {}) {
  const path = options.path || '/';
  const maxAge = Number.isInteger(options.maxAge) ? options.maxAge : 60 * 60 * 24 * 7;
  const cookie = `${name}=${encodeURIComponent(value)}; ${cookieOptions(process.env, path, maxAge)}`;
  res.append('Set-Cookie', cookie);
}

export function clearHttpOnlyCookie(res, name, path = '/') {
  const cookie = `${name}=; ${cookieOptions(process.env, path, 0)}`;
  res.append('Set-Cookie', cookie);
}
