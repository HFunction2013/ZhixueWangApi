// 成绩报告卡（手机端原生接口：POST https://app.zhixue.com/study/newreport/paper/getReportCard）
// APK 源码：paper/engine/network/a.java i0；NetworkManager.H
// 参数：exam_id（必填）、children_id（可选）
const getAppBaseURL = () => (process.env.ZHIXUE_APP_BASE_URL || 'https://app.zhixue.com').replace(/\/+$/, '');

module.exports = (params, useAxios) => {
  const data = {};
  const childrenId = params.children_id ?? params.childrenId;
  if (childrenId !== undefined && childrenId !== null && childrenId !== '') data.childrenId = String(childrenId);
  data.examId = params.exam_id ?? params.examId;
  return useAxios({
    url: `${getAppBaseURL()}/study/newreport/paper/getReportCard`,
    method: 'POST',
    data,
    token: params.token,
    userId: params.user_id ?? params.userId,
  });
};
