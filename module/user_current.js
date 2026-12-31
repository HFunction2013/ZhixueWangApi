// 当前登录用户信息（角色、姓名、账号等），可用于校验 Cookie 是否有效
module.exports = (params, useAxios) => {
  return useAxios({
    url: '/container/getCurrentUser',
    method: 'GET',
    needToken: false,
    cookie: params.cookie,
  });
};
