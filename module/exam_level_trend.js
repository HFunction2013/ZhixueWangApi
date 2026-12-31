// 考试总成绩等第趋势
// 参数：exam_id（必填）、page_size=10
module.exports = (params, useAxios) => {
  const pick = (a, b, d) => (params[a] !== undefined && params[a] !== '' ? params[a] : params[b] !== undefined && params[b] !== '' ? params[b] : d);
  return useAxios({
    url: '/zxbReport/report/exam/getLevelTrend',
    method: 'POST',
    data: {
      examId: params.exam_id ?? params.examId,
      pageIndex: Number(pick('page_index', 'pageIndex', 1)),
      pageSize: Number(pick('page_size', 'pageSize', 10)),
    },
    token: params.token,
    userId: params.user_id ?? params.userId,
  });
};
