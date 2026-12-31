// 学年列表（旧版 zhixuebao 接口）
module.exports = (params, useAxios) => {
  return useAxios({
    url: '/zhixuebao/base/common/academicYear',
    method: 'GET',
    token: params.token,
    userId: params.user_id ?? params.userId,
  });
};
