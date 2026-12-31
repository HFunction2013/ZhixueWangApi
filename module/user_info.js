// 当前用户信息（手机端 paper engine 使用 zhixuebao/base/common/getUserInfo，GET）
// 参数：token（必填）、user_id（可选，用作 userId 请求头）
module.exports = (params, useAxios) => {
  return useAxios({
    url: '/zhixuebao/base/common/getUserInfo',
    method: 'GET',
    params: {},
    token: params.token,
    userId: params.user_id ?? params.userId,
  });
};
