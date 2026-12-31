// 学生扩展信息（zxbReport 用户信息）
module.exports = (params, useAxios) => {
  return useAxios({
    url: '/zxbReport/base/common/getUserInfo',
    method: 'POST',
    data: {},
    tokenInData: true,
    tokenInQuery: false,
    cookie: params.cookie,
  });
};
