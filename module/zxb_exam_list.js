// 学情报告 H5：考试列表（POST https://www.zhixue.com/zxbReport/report/getPageAllExamList，reportType=exam）
// 默认遍历 academicYear 返回的全部学年并去重合并；也可传 start_school_year / end_school_year 只查一个学年。
// 参数：page_index、page_size、exam_name（可选）、start_school_year、end_school_year（可选）
module.exports = (params, useAxios) => require('./_zxb_list').listByType(params, useAxios, 'exam');
