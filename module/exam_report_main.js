// 考试 / 作业主报告：总分、各科得分、满分、等第与排名
// 参数：exam_id（必填）
module.exports = (params, useAxios) => {
  const examId = params.exam_id ?? params.examId;
  return useAxios({
    url: '/zxbReport/report/exam/getReportMain',
    method: 'POST',
    data: { examId },
    tokenInData: true,
    cookie: params.cookie,
  });
};
