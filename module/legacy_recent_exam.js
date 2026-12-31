// 最近一次考试（手机端原生接口：POST https://www.zhixue.com/zhixuebao/report/getRecentAllExamInfo）
// 参数：exam_id（可选）、children_id（家长账号子用户 id，可选）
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
