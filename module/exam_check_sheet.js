// 单科答题卡（逐题得分、我的答案、正确答案、解析、答题卡图片）
// 参数：exam_id、paper_id（必填）
module.exports = (params, useAxios) => {
  return useAxios({
    url: '/zxbReport/report/paper/getCheckSheet',
    method: 'POST',
    data: {
      examId: params.exam_id ?? params.examId,
      paperId: params.paper_id ?? params.paperId,
    },
    token: params.token,
    userId: params.user_id ?? params.userId,
  });
};
