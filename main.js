/**
 * @fileoverview ZhixueWangApi 编程式 API 入口。
 *
 * 不启动 HTTP 服务，直接以函数方式调用各接口：
 * ```js
 * const api = require('./main');
 * const res = await api.exam_list({ cookie: 'loginUserName=...; ...', report_type: 'exam' });
 * console.log(res.body);
 * ```
 * 模块文件名（去 .js）即函数名，返回值与 HTTP 接口一致：`{ status, body, cookie, headers }`。
 *
 * @module main
 */

const fs = require('node:fs');
const path = require('node:path');
const { cookieToJson } = require('./util/util');
const { createRequest, getXToken, clearTokenCache } = require('./util/request');
const { startService, getModulesDefinitions, constructServer } = require('./server');
const util = require('./util');

const api = {};

const modulesPath = path.join(__dirname, 'module');
for (const file of fs.readdirSync(modulesPath).sort()) {
  if (!file.endsWith('.js') || file.startsWith('_')) continue;
  const identifier = file.split('.').shift();
  const mod = require(path.join(modulesPath, file));
  api[identifier] = async (params = {}) => {
    const query = { ...params, cookie: cookieToJson(params.cookie) };
    return mod(query, (config) => createRequest(config));
  };
}

module.exports = {
  ...api,
  createRequest,
  getXToken,
  clearTokenCache,
  startService,
  getModulesDefinitions,
  constructServer,
  util,
};
