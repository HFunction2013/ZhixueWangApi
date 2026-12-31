/**
 * @fileoverview 轻量内存缓存：对成功的响应按「方法 + URL + 请求体 + Cookie」缓存指定秒数。
 */

const DEFAULT_TTL_SECONDS = 120;

/**
 * 创建缓存实例。
 * @param {number} ttlSeconds 缓存时长（秒），<=0 表示不缓存
 */
function createCache(ttlSeconds = DEFAULT_TTL_SECONDS) {
  const store = new Map();
  const ttlMs = Number(ttlSeconds) * 1000;

  function get(key) {
    if (ttlMs <= 0) return undefined;
    const entry = store.get(key);
    if (!entry) return undefined;
    if (Date.now() > entry.expiresAt) {
      store.delete(key);
      return undefined;
    }
    return entry.value;
  }

  function set(key, value) {
    if (ttlMs <= 0) return;
    if (store.size > 500) {
      const now = Date.now();
      for (const [k, v] of store) {
        if (now > v.expiresAt) store.delete(k);
      }
    }
    store.set(key, { value, expiresAt: Date.now() + ttlMs });
  }

  function clear() {
    store.clear();
  }

  return { get, set, clear, ttlSeconds: ttlMs / 1000 };
}

module.exports = { createCache };
