/**
 * @fileoverview 智学网请求签名与哈希工具。
 */

const nodeCrypto = require('node:crypto');

/**
 * MD5 十六进制摘要。
 * @param {string} text
 * @returns {string}
 */
function md5(text) {
  return nodeCrypto.createHash('md5').update(String(text)).digest('hex');
}

/**
 * 生成随机 UUID（v4）。
 * @returns {string}
 */
function uuid() {
  return nodeCrypto.randomUUID();
}

/**
 * 生成智学网页端接口的 auth 签名请求头：
 * - authbizcode: 固定 "0001"
 * - authguid: 随机 UUID
 * - authtimestamp: 毫秒时间戳
 * - authtoken: md5(guid + timestamp + salt)
 *
 * @param {string} salt 签名盐值，默认 `iflytek!@#123student`
 * @returns {Record<string,string>}
 */
function signHeaders(salt = 'iflytek!@#123student') {
  const guid = uuid();
  const timestamp = String(Date.now());
  return {
    authbizcode: '0001',
    authguid: guid,
    authtimestamp: timestamp,
    authtoken: md5(guid + timestamp + salt),
  };
}

module.exports = { md5, uuid, signHeaders };
