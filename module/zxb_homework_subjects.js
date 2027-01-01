// 学情报告 H5：当前孩子是否支持练习报告及科目列表
// （GET https://www.zhixue.com/zxbReport/report/getSupportHomeworkAndPriSubject）
// 响应 result: { issupportHomework, subjectList: [{ name, code }] }
// 参数：token（必填）
module.exports = (params, useAxios) => {
  return useAxios({
    url: '/zxbReport/report/getSupportHomeworkAndPriSubject',
    method: 'GET',
    params: {},
    token: params.token,
    userId: params.user_id ?? params.userId,
  });
};
