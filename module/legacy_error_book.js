// 旧版错题本（失分题目与解析）
// 参数：exam_id、paper_id（必填）
module.exports = (params, useAxios) => {
  return useAxios({
    url: '/zhixuebao/report/paper/getLostTopicAndAnalysis',
    method: 'GET',
    params: {
      examId: params.exam_id ?? params.examId,
      paperId: params.paper_id ?? params.paperId,
    },
    timeout: 45000,
    token: params.token,
    userId: params.user_id ?? params.userId,
  });
};
