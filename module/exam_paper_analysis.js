// 单科逐题解析（接口 result 为 JSON 字符串）
// 参数：exam_id、paper_id（必填）
module.exports = (params, useAxios) => {
  return useAxios({
    url: '/zxbReport/report/getPaperAnalysis',
    method: 'GET',
    params: {
      examId: params.exam_id ?? params.examId,
      paperId: params.paper_id ?? params.paperId,
    },
    tokenInQuery: true,
    timeout: 45000,
    cookie: params.cookie,
  });
};
