// 分数分布（手机端原生接口：GET https://app.zhixue.com/study/newreport/paper/getScoreDistribution）
// APK 源码：paper/engine/network/a.java a0；NetworkManager.l1
// 参数：topic_set_id（必填）、children_id（可选）
const getAppBaseURL = () => (process.env.ZHIXUE_APP_BASE_URL || 'https://app.zhixue.com').replace(/\/+$/, '');

module.exports = (params, useAxios) => {
  const query = {};
  const childrenId = params.children_id ?? params.childrenId;
  if (childrenId !== undefined && childrenId !== null && childrenId !== '') query.childrenId = String(childrenId);
  const topicSetId = params.topic_set_id ?? params.topicSetId;
  if (topicSetId !== undefined && topicSetId !== null && topicSetId !== '') query.topicSetId = String(topicSetId);
  return useAxios({
    url: `${getAppBaseURL()}/study/newreport/paper/getScoreDistribution`,
    method: 'GET',
    params: query,
    token: params.token,
    userId: params.user_id ?? params.userId,
  });
};
