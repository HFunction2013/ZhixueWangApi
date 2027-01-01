// 注意：家长账号的 children_id 参数会被服务端忽略，只返回服务端当前孩子数据；
// 切换孩子用 /child/switch，取练习/作业列表建议用 /zxb/homework/list。
// 作业报告列表（手机端原生接口：POST https://www.zhixue.com/zhixuebao/report/getPageAllExamList，reportType=homework）
// 参数：page_index=1、page_size=10、subject_code=''、children_id（家长账号子用户 id，可选）
module.exports = (params, useAxios) => {
  const pick = (a, b, d) => (params[a] !== undefined && params[a] !== '' ? params[a] : params[b] !== undefined && params[b] !== '' ? params[b] : d);
  const data = {};
  const childrenId = params.children_id ?? params.childrenId;
  if (childrenId !== undefined && childrenId !== null && childrenId !== '') data.childrenId = String(childrenId);
  data.pageIndex = Number(pick('page_index', 'pageIndex', 1));
  data.pageSize = Number(pick('page_size', 'pageSize', 10));
  data.actualPosition = Number(pick('actual_position', 'actualPosition', 0));
  data.reportType = 'homework';
  const subjectCode = pick('subject_code', 'subjectCode', '');
  if (subjectCode !== '') data.subjectCode = String(subjectCode);
  return useAxios({
    url: '/zhixuebao/report/getPageAllExamList',
    method: 'POST',
    data,
    token: params.token,
    userId: params.user_id ?? params.userId,
  });
};
