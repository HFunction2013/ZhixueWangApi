// 答题卡 / 原卷 H5 入口（APK ExamPaperActivity 使用 GET https://app.zhixue.com/study/home/menu?tag=STU_ZXB_PAPER）
// APK 源码：paper/engine/network/a.java R0；NetworkManager.d0
// 参数：tag（默认 STU_ZXB_PAPER），返回的 productParams.url / analysisUrl 为 H5 地址
const getAppBaseURL = () => (process.env.ZHIXUE_APP_BASE_URL || 'https://app.zhixue.com').replace(/\/+$/, '');

module.exports = (params, useAxios) => {
  const tag = params.tag ?? 'STU_ZXB_PAPER';
  return useAxios({
    url: `${getAppBaseURL()}/study/home/menu`,
    method: 'GET',
    params: { tag: String(tag) },
    token: params.token,
    userId: params.user_id ?? params.userId,
  });
};
