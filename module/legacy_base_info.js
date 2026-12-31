// 报告列表基础配置（是否支持作业报告、作业科目列表）
module.exports = (params, useAxios) => {
  return useAxios({
    url: '/zhixuebao/report/exam/reportList/baseInfo',
    method: 'GET',
    params: {},
    token: params.token,
    userId: params.user_id ?? params.userId,
  });
};
