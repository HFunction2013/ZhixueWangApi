// 作业报告列表（H5 报告页接口，家长账号也可用）
// 参数：page_index=1、page_size=10、subject_code=''
module.exports = (params, useAxios) => {
  const pick = (a, b, d) => (params[a] !== undefined && params[a] !== '' ? params[a] : params[b] !== undefined && params[b] !== '' ? params[b] : d);
  return useAxios({
    url: '/zhixuebao/report/exam/getUserExamList',
    method: 'GET',
    params: {
      reportType: 'homework',
      pageIndex: Number(pick('page_index', 'pageIndex', 1)),
      pageSize: Number(pick('page_size', 'pageSize', 10)),
      subjectCode: pick('subject_code', 'subjectCode', ''),
      searchName: '',
    },
    tokenInQuery: true,
    cookie: params.cookie,
  });
};
