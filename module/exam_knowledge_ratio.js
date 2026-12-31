// 学科知识点掌握比例（手机端原生接口：GET https://app.zhixue.com/study/report/exam/getUserSubjectKnowledgeRatio）
// APK 源码：paper/engine/network/a.java y；NetworkManager.J1（l.b.b 即 knowledgeCode）
// 参数：paper_id、knowledge_code（必填）、children_id（可选）
const getAppBaseURL = () => (process.env.ZHIXUE_APP_BASE_URL || 'https://app.zhixue.com').replace(/\/+$/, '');

module.exports = (params, useAxios) => {
  const query = {};
  const childrenId = params.children_id ?? params.childrenId;
  if (childrenId !== undefined && childrenId !== null && childrenId !== '') query.childrenId = String(childrenId);
  query.paperId = params.paper_id ?? params.paperId;
  query.knowledgeCode = params.knowledge_code ?? params.knowledgeCode;
  return useAxios({
    url: `${getAppBaseURL()}/study/report/exam/getUserSubjectKnowledgeRatio`,
    method: 'GET',
    params: query,
    token: params.token,
    userId: params.user_id ?? params.userId,
  });
};
