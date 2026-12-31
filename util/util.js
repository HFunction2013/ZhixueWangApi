/**
 * @fileoverview 通用工具函数：Cookie 解析 / 序列化、参数读取等。
 */

/**
 * 将多种形式的 Cookie 解析为普通对象。
 * 支持：
 * - `"a=b; c=d"` 字符串（可带 `Cookie:` 前缀）
 * - `"{\"a\":\"b\"}"` JSON 字符串
 * - 已解析的对象
 *
 * @param {string|Record<string,string>|null|undefined} input
 * @returns {Record<string,string>}
 */
function cookieToJson(input) {
  if (!input) return {};
  if (typeof input === 'object' && !Array.isArray(input)) {
    const out = {};
    for (const [k, v] of Object.entries(input)) {
      if (String(k).trim() && v !== undefined && v !== null) out[String(k).trim()] = String(v);
    }
    return out;
  }
  let text = String(input).trim();
  if (text.toLowerCase().startsWith('cookie:')) text = text.slice(7).trim();
  if (text.startsWith('{')) {
    try {
      const data = JSON.parse(text);
      if (data && typeof data === 'object' && !Array.isArray(data)) {
        return cookieToJson(data);
      }
    } catch (_) {
      // fall through to key=value parsing
    }
  }
  const cookies = {};
  for (const chunk of text.replace(/[\r\n]+/g, ';').split(';')) {
    const item = chunk.trim();
    if (!item) continue;
    const eq = item.indexOf('=');
    if (eq < 1) continue;
    const key = item.slice(0, eq).trim();
    let value = item.slice(eq + 1).trim();
    try {
      value = decodeURIComponent(value);
    } catch (_) {
      // keep raw value when it is not URI-encoded
    }
    if (key) cookies[key] = value;
  }
  return cookies;
}

/**
 * 将 Cookie 对象序列化为请求头字符串。
 *
 * @param {Record<string,string>} obj
 * @returns {string}
 */
function cookieToString(obj) {
  return Object.entries(obj || {})
    .map(([k, v]) => `${k}=${v}`)
    .join('; ');
}

/**
 * 若 Cookie 中存在 loginUserName 且缺少 uname，则按网页端做法补上 base64 的 uname。
 *
 * @param {Record<string,string>} cookies
 * @returns {Record<string,string>}
 */
function normalizeCookies(cookies) {
  const obj = { ...(cookies || {}) };
  if (obj.loginUserName && !obj.uname) {
    obj.uname = Buffer.from(String(obj.loginUserName), 'utf8').toString('base64');
  }
  return obj;
}

/**
 * 从 params 中按多个候选键名取第一个非空值。
 *
 * @param {Record<string,any>} params
 * @param {string[]} keys
 * @param {any} [fallback]
 * @returns {any}
 */
function pick(params, keys, fallback = undefined) {
  for (const key of keys) {
    if (params && params[key] !== undefined && params[key] !== null && params[key] !== '') {
      return params[key];
    }
  }
  return fallback;
}

module.exports = { cookieToJson, cookieToString, normalizeCookies, pick };
