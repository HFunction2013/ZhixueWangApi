// 学情报告 H5：单次考试主报告（GET https://www.zhixue.com/zxbReport/report/exam/getReportMain?examId=）
// 响应 result: { title, examTypeCode, paperList: [{ paperId, paperName, subjectCode, subjectName,
//   userScore, standardScore, isSinglePublish, tag }], totalScore: { examId, examName, userScore,
//   standardScore, title }, showAnalysis, showDownload }
// 未发布 / 无报告时上游返回 200 空响应；无权限时返回 errorCode 40201。这里统一转成 errorCode 40210 空结果。
// 参数：exam_id / examId（必填）、token（必填）
module.exports = async (params, useAxios) => {
  const examId = params.exam_id ?? params.examId ?? '';
  try {
    const res = await useAxios({
      url: '/zxbReport/report/exam/getReportMain',
      method: 'GET',
      params: { examId: String(examId) },
      token: params.token,
      userId: params.user_id ?? params.userId,
    });
    const body = (res && res.body) || {};
    if (body.errorCode !== undefined && body.errorCode !== null && Number(body.errorCode) !== 0) return res;
    return res;
  } catch (e) {
    if (e && String(e.message || '').includes('空响应')) {
      return { status: 200, body: { errorCode: 40210, errorInfo: '暂无报告', result: null }, headers: {} };
    }
    throw e;
  }
};
