// 旧版考试主报告
// 参数：exam_id（必填）
module.exports = (params, useAxios) => {
  return useAxios({
    url: '/zhixuebao/report/exam/getReportMain',
    method: 'GET',
    params: { examId: params.exam_id ?? params.examId },
    token: params.token,
    userId: params.user_id ?? params.userId,
  });
};
