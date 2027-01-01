// 学情报告 H5：学年列表（POST https://www.zhixue.com/zxbReport/base/common/academicYear）
// 响应 result: [{ name, code, beginTime, endTime }]，beginTime / endTime 为学年起止毫秒时间戳
// 参数：token（必填）
module.exports = (params, useAxios) => {
  return useAxios({
    url: '/zxbReport/base/common/academicYear',
    method: 'POST',
    data: {},
    token: params.token,
    userId: params.user_id ?? params.userId,
  });
};
