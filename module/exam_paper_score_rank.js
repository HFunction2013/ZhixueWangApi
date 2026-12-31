// 单科得分与排名（手机端原生接口：POST https://app.zhixue.com/study/report/paper/getScoreAndRank）
// APK 源码：paper/engine/network/a.java B；NetworkManager.I0
// 参数：paper_id（必填）、children_id（可选）
const getAppBaseURL = () => (process.env.ZHIXUE_APP_BASE_URL || 'https://app.zhixue.com').replace(/\/+$/, '');

module.exports = (params, useAxios) => {
  const data = {};
  const childrenId = params.children_id ?? params.childrenId;
  if (childrenId !== undefined && childrenId !== null && childrenId !== '') data.childrenId = String(childrenId);
  data.paperId = params.paper_id ?? params.paperId;
  return useAxios({
    url: `${getAppBaseURL()}/study/report/paper/getScoreAndRank`,
    method: 'POST',
    data,
    token: params.token,
    userId: params.user_id ?? params.userId,
  });
};
