// 失分题目与解析（手机端原生接口：POST https://app.zhixue.com/study/newreport/paper/getLostTopics）
// APK 源码：paper/engine/network/a.java u；NetworkManager.K0
// 参数：topic_set_id（必填）、children_id（可选）
const getAppBaseURL = () => (process.env.ZHIXUE_APP_BASE_URL || 'https://app.zhixue.com').replace(/\/+$/, '');

module.exports = (params, useAxios) => {
  const data = {};
  const childrenId = params.children_id ?? params.childrenId;
  if (childrenId !== undefined && childrenId !== null && childrenId !== '') data.childrenId = String(childrenId);
  data.topicSetId = params.topic_set_id ?? params.topicSetId ?? params.paper_id ?? params.paperId;
  return useAxios({
    url: `${getAppBaseURL()}/study/newreport/paper/getLostTopics`,
    method: 'POST',
    data,
    timeout: 45000,
    token: params.token,
    userId: params.user_id ?? params.userId,
  });
};
