// 学生账号基础信息（姓名 / 学校 / 班级），非学生账号返回空对象
module.exports = (params, useAxios) => {
  return useAxios({
    url: '/container/container/student/account/',
    method: 'GET',
    needToken: false,
    cookie: params.cookie,
  });
};
