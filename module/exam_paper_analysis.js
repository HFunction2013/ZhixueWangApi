// 单科逐题解析（手机端原生接口：GET https://www.zhixue.com/zhixuebao/report/getPaperAnalysis）
// 参数：paper_id（必填）、children_id（家长账号子用户 id，可选）
module.exports = (params, useAxios) => {
  const query = {};
  const childrenId = params.children_id ?? params.childrenId;
  if (childrenId !== undefined && childrenId !== null && childrenId !== '') query.childrenId = String(childrenId);
  query.paperId = params.paper_id ?? params.paperId;
  return useAxios({
    url: '/zhixuebao/report/getPaperAnalysis',
    method: 'GET',
    params: query,
    timeout: 45000,
    token: params.token,
    userId: params.user_id ?? params.userId,
  });
};
