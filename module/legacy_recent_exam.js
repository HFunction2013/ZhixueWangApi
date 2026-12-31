// 旧版最近一次考试
// 参数：start_school_year、end_school_year
module.exports = (params, useAxios) => {
  return useAxios({
    url: '/zhixuebao/report/exam/getRecentExam',
    method: 'GET',
    params: {
      startSchoolYear: params.start_school_year ?? params.startSchoolYear ?? '',
      endSchoolYear: params.end_school_year ?? params.endSchoolYear ?? '',
    },
    cookie: params.cookie,
  });
};
