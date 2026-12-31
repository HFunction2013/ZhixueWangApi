/**
 * @fileoverview 智学网手机端 API HTTP 请求封装。
 *
 * 所有 module/ 下的 API 模块通过 `useAxios(config)` 调用本模块，统一处理：
 * 1. 手机端 OkHttp Interceptor 同款请求头：
 *    deviceId / deviceMac（Base64）、browserVersion / channelId（Android_ 前缀）、
 *    appName / channel / resolution / deviceType / appTag、
 *    authbizcode / authguid / authtimestamp / authtoken 签名；
 * 2. 登录后携带 `sucUserToken` 请求头、RC4 加密的 `userId` 请求头，
 *    并像手机端 `RequestParams` 一样自动把 `token` 注入 query 或表单；
 * 3. 识别 token 失效（HttpOnly 响应头 `tokenstatus` + 空响应体 / 302 / 401 / 403）；
 * 4. 返回 KuGouMusicApi 风格的 `{ status, body, headers }`。
 *
 * 注意：手机端不使用网页端 Cookie，也不使用 `/container/app/token/getToken` 的 XToken。
 *
 * @module request
 */

const axios = require('axios');
const { md5, base64, signHeaders, encodeUserId } = require('./crypto');
const { resolveProxy } = require('./runtime');

const APP_NAME = 'com.iflytek.elpmobile.smartlearning';
const USER_AGENT = 'okhttp/3.12.0';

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

/**
 * 合并手机端设备信息（可用环境变量或单次请求 device 覆盖）。
 * @param {Record<string,any>} [device]
 * @returns {Record<string,string>}
 */
function getDeviceConfig(device = {}) {
  const pick = (...values) => {
    for (const value of values) {
      if (value !== undefined && value !== null && String(value) !== '') return String(value);
    }
    return '';
  };
  return {
    deviceId: pick(device.deviceId, device.device_id, process.env.ZHIXUE_DEVICE_ID, 'zhixuewang-api'),
    deviceMac: pick(device.deviceMac, device.device_mac, process.env.ZHIXUE_DEVICE_MAC, '00:00:00:00:00:00'),
    appVersion: pick(device.appVersion, device.app_version, process.env.ZHIXUE_APP_VERSION, '1.8.2624'),
    channel: pick(device.channel, process.env.ZHIXUE_CHANNEL, '11000001'),
    appTag: pick(device.appTag, device.app_tag, process.env.ZHIXUE_APP_TAG, ''),
    deviceType: pick(device.deviceType, device.device_type, process.env.ZHIXUE_DEVICE_TYPE, 'android'),
    deviceName: pick(device.deviceName, device.device_name, process.env.ZHIXUE_DEVICE_NAME, ''),
    resolution: pick(device.resolution, process.env.ZHIXUE_RESOLUTION, '1080*1920'),
    sucAccessDeviceId: pick(device.sucAccessDeviceId, device.access_device_id, process.env.ZHIXUE_ACCESS_DEVICE_ID, ''),
    sucOriginAppKey: pick(device.sucOriginAppKey, device.sso_key, process.env.ZHIXUE_SSO_KEY, ''),
  };
}

/**
 * 生成手机端 OkHttp 拦截器等价的公共请求头。
 *
 * @param {object} options
 * @param {string} [options.token] 登录返回的 token
 * @param {string} [options.userId] 登录返回的 userId / childrenId
 * @param {Record<string,any>} [options.device]
 * @returns {Record<string,string>}
 */
function buildMobileHeaders({ token, userId, device } = {}) {
  const cfg = getDeviceConfig(device);
  const headers = {
    'User-Agent': USER_AGENT,
    Accept: 'application/json, text/plain, */*',
    deviceId: base64(cfg.deviceId),
    browserVersion: `Android_${cfg.appVersion}`,
    channelId: `Android_${cfg.channel}`,
    deviceMac: base64(cfg.deviceMac),
    appName: APP_NAME,
    channel: cfg.channel,
    resolution: cfg.resolution,
    deviceType: cfg.deviceType,
    ...signHeaders(getSalt()),
  };
  if (cfg.appTag) headers.appTag = cfg.appTag;
  if (cfg.deviceName) headers.deviceName = encodeURIComponent(cfg.deviceName);
  if (cfg.sucAccessDeviceId) headers.sucAccessDeviceId = cfg.sucAccessDeviceId;
  if (cfg.sucOriginAppKey) headers.sucOriginAppKey = cfg.sucOriginAppKey;
  if (userId) {
    try {
      headers.userId = encodeUserId(userId);
    } catch (_) {
      // 与手机端拦截器一致：userId 编码失败不影响主请求
    }
  }
  if (token) headers.sucUserToken = String(token);
  return headers;
}

/**
 * 从参数或 Authorization 头解析 token / userId。
 * @param {Record<string,any>} params
 * @param {Record<string,any>} headers
 * @returns {{ token: string, userId: string }}
 */
function extractAuth(params = {}, headers = {}) {
  let token = params.token ?? params.sucUserToken ?? params.suc_user_token ?? '';
  let userId = params.user_id ?? params.userId ?? '';
  const authorization = headers.Authorization || headers.authorization;
  if (!token && typeof authorization === 'string') {
    token = authorization.replace(/^Bearer\s+/i, '').trim();
  }
  return { token: token ? String(token) : '', userId: userId ? String(userId) : '' };
}

function formEncode(obj) {
  const form = new URLSearchParams();
  for (const [k, v] of Object.entries(obj || {})) {
    if (v !== undefined && v !== null) form.append(k, String(v));
  }
  return form.toString();
}

/**
 * 发送一次智学网手机端 API 请求。
 *
 * @param {object} options
 * @param {string} options.url 接口路径（如 `/zhixuebao/report/getPageAllExamList`）
 * @param {'GET'|'POST'} [options.method='GET']
 * @param {Record<string,any>} [options.params] 查询参数
 * @param {Record<string,any>} [options.data] 请求体参数（POST，表单编码）
 * @param {string} [options.token] 登录 token
 * @param {string} [options.userId] 登录返回的 userId
 * @param {boolean} [options.needToken=true] 是否自动注入 token / sucUserToken
 * @param {Record<string,any>} [options.device] 设备信息覆盖
 * @param {Record<string,string>} [options.headers]
 * @param {string} [options.baseURL]
 * @param {number} [options.timeout]
 * @param {any} [options.proxy]
 * @returns {Promise<{status:number, body:any, headers:Record<string,any>}>}
 */
async function createRequest(options = {}) {
  const {
    url,
    method = 'GET',
    params,
    data,
    needToken = true,
    device,
    headers = {},
    baseURL,
    timeout,
  } = options;

  if (!url) throw upstreamError('缺少接口路径 url', 500);

  const { token, userId } = extractAuth({
    token: options.token ?? options.sucUserToken ?? params?.token ?? data?.token,
    user_id: options.user_id ?? options.userId ?? params?.user_id ?? params?.userId ?? data?.user_id ?? data?.userId,
  }, headers);

  if (needToken && !token) {
    throw authError('缺少登录 token，请先调用 /login 获取 token');
  }

  const finalParams = { ...(params || {}) };
  const finalData = { ...(data || {}) };
  const upperMethod = String(method).toUpperCase();
  if (needToken) {
    if (upperMethod === 'GET') {
      if (finalParams.token === undefined) finalParams.token = token;
    } else if (finalData.token === undefined && !String(url).includes('token')) {
      finalData.token = token;
    }
  }

  const finalBaseURL = (baseURL || getBaseURL()).replace(/\/+$/, '');
  const fullUrl = url.startsWith('http') ? url : finalBaseURL + url;

  const finalHeaders = {
    ...buildMobileHeaders({ token: needToken ? token : '', userId: needToken ? userId : '', device }),
    ...headers,
  };

  const axiosConfig = {
    headers: finalHeaders,
    timeout: getTimeout(timeout),
    proxy: options.proxy === undefined ? resolveProxy() : options.proxy,
    maxRedirects: 0,
    validateStatus: () => true,
    method: upperMethod,
    url: fullUrl,
  };
  if (Object.keys(finalParams).length) axiosConfig.params = finalParams;
  if (upperMethod !== 'GET' && Object.keys(finalData).length) {
    // 手机端 RequestParams 以 application/x-www-form-urlencoded 提交
    axiosConfig.data = formEncode(finalData);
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
  const tokenStatus = resp.headers && (resp.headers.tokenstatus || resp.headers.Tokenstatus);
  if (typeof body === 'string') {
    const text = body.trim();
    if (!text) {
      if (tokenStatus) throw authError(`token 无效或已过期（tokenstatus=${tokenStatus}）`);
      throw upstreamError('接口返回空响应', 502);
    }
    if (!text.startsWith('{')) {
      // 被重定向到 HTML 登录页或错误页
      throw authError();
    }
    try {
      body = JSON.parse(text);
    } catch (_) {
      throw upstreamError(`接口返回了无法解析的内容：${text.slice(0, 200)}`, 502);
    }
  } else if (body === '' || body === undefined) {
    if (tokenStatus) throw authError(`token 无效或已过期（tokenstatus=${tokenStatus}）`);
    throw upstreamError('接口返回空响应', 502);
  }
  if (body === null || typeof body !== 'object') {
    throw upstreamError('接口返回格式异常', 502);
  }

  return {
    status: 200,
    body,
    headers: {},
  };
}

module.exports = { createRequest, buildMobileHeaders, getDeviceConfig, ZhixueApiError };
