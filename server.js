/**
 * @fileoverview ZhixueWangApi 服务器核心模块
 *
 * 基于 Express 构建：
 * - 自动扫描 `module/` 目录并注册路由（文件名下划线转斜杠，如 `exam_list.js` → `/exam/list`）
 * - 解析 Cookie（请求头 Cookie、query/body 中的 cookie 参数、Authorization 头）
 * - 统一参数合并与错误响应（`{ code, msg, data }`，业务错误保留上游原始响应体）
 * - 提供内存缓存（默认 2 分钟，`ZHIXUE_CACHE_TTL` 可调，`no_cache=1` 或 `timestamp` 可绕过）
 *
 * @module server
 */

const fs = require('node:fs');
const path = require('node:path');
const express = require('express');
require('dotenv').config();
const { cookieToJson } = require('./util/util');
const { createRequest } = require('./util/request');
const { createCache } = require('./util/apicache');

function safeDecode(text) {
  try {
    return decodeURIComponent(text);
  } catch (_) {
    return text;
  }
}

function parseCookieHeader(header) {
  const cookies = {};
  String(header || '')
    .split(/;\s+/)
    .forEach((pair) => {
      const idx = pair.indexOf('=');
      if (idx < 1) return;
      const key = safeDecode(pair.slice(0, idx)).trim();
      const value = safeDecode(pair.slice(idx + 1)).trim();
      if (key) cookies[key] = value;
    });
  return cookies;
}

/**
 * 扫描 module 目录，生成模块定义列表。
 *
 * @param {string} modulesPath module 目录绝对路径
 * @param {Record<string,string>} [specificRoute] 自定义文件名到路由的映射
 * @param {boolean} [doRequire=true] 是否 require 模块
 * @returns {Promise<Array<{identifier:string, route:string, module:any}>>}
 */
async function getModulesDefinitions(modulesPath, specificRoute = {}, doRequire = true) {
  const files = await fs.promises.readdir(modulesPath);
  const parseRoute = (fileName) =>
    specificRoute && fileName in specificRoute
      ? specificRoute[fileName]
      : `/${fileName.replace(/\.(js)$/i, '').replace(/_/g, '/')}`;

  return files
    .slice()
    .sort()
    .filter((fileName) => fileName.endsWith('.js') && !fileName.startsWith('_'))
    .map((fileName) => {
      const identifier = fileName.split('.').shift();
      const route = parseRoute(fileName);
      const modulePath = path.resolve(modulesPath, fileName);
      const mod = doRequire ? require(modulePath) : modulePath;
      return { identifier, route, module: mod };
    });
}

/**
 * 构建 Express 应用实例。
 *
 * @param {Array<{identifier:string, route:string, module:Function}>} [moduleDefs]
 * @returns {Promise<import('express').Express>}
 */
async function constructServer(moduleDefs) {
  const app = express();
  const { CORS_ALLOW_ORIGIN } = process.env;

  app.set('trust proxy', true);
  app.use((req, res, next) => {
    if (req.path !== '/' && !req.path.includes('.')) {
      res.set({
        'Access-Control-Allow-Credentials': true,
        'Access-Control-Allow-Origin': CORS_ALLOW_ORIGIN || req.headers.origin || '*',
        'Access-Control-Allow-Headers': 'Authorization,X-Requested-With,Content-Type,Cache-Control,XToken',
        'Access-Control-Allow-Methods': 'PUT,POST,GET,DELETE,OPTIONS',
        'Content-Type': 'application/json; charset=utf-8',
      });
    }
    if (req.method === 'OPTIONS') return res.status(204).end();
    return next();
  });

  app.use((req, _res, next) => {
    req.cookies = parseCookieHeader(req.headers.cookie);
    next();
  });

  app.use(express.json({ limit: '16mb', reviver: (key, value) => (key === '__proto__' ? undefined : value) }));
  app.use(express.urlencoded({ extended: false, limit: '5mb' }));
  const cache = createCache(Number(process.env.ZHIXUE_CACHE_TTL ?? 120));

  const moduleDefinitions = moduleDefs || (await getModulesDefinitions(path.join(__dirname, 'module'), {}));

  app.get('/health', (_req, res) => {
    res.status(200).send({ code: 200, msg: 'ok', data: { status: 'up', uptime: process.uptime() } });
  });

  app.get('/', (_req, res) => {
    res.status(200).send({
      code: 200,
      msg: 'ok',
      data: {
        name: 'ZhixueWangApi',
        version: require('./package.json').version,
        endpoints: moduleDefinitions.map((d) => d.route),
      },
    });
  });

  app.use(express.static(path.join(__dirname, 'public')));

  for (const moduleDef of moduleDefinitions) {
    app.use(moduleDef.route, async (req, res) => {
      [req.query, req.body].forEach((item) => {
        if (item && typeof item.cookie === 'string') {
          item.cookie = cookieToJson(item.cookie);
        }
      });

      const { cookie, ...queryParams } = req.query;
      const body = Buffer.isBuffer(req.body) ? { data: req.body } : req.body || {};
      const merged = Object.assign(
        Object.create(null),
        { cookie: Object.assign(Object.create(null), req.cookies, cookie) },
        queryParams,
        body
      );

      const authHeader = req.headers['authorization'];
      if (authHeader) {
        merged.cookie = { ...merged.cookie, ...cookieToJson(authHeader) };
      }

      const bypassCache = merged.no_cache === '1' || merged.no_cache === 'true' || merged.timestamp !== undefined;
      const cacheKey = `${req.method}:${req.originalUrl}:${JSON.stringify(body)}:${JSON.stringify(merged.cookie)}`;
      if (!bypassCache) {
        const hit = cache.get(cacheKey);
        if (hit) return res.status(hit.status).send(hit.body);
      }

      try {
        const moduleResponse = await moduleDef.module(merged, (config) => createRequest(config));
        console.log('[OK]', safeDecode(req.originalUrl));

        const cookies = moduleResponse.cookie;
        if (!merged.noCookie && Array.isArray(cookies) && cookies.length > 0) {
          const suffix = req.protocol === 'https' ? '; PATH=/; SameSite=None; Secure' : '; PATH=/';
          res.append('Set-Cookie', cookies.map((c) => `${c}${suffix}`));
        }
        const status = Number.isInteger(moduleResponse.status) ? moduleResponse.status : 200;
        if (status === 200 && !bypassCache) cache.set(cacheKey, { status, body: moduleResponse.body });
        res.header(moduleResponse.headers || {}).status(status).send(moduleResponse.body);
      } catch (e) {
        const status = Number.isInteger(e.status) ? e.status : 500;
        console.log('[ERR]', safeDecode(req.originalUrl), { status, body: e.body });
        if (!e.body) {
          res.status(404).send({ code: 404, data: null, msg: 'Not Found' });
          return;
        }
        res.header(e.headers || {}).status(status).send(e.body);
      }
    });
  }

  app.use((_req, res) => {
    res.status(404).send({ code: 404, msg: 'Not Found', data: null });
  });

  return app;
}

// 兼容 KuGouMusicApi 的拼写习惯
const consturctServer = constructServer;

/**
 * 启动 HTTP 服务。
 * @returns {Promise<import('express').Express & {service: import('http').Server}>}
 */
async function startService() {
  const port = Number(process.env.PORT || '3000');
  const host = process.env.HOST || '';
  const app = await constructServer();
  app.service = app.listen(port, host, () => {
    console.log(`server running @ http://${host || 'localhost'}:${port}`);
  });
  return app;
}

module.exports = { startService, getModulesDefinitions, constructServer, consturctServer };
