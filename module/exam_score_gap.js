// 与目标分数差距（手机端原生接口：POST https://app.zhixue.com/study/newreport/paper/getScoreGap）
// APK 源码：paper/engine/network/a.java E；NetworkManager.m1
// 参数：exam_id（必填）、children_id（可选）
const getAppBaseURL = () => (process.env.ZHIXUE_APP_BASE_URL || 'https://app.zhixue.com').replace(/\/+$/, '');

module.exports = (params, useAxios) => {
  const data = {};
  const childrenId = params.children_id ?? params.childrenId;
  if (childrenId !== undefined && childrenId !== null && childrenId !== '') data.childrenId = String(childrenId);
  const examId = params.exam_id ?? params.examId;
  if (examId !== undefined && examId !== null && examId !== '') data.examId = String(examId);
  return useAxios({
    url: `${getAppBaseURL()}/study/newreport/paper/getScoreGap`,
    method: 'POST',
    data,
    token: params.token,
    userId: params.user_id ?? params.userId,
  });
};
