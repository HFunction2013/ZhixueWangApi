// 主报告 / 指定考试完整信息（手机端原生接口：POST https://www.zhixue.com/zhixuebao/report/getRecentAllExamInfo）
// APK 源码：paper/engine/network/a.java f7428j；NetworkManager.k0/j0
// 参数：exam_id（可省略或传空字符串，返回最近考试）、children_id（家长账号子用户 id，可选）
module.exports = (params, useAxios) => {
  const data = {};
  const childrenId = params.children_id ?? params.childrenId;
  if (childrenId !== undefined && childrenId !== null && childrenId !== '') data.childrenId = String(childrenId);
  data.examId = params.exam_id ?? params.examId ?? '';
  return useAxios({
    url: '/zhixuebao/report/getRecentAllExamInfo',
    method: 'POST',
    data,
    token: params.token,
    userId: params.user_id ?? params.userId,
  });
};
