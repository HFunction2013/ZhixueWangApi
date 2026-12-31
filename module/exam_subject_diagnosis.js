// 学科诊断（发挥水平、诊断点评）
// 参数：exam_id（必填）
module.exports = (params, useAxios) => {
  return useAxios({
    url: '/zxbReport/report/exam/getSubjectDiagnosis',
    method: 'POST',
    data: { examId: params.exam_id ?? params.examId },
    token: params.token,
    userId: params.user_id ?? params.userId,
  });
};
