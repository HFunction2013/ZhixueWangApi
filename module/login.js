// 手机端账号密码登录（POST https://www.zhixue.com/container/app/login?）
// 参数：login_name/loginName、password（明文，模块内部使用 native RC4 算法加密）、
//       type（可选，如 edc）、auto_login/autoLogin（可选）、device_mac/deviceMac、device_id/deviceId
//
// 响应：上游 `{ errorCode, errorInfo, result, success }`。
// 登录成功时 result 为用户信息 JSON（含 token、id、role、name、childrens、serverInfo 等），
// 本模块会自动把字符串 result 解析为对象，并补充顶层 `body.token` / `body.userId` 便于后续接口使用。
const { encryptPassword } = require('../util/crypto');
const { getDeviceConfig } = require('../util/request');

module.exports = async (params, useAxios) => {
  const device = getDeviceConfig(params.device || {
    deviceId: params.device_id ?? params.deviceId,
    deviceMac: params.device_mac ?? params.deviceMac,
    appVersion: params.app_version ?? params.appVersion,
    channel: params.channel,
  });
  const loginName = params.login_name ?? params.loginName ?? params.username;
  const password = params.password;
  const data = {
    loginName: loginName === undefined || loginName === null ? '' : String(loginName),
    password: password === undefined || password === null ? '' : encryptPassword(String(password)),
    description: "{'encrypt':['password']}",
    deviceMac: device.deviceMac,
    deviceId: device.deviceId,
  };
  if (params.type !== undefined && params.type !== null && String(params.type) !== '') {
    data.type = String(params.type);
  }
  const autoLogin = params.auto_login ?? params.autoLogin;
  if (autoLogin !== undefined && autoLogin !== null && String(autoLogin) !== '') {
    data.autoLogin = String(autoLogin);
  }

  const res = await useAxios({
    url: '/container/app/login?',
    method: 'POST',
    data,
    needToken: false,
    device,
  });

  if (res && res.body && typeof res.body === 'object') {
    const body = res.body;
    let result = body.result;
    if (typeof result === 'string' && result.trim().startsWith('{')) {
      try {
        result = JSON.parse(result);
        body.result = result;
      } catch (_) {
        // 保留原始字符串
      }
    }
    if (result && typeof result === 'object') {
      const session = result.data && typeof result.data === 'object' ? result.data : result;
      const token = session.token || result.token || body.token;
      const userId = session.id || session.userId || session.user_id || result.id || result.userId || body.userId;
      if (token) body.token = String(token);
      if (userId !== undefined && userId !== null && String(userId) !== '') body.userId = String(userId);
    }
  }
  return res;
};
