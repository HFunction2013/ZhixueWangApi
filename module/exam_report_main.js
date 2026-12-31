// 考试 / 作业主报告：总分、各科得分、满分、等第与排名
// 参数：exam_id（必填）、children_id（可选）
// 说明：该接口沿用 zxbReport 路由（H5/旧报告页），已验证网关同样接受手机端 token 鉴权。
module.exports = (params, useAxios) => {
  const data = { examId: params.exam_id ?? params.examId };
  const childrenId = params.children_id ?? params.childrenId;
  if (childrenId !== undefined && childrenId !== null && childrenId !== '') data.childrenId = String(childrenId);
  return useAxios({
    url: '/zxbReport/report/exam/getReportMain',
    method: 'POST',
    data,
    token: params.token,
    userId: params.user_id ?? params.userId,
  });
};
