/**
 * @fileoverview 智学网手机端请求签名、RC4 加密与哈希工具。
 *
 * 算法依据 APK v1.8.2624 (`com.iflytek.elpmobile.smartlearning`) 的
 * `libPackageUtils.so` 反编译结果：
 * - authbizcode: `jniGetAppCode(context)`，本包固定为 "0001"
 * - authtoken:   md5(authguid + authtimestamp + "iflytek!@#123student")
 * - password:    hex(RC4(password, "iflytek_pass_edp"))（小写十六进制）
 * - userId:      hex(RC4(userId, "iflytek_pass_edp"))（小写十六进制）
 */

const nodeCrypto = require('node:crypto');

/** native 加密密钥（com.iflytek.user.stu.b.a / RC4::encode 固定密钥） */
const RC4_KEY = 'iflytek_pass_edp';
/** 请求签名盐值（JniApkHelper::getAppPwd 默认返回值） */
const AUTH_SALT = 'iflytek!@#123student';

/**
 * MD5 十六进制摘要（小写）。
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
 * 标准 Base64 编码（Android Base64.NO_WRAP 等价）。
 * @param {string} text
 * @returns {string}
 */
function base64(text) {
  return Buffer.from(String(text), 'utf8').toString('base64');
}

/**
 * 标准 RC4 加密，返回原始字节。
 * @param {string|Buffer} data
 * @param {string} key
 * @returns {Buffer}
 */
function rc4Encode(data, key = RC4_KEY) {
  const input = Buffer.isBuffer(data) ? data : Buffer.from(String(data), 'utf8');
  const keyBytes = Buffer.from(String(key), 'utf8');
  if (!keyBytes.length) return Buffer.alloc(0);

  const s = new Uint8Array(256);
  for (let i = 0; i < 256; i += 1) s[i] = i;

  let j = 0;
  for (let i = 0; i < 256; i += 1) {
    j = (j + s[i] + keyBytes[i % keyBytes.length]) & 0xff;
    const tmp = s[i];
    s[i] = s[j];
    s[j] = tmp;
  }

  let i = 0;
  j = 0;
  const out = Buffer.alloc(input.length);
  for (let k = 0; k < input.length; k += 1) {
    i = (i + 1) & 0xff;
    j = (j + s[i]) & 0xff;
    const tmp = s[i];
    s[i] = s[j];
    s[j] = tmp;
    const ks = s[(s[i] + s[j]) & 0xff];
    out[k] = input[k] ^ ks;
  }
  return out;
}

/**
 * RC4 加密并转小写十六进制。
 *
 * 与 native `RC4::encode` 保持一致：`Bytes2HexString` 基于 strlen 处理密文，
 * 若密文中出现 0x00 会在该字节处截断。
 *
 * @param {string} text
 * @param {string} [key]
 * @returns {string}
 */
function rc4Hex(text, key = RC4_KEY) {
  let out = rc4Encode(text, key);
  const zero = out.indexOf(0);
  if (zero !== -1) out = out.subarray(0, zero);
  return out.toString('hex');
}

/**
 * 加密登录密码（对应 native `PackageUtils.jniEncryptPwd`）。
 * @param {string} password 明文密码
 * @returns {string}
 */
function encryptPassword(password) {
  return rc4Hex(String(password), RC4_KEY);
}

/**
 * 加密请求头 `userId`（对应 native `PackageUtils.jniCryptoRc4`）。
 * @param {string} userId 登录响应中的用户 id / children id
 * @returns {string}
 */
function encodeUserId(userId) {
  return rc4Hex(String(userId), RC4_KEY);
}

/**
 * 生成手机端 auth 签名请求头：
 * - authbizcode: 固定 "0001"
 * - authguid: 随机 UUID
 * - authtimestamp: 毫秒时间戳
 * - authtoken: md5(guid + timestamp + salt)
 *
 * @param {string} [salt]
 * @param {{ timeOffsetMs?: number }} [options]
 * @returns {Record<string,string>}
 */
function signHeaders(salt = AUTH_SALT, options = {}) {
  const guid = uuid();
  const timestamp = String(Date.now() + Number(options.timeOffsetMs || 0));
  return {
    authbizcode: '0001',
    authguid: guid,
    authtimestamp: timestamp,
    authtoken: md5(guid + timestamp + salt),
  };
}

module.exports = {
  md5,
  uuid,
  base64,
  rc4Encode,
  rc4Hex,
  encryptPassword,
  encodeUserId,
  signHeaders,
  RC4_KEY,
  AUTH_SALT,
};
