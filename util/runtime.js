/**
 * @fileoverview 运行期配置：命令行参数覆盖环境变量、代理配置解析。
 */

/**
 * 应用命令行参数覆盖，例如：
 * - `--proxy=http://127.0.0.1:7890`
 * - `--port=4000`
 * - `--host=127.0.0.1`
 * - `--base-url=https://www.zhixue.com`
 */
function applyCliOverrides(argv = process.argv.slice(2)) {
  for (const arg of argv) {
    const m = /^--([a-z-]+)=(.*)$/.exec(arg);
    if (!m) continue;
    const key = m[1].replace(/-/g, '_').toUpperCase();
    const map = {
      PROXY: 'ZHIXUE_PROXY',
      PORT: 'PORT',
      HOST: 'HOST',
      BASE_URL: 'ZHIXUE_BASE_URL',
      TIMEOUT: 'ZHIXUE_TIMEOUT',
      CACHE_TTL: 'ZHIXUE_CACHE_TTL',
    };
    if (map[key] && m[2] !== '') process.env[map[key]] = m[2];
  }
}

/**
 * 解析代理配置，返回 axios 可用的 proxy 对象；未配置时返回 false。
 * @returns {false|{protocol:string,host:string,port:number}|{host:string,port:number}}
 */
function resolveProxy() {
  const raw = process.env.ZHIXUE_PROXY;
  if (!raw) return false;
  try {
    const u = new URL(raw);
    const protocol = u.protocol.replace(':', '');
    return { protocol, host: u.hostname, port: Number(u.port) || (protocol === 'https' ? 443 : 80) };
  } catch (_) {
    return false;
  }
}

module.exports = { applyCliOverrides, resolveProxy };
