const { signToken, verifyToken } = require('./security');
const db = require('./db');

const SESSION_COOKIE = 'sa_session';
const FLASH_COOKIE = 'sa_flash';
const SESSION_TTL = 7 * 24 * 60 * 60 * 1000;

function parseCookies(req) {
  const result = {};
  const header = req.headers.cookie;
  if (!header) return result;
  for (const part of header.split(';')) {
    const index = part.indexOf('=');
    if (index === -1) continue;
    const name = part.slice(0, index).trim();
    const value = part.slice(index + 1).trim();
    try {
      result[name] = decodeURIComponent(value);
    } catch {
      result[name] = value;
    }
  }
  return result;
}

function setCookie(res, name, value, maxAge) {
  const attributes = [`${name}=${encodeURIComponent(value)}`, 'Path=/', 'HttpOnly', 'SameSite=Lax'];
  if (maxAge !== undefined) attributes.push(`Max-Age=${Math.floor(maxAge / 1000)}`);
  res.append('Set-Cookie', attributes.join('; '));
}

function clearCookie(res, name) {
  setCookie(res, name, '', 0);
}

async function attachUser(req, res, next) {
  try {
    const cookies = parseCookies(req);
    const payload = verifyToken(cookies[SESSION_COOKIE]);
    req.user = null;
    if (payload && payload.id) {
      const user = await db.get('SELECT id, username, role, location_id FROM users WHERE id = ?', [payload.id]);
      if (user) req.user = user;
    }

    req.flash = null;
    if (cookies[FLASH_COOKIE]) {
      try {
        req.flash = JSON.parse(Buffer.from(cookies[FLASH_COOKIE], 'base64url').toString('utf8'));
      } catch {
        req.flash = null;
      }
      clearCookie(res, FLASH_COOKIE);
    }
    next();
  } catch (error) {
    next(error);
  }
}

function login(res, user) {
  const payload = { id: user.id, role: user.role, exp: Date.now() + SESSION_TTL };
  setCookie(res, SESSION_COOKIE, signToken(payload), SESSION_TTL);
}

function logout(res) {
  clearCookie(res, SESSION_COOKIE);
}

function setFlash(res, message, type = 'info') {
  const value = Buffer.from(JSON.stringify({ message, type })).toString('base64url');
  setCookie(res, FLASH_COOKIE, value, 60 * 1000);
}

function requireRole(role) {
  return (req, res, next) => {
    if (!req.user || req.user.role !== role) {
      setFlash(res, 'Please log in to continue.', 'error');
      return res.redirect(role === 'admin' ? '/admin/login' : '/trainer/login');
    }
    next();
  };
}

module.exports = { attachUser, login, logout, setFlash, requireRole };
