// 知识点掌握程度与得分能力
// 参数：exam_id、paper_id（必填）
module.exports = (params, useAxios) => {
  return useAxios({
    url: '/zxbReport/report/paper/getExamPointsAndScoringAbility',
    method: 'POST',
    data: {
      examId: params.exam_id ?? params.examId,
      paperId: params.paper_id ?? params.paperId,
    },
    token: params.token,
    userId: params.user_id ?? params.userId,
  });
};
