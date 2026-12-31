// 旧版考试列表（按学年分页）
// 参数：page_index=1、page_size=10、start_school_year、end_school_year
module.exports = (params, useAxios) => {
  const pick = (a, b, d) => (params[a] !== undefined && params[a] !== '' ? params[a] : params[b] !== undefined && params[b] !== '' ? params[b] : d);
  return useAxios({
    url: '/zhixuebao/report/exam/getUserExamList',
    method: 'GET',
    params: {
      pageIndex: Number(pick('page_index', 'pageIndex', 1)),
      pageSize: Number(pick('page_size', 'pageSize', 10)),
      startSchoolYear: pick('start_school_year', 'startSchoolYear', ''),
      endSchoolYear: pick('end_school_year', 'endSchoolYear', ''),
    },
    token: params.token,
    userId: params.user_id ?? params.userId,
  });
};
