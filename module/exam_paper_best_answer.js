// 单题最佳答案（手机端原生接口：GET https://www.zhixue.com/zhixuebao/report/paper/getBestAnswer）
// APK 源码：paper/engine/network/a.java f7434p；NetworkManager.J
// 参数：exam_id、topic_id、paper_id（必填）、topic_number_list（可选）
module.exports = (params, useAxios) => {
  const query = {
    examId: params.exam_id ?? params.examId,
    topicId: params.topic_id ?? params.topicId,
    paperId: params.paper_id ?? params.paperId,
  };
  const topicNumberList = params.topic_number_list ?? params.topicNumberList;
  if (topicNumberList !== undefined && topicNumberList !== null && topicNumberList !== '') {
    query.topicNumberList = Array.isArray(topicNumberList) ? topicNumberList.join(',') : String(topicNumberList);
  }
  return useAxios({
    url: '/zhixuebao/report/paper/getBestAnswer',
    method: 'GET',
    params: query,
    timeout: 45000,
    token: params.token,
    userId: params.user_id ?? params.userId,
  });
};
