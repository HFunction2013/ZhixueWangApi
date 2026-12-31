// 首页最近考试信息（手机端原生接口：GET https://www.zhixue.com/zhixuebao/stu/report/exam/getRecentExamInfo）
// APK 源码：paper/engine/network/a.java x1；NetworkManager.i1
// 参数：无业务参数（仅 token / user_id）
module.exports = (params, useAxios) => {
  return useAxios({
    url: '/zhixuebao/stu/report/exam/getRecentExamInfo',
    method: 'GET',
    params: {},
    token: params.token,
    userId: params.user_id ?? params.userId,
  });
};
