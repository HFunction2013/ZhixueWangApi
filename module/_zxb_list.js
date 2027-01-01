// 学情报告 H5 考试 / 练习列表（POST https://www.zhixue.com/zxbReport/report/getPageAllExamList）公共实现
// 响应 result.examInfoList[] 行字段：examId, examName, examCreateDateTime, examType, score,
//   standardTotalScore, hasExamReport, isSinglePublish, isFinal, homeWork, final, newType
// 无数据的学年返回 errorCode 40210（未获取到考试数据），按空列表处理。
const listPath = '/zxbReport/report/getPageAllExamList';

async function fetchRange(useAxios, params, reportType, begin, end) {
  const pick = (a, b, d) => (params[a] !== undefined && params[a] !== '' ? params[a] : params[b] !== undefined && params[b] !== '' ? params[b] : d);
  const pageSize = Number(pick('page_size', 'pageSize', 20));
  const items = [];
  const seen = new Set();
  let page = 1;
  let actual = 0;
  while (page <= 40) {
    const data = {
      pageIndex: page,
      actualPosition: actual,
      reportType,
      pageSize,
    };
    if (begin) data.startSchoolYear = String(begin);
    if (end) data.endSchoolYear = String(end);
    const examName = params.exam_name ?? params.examName;
    if (examName !== undefined && examName !== null && String(examName) !== '') data.examName = String(examName);
    const subjectCode = params.subject_code ?? params.subjectCode;
    if (reportType === 'homework' && subjectCode !== undefined && subjectCode !== null && String(subjectCode) !== '') {
      data.subjectCode = String(subjectCode);
    }
    const res = await useAxios({ url: listPath, method: 'POST', data, token: params.token, userId: params.user_id ?? params.userId });
    const body = (res && res.body) || {};
    const code = body.errorCode;
    if (String(code) === '40210') break;
    if (code !== undefined && code !== null && Number(code) !== 0) return { error: body };
    const result = body.result || {};
    const rows = Array.isArray(result.examInfoList) ? result.examInfoList : [];
    if (!rows.length) break;
    let fresh = 0;
    for (const row of rows) {
      if (!row || typeof row !== 'object') continue;
      const key = String(row.examId || row.reportId || row.id || '');
      if (key && seen.has(key)) continue;
      if (key) seen.add(key);
      items.push(row);
      fresh += 1;
    }
    if (!fresh) break;
    if (result.hasNextPage === false || (result.hasNextPage === undefined && rows.length < pageSize)) break;
    actual += rows.length;
    page += 1;
  }
  return { items };
}

async function listByType(params, useAxios, reportType) {
  const start = params.start_school_year ?? params.startSchoolYear;
  const end = params.end_school_year ?? params.endSchoolYear;
  let ranges = [];
  if (start !== undefined && start !== '' && end !== undefined && end !== '') {
    ranges = [[String(start), String(end)]];
  } else {
    const yearRes = await useAxios({ url: '/zxbReport/base/common/academicYear', method: 'POST', data: {}, token: params.token, userId: params.user_id ?? params.userId });
    const body = (yearRes && yearRes.body) || {};
    if (body.errorCode !== undefined && body.errorCode !== null && Number(body.errorCode) !== 0) return yearRes;
    const years = Array.isArray(body.result) ? body.result : [];
    ranges = years
      .filter((y) => y && y.beginTime && y.endTime)
      .map((y) => [String(y.beginTime), String(y.endTime)]);
    if (!ranges.length) ranges = [['', '']];
  }
  const items = [];
  const seen = new Set();
  for (const [begin, end] of ranges) {
    const part = await fetchRange(useAxios, params, reportType, begin, end);
    if (part.error) {
      return { status: 200, body: part.error, headers: {} };
    }
    for (const row of part.items) {
      const key = String(row.examId || row.reportId || row.id || '');
      if (key && seen.has(key)) continue;
      if (key) seen.add(key);
      items.push(row);
    }
  }
  return {
    status: 200,
    body: {
      errorCode: 0,
      errorInfo: '操作成功',
      result: { examInfoList: items, wholeExamInfos: items, hasNextPage: false },
    },
    headers: {},
  };
}

module.exports = { listByType };
