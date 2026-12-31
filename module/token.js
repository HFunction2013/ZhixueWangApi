// 获取当前会话的 XToken（接口签名令牌，后续 zxbReport / zhixuebao 接口会自动携带）
module.exports = (params, useAxios) => {
  return useAxios({
    url: '/container/app/token/getToken',
    method: 'GET',
    needToken: false,
    cookie: params.cookie,
  });
};
