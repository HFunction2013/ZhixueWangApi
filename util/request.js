/**
 * @fileoverview 智学网 API HTTP 请求封装。
 *
 * 所有 module/ 下的 API 模块通过 `useAxios(config)` 调用本模块，统一处理：
 * 1. 携带会话 Cookie（`loginUserName` 自动派生 `uname`）
 * 2. 生成每次请求的 auth 签名头（authbizcode / authguid / authtimestamp / authtoken）
 * 3. 自动获取并缓存 XToken（`/container/app/token/getToken`，默认 25 分钟有效）
 * 4. 按需把 token 放入请求体（`tokenInData`）或查询串（`tokenInQuery`）
 * 5. 识别登录失效（302/401/403/HTML 登录页/空响应）并抛出带统一结构的错误
 * 6. 返回 KuGouMusicApi 风格的 `{ status, body, cookie, headers }`
 *
 * @module request
 */

const axios = require('axios');
const { cookieToJson, cookieToString, normalizeCookies } = require('./util');
const { md5, signHeaders } = require('./crypto');
const { resolveProxy } = require('./runtime');

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 ' +
  '(KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

/** XToken 缓存：key 为 Cookie 串的 md5，value 为 { token, at } */
const tokenCache = new Map();
/** XToken 有效期（毫秒），官方约 30 分钟，这里保守取 25 分钟 */
const XTOKEN_TTL_MS = 25 * 60 * 1000;

/**
 * 统一的 API 错误对象，server.js 捕获后直接把 `status` / `body` 返回给客户端。
 */
class ZhixueApiError extends Error {
  /**
   * @param {string} message
   * @param {number} [status]
   * @param {any} [body]
   * @param {any} [code]
   */
  constructor(message, status = 500, body = null, code = null) {
    super(message);
    this.name = 'ZhixueApiError';
    this.status = status;
    this.code = code;
    this.body = body || { code: status, msg: message, data: null };
  }
}

function authError(message = '登录状态已失效，请重新登录') {
  return new ZhixueApiError(message, 401, { code: 401, msg: message, data: null }, 401);
}

function upstreamError(message, status = 502) {
  return new ZhixueApiError(message, status, { code: status, msg: message, data: null }, status);
}

function getBaseURL() {
  return (process.env.ZHIXUE_BASE_URL || 'https://www.zhixue.com').replace(/\/+$/, '');
}

function getSalt() {
  return process.env.ZHIXUE_AUTH_SALT || 'iflytek!@#123student';
}

function getTimeout(timeout) {
  const value = Number(timeout || process.env.ZHIXUE_TIMEOUT || 30000);
  return Number.isFinite(value) && value > 0 ? value : 30000;
}

function buildAxiosOptions({ timeout, cookieHeader, xtoken, headers = {}, proxy }) {
  const finalHeaders = {
    'User-Agent': USER_AGENT,
    Accept: 'application/json, text/plain, */*',
    'Accept-Language': 'zh-CN,zh;q=0.9',
    'X-Requested-With': 'XMLHttpRequest',
    Cookie: cookieHeader,
    ...signHeaders(getSalt()),
    ...headers,
  };
  if (xtoken) finalHeaders.XToken = xtoken;
  return {
    headers: finalHeaders,
    timeout: getTimeout(timeout),
    proxy: proxy === undefined ? resolveProxy() : proxy,
    maxRedirects: 0,
    validateStatus: () => true,
  };
}

/**
 * 获取指定 Cookie 会话对应的 XToken（带缓存）。
 *
 * @param {Record<string,string>} cookieObj 规范化后的 Cookie 对象
 * @param {object} [options]
 * @param {boolean} [options.force] 强制刷新
 * @param {string} [options.baseURL]
 * @param {number} [options.timeout]
 * @param {any} [options.proxy]
 * @returns {Promise<string>}
 */
async function getXToken(cookieObj, options = {}) {
  const cookieHeader = cookieToString(cookieObj);
  const cacheKey = md5(cookieHeader);
  const cached = tokenCache.get(cacheKey);
  if (!options.force && cached && Date.now() - cached.at < XTOKEN_TTL_MS) {
    return cached.token;
  }

  const baseURL = (options.baseURL || getBaseURL()).replace(/\/+$/, '');
  const url = baseURL + '/container/app/token/getToken';
  let resp;
  try {
    resp = await axios.get(url, buildAxiosOptions({
      timeout: options.timeout,
      cookieHeader,
      headers: {},
      proxy: options.proxy,
    }));
  } catch (err) {
    throw upstreamError(`获取 XToken 失败：${err.message}`, 502);
  }

  if ([301, 302, 401, 403].includes(resp.status)) throw authError();
  let data = resp.data;
  if (typeof data === 'string') {
    try {
      data = JSON.parse(data);
    } catch (_) {
      throw authError();
    }
  }
  const token = data && data.result;
  const code = data && data.errorCode;
  const ok = code === undefined || code === null || ['0', '0000', 'none', 'None'].includes(String(code).toLowerCase());
  if (!token || !ok) throw authError();

  tokenCache.set(cacheKey, { token: String(token), at: Date.now() });
  return String(token);
}

/** 清空 XToken 缓存（测试或切换账号时使用） */
function clearTokenCache() {
  tokenCache.clear();
}

function extractCookies(setCookie) {
  if (!Array.isArray(setCookie)) return [];
  return setCookie.map((item) => String(item).split(';')[0]).filter((item) => item.includes('='));
}

/**
 * 发送一次智学网 API 请求。
 *
 * @param {object} options
 * @param {string} options.url 接口路径（如 `/zxbReport/report/getPageAllExamList`）
 * @param {'GET'|'POST'} [options.method='GET']
 * @param {Record<string,any>} [options.params] 查询参数
 * @param {Record<string,any>} [options.data] 请求体参数（POST，表单编码）
 * @param {Record<string,string>|string} [options.cookie] 会话 Cookie
 * @param {Record<string,string>} [options.headers]
 * @param {boolean} [options.needToken=true] 是否携带 XToken（请求头）
 * @param {boolean} [options.tokenInData=false] 是否把 XToken 同时放入请求体 `token`
 * @param {boolean} [options.tokenInQuery=false] 是否把 XToken 同时放入查询参数 `token`
 * @param {string} [options.baseURL]
 * @param {number} [options.timeout]
 * @param {any} [options.proxy]
 * @returns {Promise<{status:number, body:any, cookie:string[], headers:Record<string,any>}>}
 */
async function createRequest(options = {}) {
  const {
    url,
    method = 'GET',
    params,
    data,
    cookie,
    headers = {},
    needToken = true,
    tokenInData = false,
    tokenInQuery = false,
    baseURL,
    timeout,
  } = options;

  if (!url) throw upstreamError('缺少接口路径 url', 500);

  const cookieObj = normalizeCookies(cookieToJson(cookie));
  const cookieHeader = cookieToString(cookieObj);

  let xtoken = null;
  if (needToken) {
    xtoken = await getXToken(cookieObj, { baseURL, timeout, proxy: options.proxy });
  }

  const finalParams = { ...(params || {}) };
  const finalData = { ...(data || {}) };
  if (xtoken && tokenInQuery) finalParams.token = xtoken;
  if (xtoken && tokenInData) finalData.token = xtoken;

  const finalBaseURL = (baseURL || getBaseURL()).replace(/\/+$/, '');
  const fullUrl = url.startsWith('http') ? url : finalBaseURL + url;
  const upperMethod = String(method).toUpperCase();

  const axiosConfig = buildAxiosOptions({
    timeout,
    cookieHeader,
    xtoken,
    headers,
    proxy: options.proxy,
  });
  axiosConfig.method = upperMethod;
  axiosConfig.url = fullUrl;
  if (Object.keys(finalParams).length) axiosConfig.params = finalParams;
  if (upperMethod !== 'GET' && Object.keys(finalData).length) {
    // 网页端以 application/x-www-form-urlencoded 提交，保持与浏览器一致
    const form = new URLSearchParams();
    for (const [k, v] of Object.entries(finalData)) {
      if (v !== undefined && v !== null) form.append(k, String(v));
    }
    axiosConfig.data = form.toString();
    axiosConfig.headers['Content-Type'] = 'application/x-www-form-urlencoded;charset=UTF-8';
  }

  let resp;
  try {
    resp = await axios.request(axiosConfig);
  } catch (err) {
    throw upstreamError(`请求失败：${err.message}`, 502);
  }

  if ([301, 302, 401, 403].includes(resp.status)) throw authError();
  if (resp.status >= 400) {
    throw upstreamError(`请求失败（HTTP ${resp.status}）：${fullUrl}`, 502);
  }

  let body = resp.data;
  if (typeof body === 'string') {
    const text = body.trim();
    if (!text) {
      const tokenStatus = resp.headers && resp.headers.tokenstatus;
      const hint = tokenStatus ? 'XToken 无效或登录已失效' : '接口返回空响应';
      if (tokenStatus) throw authError(hint);
      throw upstreamError(`接口返回空响应（${hint}）`, 502);
    }
    if (!text.startsWith('{')) {
      // 被重定向到了 HTML 登录页或错误页
      throw authError();
    }
    try {
      body = JSON.parse(text);
    } catch (_) {
      throw upstreamError(`接口返回了无法解析的内容：${text.slice(0, 200)}`, 502);
    }
  }
  if (body === null || typeof body !== 'object') {
    throw upstreamError('接口返回格式异常', 502);
  }

  return {
    status: 200,
    body,
    cookie: extractCookies(resp.headers && resp.headers['set-cookie']),
    headers: {},
  };
}

module.exports = { createRequest, getXToken, clearTokenCache, ZhixueApiError };
