// 手机端退出登录（POST https://www.zhixue.com/container/app/login/logoff）
// 参数：token（必填）、custom_config/customConfig（可选）
module.exports = (params, useAxios) => {
  const data = {};
  if (params.token) data.token = String(params.token);
  const customConfig = params.custom_config ?? params.customConfig;
  data.customConfig = customConfig === undefined || customConfig === null ? '' : String(customConfig);
  return useAxios({
    url: '/container/app/login/logoff',
    method: 'POST',
    data,
    token: params.token,
    userId: params.user_id ?? params.userId,
  });
};
