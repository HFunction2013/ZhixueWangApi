// 学生账号基础信息（别名接口，映射到手机端 zhixuebao/base/common/getUserInfo）
// 参数：token（必填）、user_id（可选）
module.exports = (params, useAxios) => {
  return useAxios({
    url: '/zhixuebao/base/common/getUserInfo',
    method: 'GET',
    params: {},
    token: params.token,
    userId: params.user_id ?? params.userId,
  });
};
