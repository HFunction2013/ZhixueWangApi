/**
 * @fileoverview ZhixueWangApi 编程式 API 入口。
 *
 * 不启动 HTTP 服务，直接以函数方式调用各接口：
 * ```js
 * const api = require('./main');
 * const login = await api.login({ login_name: '...', password: '...' });
 * const token = login.body.token;
 * const userId = login.body.userId;
 * const res = await api.exam_list({ token, user_id: userId, report_type: 'exam' });
 * console.log(res.body);
 * ```
 * 模块文件名（去 .js）即函数名，返回值与 HTTP 接口一致：`{ status, body, headers }`。
 *
 * @module main
 */

const fs = require('node:fs');
const path = require('node:path');
const { createRequest, buildMobileHeaders, ZhixueApiError } = require('./util/request');
const { startService, getModulesDefinitions, constructServer } = require('./server');
const crypto = require('./util/crypto');
const util = require('./util');

const api = {};

const modulesPath = path.join(__dirname, 'module');
for (const file of fs.readdirSync(modulesPath).sort()) {
  if (!file.endsWith('.js') || file.startsWith('_')) continue;
  const identifier = file.split('.').shift();
  const mod = require(path.join(modulesPath, file));
  api[identifier] = async (params = {}) => {
    return mod(params, (config) =>
      createRequest({
        token: params.token,
        userId: params.user_id ?? params.userId,
        ...config,
      })
    );
  };
}

module.exports = {
  ...api,
  createRequest,
  buildMobileHeaders,
  ZhixueApiError,
  crypto,
  startService,
  getModulesDefinitions,
  constructServer,
  util,
};
