// 注意：家长账号的 children_id 参数会被服务端忽略，只返回服务端当前孩子数据；
// 切换孩子用 /child/switch，取考试列表建议用 /zxb/exam/list（学情报告 H5 接口，带真实分数）。
// 考试 / 作业报告列表（手机端原生接口：POST https://www.zhixue.com/zhixuebao/report/getPageAllExamList）
// 参数：report_type=exam|homework（默认 exam）、page_index=1、page_size=20、actual_position=0、
//       exam_name（可选）、subject_code（reportType=homework 时可选）、children_id（家长账号子用户 id，可选）
module.exports = (params, useAxios) => {
  const pick = (a, b, d) => (params[a] !== undefined && params[a] !== '' ? params[a] : params[b] !== undefined && params[b] !== '' ? params[b] : d);
  const data = {};
  const childrenId = params.children_id ?? params.childrenId;
  if (childrenId !== undefined && childrenId !== null && childrenId !== '') data.childrenId = String(childrenId);
  data.pageIndex = Number(pick('page_index', 'pageIndex', 1));
  data.pageSize = Number(pick('page_size', 'pageSize', 20));
  data.actualPosition = Number(pick('actual_position', 'actualPosition', 0));
  const examName = params.exam_name ?? params.examName;
  if (examName !== undefined && examName !== null && examName !== '') data.examName = String(examName);
  const reportType = pick('report_type', 'reportType', 'exam');
  data.reportType = reportType;
  const subjectCode = params.subject_code ?? params.subjectCode;
  if (reportedTypeHomework(reportType) && subjectCode !== undefined && subjectCode !== null && subjectCode !== '') {
    data.subjectCode = String(subjectCode);
  }
  return useAxios({
    url: '/zhixuebao/report/getPageAllExamList',
    method: 'POST',
    data,
    token: params.token,
    userId: params.user_id ?? params.userId,
  });
};

function reportedTypeHomework(reportType) {
  return String(reportType) === 'homework';
}
