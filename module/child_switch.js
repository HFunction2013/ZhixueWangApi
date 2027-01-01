// 切换家长账号当前孩子（GET https://www.zhixue.com/container/app/center/binds/setChangeChildren?userId=）
// 家长账号的学情报告接口会忽略 childrenId 参数，只返回服务端当前孩子（curChildId）的数据；
// 手机 App 在「我的 > 绑定学生帐号」切换孩子时调用本接口，参数名是 userId（孩子 id）。
// 参数：child_id / childId / user_id（孩子 id，必填）、token（必填）
// 调用后建议轮询 /user/info 直到 curChildId 变为该孩子（服务端约 1~2 秒生效）。
module.exports = (params, useAxios) => {
  const childId = params.child_id ?? params.childId ?? params.user_id ?? params.userId;
  return useAxios({
    url: '/container/app/center/binds/setChangeChildren',
    method: 'GET',
    params: { userId: childId === undefined || childId === null ? '' : String(childId) },
    token: params.token,
    userId: params.user_id ?? params.userId,
  });
};
