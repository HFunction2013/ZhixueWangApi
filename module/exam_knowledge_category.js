// 学科知识点分类（手机端原生接口：GET https://app.zhixue.com/study/report/exam/getUserSubjectKnowledgeCategory）
// APK 源码：paper/engine/network/a.java x；NetworkManager.I1
// 参数：paper_id（必填）、children_id（可选）
const getAppBaseURL = () => (process.env.ZHIXUE_APP_BASE_URL || 'https://app.zhixue.com').replace(/\/+$/, '');

module.exports = (params, useAxios) => {
  const query = {};
  const childrenId = params.children_id ?? params.childrenId;
  if (childrenId !== undefined && childrenId !== null && childrenId !== '') query.childrenId = String(childrenId);
  query.paperId = params.paper_id ?? params.paperId;
  return useAxios({
    url: `${getAppBaseURL()}/study/report/exam/getUserSubjectKnowledgeCategory`,
    method: 'GET',
    params: query,
    token: params.token,
    userId: params.user_id ?? params.userId,
  });
};
