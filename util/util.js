/**
 * @fileoverview 通用参数工具函数。
 */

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

module.exports = { pick };
