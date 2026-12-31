// 考试 / 作业报告列表（zxbReport 分页接口）
// 参数：report_type=exam|homework（默认 exam）、page_index=1、page_size=20、actual_position=0
module.exports = (params, useAxios) => {
  const pick = (a, b, d) => (params[a] !== undefined && params[a] !== '' ? params[a] : params[b] !== undefined && params[b] !== '' ? params[b] : d);
  return useAxios({
    url: '/zxbReport/report/getPageAllExamList',
    method: 'POST',
    data: {
      reportType: pick('report_type', 'reportType', 'exam'),
      pageIndex: Number(pick('page_index', 'pageIndex', 1)),
      pageSize: Number(pick('page_size', 'pageSize', 20)),
      actualPosition: Number(pick('actual_position', 'actualPosition', 0)),
    },
    cookie: params.cookie,
  });
};
