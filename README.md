# ZhixueWangApi

智学网（Zhixuewang）手机端协议 Node.js API 服务

[![](https://img.shields.io/badge/Author-HFunction2013-blueviolet?style=for-the-badge '作者')](https://github.com/HFunction2013)
![](https://img.shields.io/github/stars/HFunction2013/ZhixueWangApi.svg?style=for-the-badge&label=Star 'Star数量')
![](https://img.shields.io/github/forks/HFunction2013/ZhixueWangApi.svg?style=for-the-badge&label=Fork 'Fork数量')
![](https://img.shields.io/github/issues/HFunction2013/ZhixueWangApi.svg?style=for-the-badge&label=Issues 'Issues数量')
![](https://img.shields.io/github/package-json/v/HFunction2013/ZhixueWangApi?longCache=true&style=for-the-badge)
![](https://img.shields.io/badge/Node-18+-green.svg?longCache=true&style=for-the-badge)
![](https://img.shields.io/badge/License-mit-blue.svg?longCache=true&style=for-the-badge)

## 灵感来自

- [MakcRe/KuGouMusicApi](https://github.com/MakcRe/KuGouMusicApi)：目录结构、动态路由、编程式入口与文档风格
- [HFunction2013/zhixue-mobile](https://github.com/HFunction2013/zhixue-mobile)：智学网 Android 客户端（v1.8.2624 / versionCode 2624，包名 `com.iflytek.elpmobile.smartlearning`）反编译研究（私有仓库）
- APK 内 native 库 `libPackageUtils.so` 的 JNI 反编译结果（`jniGetAppCode`、`jniAuthToken`、`jniEncryptPwd`、`jniCryptoRc4`）

## 鉴权说明（已按手机端源码核对）

**手机端不是网页端 Cookie 鉴权，也不是网页端 `/container/app/token/getToken` 的 `XToken` 机制。**
本仓库已按 APK 实际代码改为手机端账号密码登录 + `token` 鉴权：

### 1. 登录接口

- 地址：`POST https://www.zhixue.com/container/app/login?`
- 编码：`application/x-www-form-urlencoded`
- 表单字段：

| 字段 | 说明 |
| --- | --- |
| `loginName` | 登录账号 |
| `password` | 明文密码经 native RC4 加密后的**小写十六进制**字符串 |
| `description` | 固定 `"{'encrypt':['password']}"` |
| `deviceMac` | 设备 MAC |
| `deviceId` | 设备 ID |
| `type` | 可选，例如 `edc` |
| `autoLogin` | 可选，自动登录标记 |

密码加密算法（对应 native `PackageUtils.jniEncryptPwd`）：

```text
password = hex( RC4( 明文密码, "iflytek_pass_edp" ) )   // 小写十六进制
```

> 与 native 实现保持一致，密文中若出现 `0x00` 字节会在该处截断后再转 hex。
>
> **注意（2027-01 实测）**：旧的 `POST /container/app/login?` 密码直连接口对真实账号已恒返回 `errorCode: 1002`（账号或密码错误），手机 App 实际改走了讯飞通行证 SSO 登录：`POST https://open.changyan.com/sso/v1/api`（`sso.account.login.captcha` 取 4 位图形验证码 → `sso.login.account.v2` 提交 RSA 加密密码与验证码 → `sso.extend.tgt` 取 `at`）→ `POST https://www.zhixue.com/container/app/login/casLogin`（`at` + `userId`）换取智学网 `token`。桌面端 `zhixuewang-desktop` 已按该链路实现；本仓库的 `/login` 仍保留旧直连实现，接入真实账号时请改用 SSO 换取 `token` 后把 `token` / `user_id` 传给其余接口。

登录响应为统一网关包：

```json
{ "errorCode": 0, "errorInfo": "", "result": "<用户信息 JSON>", "success": true }
```

- `errorCode === 0` 表示成功；账号密码错误实测返回 `errorCode: 1002`、`errorInfo: "账号或密码错误"`。
- `result`（可能为 JSON 字符串或对象）包含 `role`、`token`、`id`、`name`、`childrens`、`serverInfo` 等字段。
- 本仓库 `/login` 会自动解析 `result` 中的 JSON，并在顶层补充 `body.token`（即 `result.token`）与 `body.userId`（即 `result.id`），后续接口直接使用即可。

### 2. 已登录请求的 token 传递

- 请求头 `sucUserToken: <token>`（手机端 OkHttp 拦截器写入）
- 请求头 `userId: hex(RC4(userId, "iflytek_pass_edp"))`（手机端 `jniCryptoRc4` 加密后写入）
- 请求参数 `token=<token>`：手机端 `RequestParams` 会自动把 `token` 加入 query 或表单，本仓库会自动完成注入
- 也支持 `Authorization: Bearer <token>` 传入服务端；本仓库会转成上述手机端凭据

### 3. 手机端公共请求头 / 签名

所有请求（含登录）都会带上手机端 OkHttp 拦截器同款请求头：

| 请求头 | 计算方式 |
| --- | --- |
| `authbizcode` | `jniGetAppCode(context)`，本包固定为 `0001` |
| `authguid` | 随机 UUID |
| `authtimestamp` | 毫秒时间戳 |
| `authtoken` | `md5(authguid + authtimestamp + "iflytek!@#123student")` 小写 hex |
| `deviceId` | `Base64(deviceId)`（Android `Base64.NO_WRAP`） |
| `deviceMac` | `Base64(deviceMac)` |
| `browserVersion` | `Android_<版本名>`（默认 `Android_1.8.2624`） |
| `channelId` | `Android_<渠道号>`（默认 `Android_11000001`） |
| `channel` | 渠道号（默认 `11000001`） |
| `appName` | `com.iflytek.elpmobile.smartlearning` |
| `resolution` | 分辨率（默认 `1080*1920`） |
| `deviceType` | `android` |
| `deviceName` | URL 编码后的设备名（可选） |
| `appTag` / `sucAccessDeviceId` / `sucOriginAppKey` | 可选，可用环境变量或单次请求覆盖 |

> 实测对真实网关发送以上签名头 + 错误密码调用 `/container/app/login?` 返回 `errorCode: 1002`；带签名头和无效 `token` 调用 `www.zhixue.com/zhixuebao/*` 接口返回 `tokenstatus: timeout` 且空响应体，本仓库据此映射为 HTTP 401（消息含 `tokenstatus=timeout`）。
>
> 注意：`www.zhixue.com` 网关会在路由匹配前对任意 `/zhixuebao/*`、`/zxbReport/*` 路径统一返回 `tokenstatus: timeout`（包括不存在的路径），因此不能用无效 token 探测 `www.zhixue.com` 下某路径是否存在；这类接口以 APK 源码调用为准。`app.zhixue.com/study/*` 则按真实 HTTP 状态探测。

### 4. 响应与错误约定

- 所有接口返回上游原始响应体（`errorCode` / `errorInfo` / `result` / `success`），与 KuGouMusicApi 风格一致：HTTP 响应为 `{ status, body, headers }` 时 `body` 即上游响应。
- 缺少 `token`：HTTP `401`，`{ code: 401, msg: "缺少登录 token，请先调用 /login 获取 token", data: null }`
- 上游 `tokenstatus` 失效或空响应体、上游 302/401/403、返回 HTML 登录页：HTTP `401`
- 上游其他 HTTP 错误 / 网络错误：HTTP `502`

## 环境要求

需要 NodeJS 18+ 环境

## 安装与配置

```shell
git clone https://github.com/HFunction2013/ZhixueWangApi.git
cd ZhixueWangApi
npm install
cp .env.example .env
```

`.env` 可配置项：

```env
PORT=3000
HOST=
ZHIXUE_BASE_URL=https://www.zhixue.com
ZHIXUE_APP_BASE_URL=https://app.zhixue.com
ZHIXUE_TIMEOUT=30000
ZHIXUE_PROXY=
ZHIXUE_CACHE_TTL=120
ZHIXUE_AUTH_SALT=iflytek!@#123student
ZHIXUE_DEVICE_ID=zhixuewang-api
ZHIXUE_DEVICE_MAC=00:00:00:00:00:00
ZHIXUE_APP_VERSION=1.8.2624
ZHIXUE_CHANNEL=11000001
ZHIXUE_APP_TAG=
ZHIXUE_DEVICE_TYPE=android
ZHIXUE_DEVICE_NAME=
ZHIXUE_RESOLUTION=1080*1920
ZHIXUE_ACCESS_DEVICE_ID=
ZHIXUE_SSO_KEY=
```

运行：

```shell
npm start
# 或指定端口/监听地址
PORT=4000 npm start
HOST=127.0.0.1 npm start
# 代理
ZHIXUE_PROXY=http://127.0.0.1:7890 npm start
```

Docker：

```shell
docker build -t zhixuewangapi .
docker run -d --name zhixuewangapi -p 3000:3000 zhixuewangapi
```

## 接口列表（已按 APK 源码全量核对）

所有需要登录的接口都支持以下传参方式（任选其一）：

1. query / JSON body / form body 传 `token` 与 `user_id`（`userId` 亦可）
2. 请求头 `Authorization: Bearer <token>` + query/body 的 `user_id`

手机端会额外要求 `user_id` 用来生成 RC4 加密的 `userId` 请求头，建议登录后把 `/login` 返回的 `token`、`userId` 一并带上。

> 反编译依据：`zhixue-mobile` 私有仓库，`com/iflytek/elpmobile/paper/engine/network/a.java`（端点常量，下称 `a.java`）与 `.../paper/engine/manager/NetworkManager.java`；登录/退出在 `.../smartlearning/network/b.java` 与 `.../smartlearning/manager/NetworkManager.java`。

### 账号

| 接口 | 方法 | 关键参数 | 上游接口 | APK 源码 |
| --- | --- | --- | --- | --- |
| `/login` | POST | `login_name`、`password`、可选 `type`/`auto_login`/`device_id`/`device_mac` | `POST https://www.zhixue.com/container/app/login?` | `smartlearning/network/b.java f10255n`；manager `Z1` |
| `/logoff` | POST | `token`、可选 `custom_config` | `POST https://www.zhixue.com/container/app/login/logoff` | `b.java I2`；manager `b2` |
| `/user/info` | GET | `token`、`user_id` | `GET https://www.zhixue.com/zhixuebao/base/common/getUserInfo` | `a.java w1`；manager `f0` |

> `/user/current`、`/user/account` 已移除（它们只是 `/user/info` 的别名，并无独立上游接口）。

### 家长账号切换孩子（学情报告必需）

家长账号的 `/zhixuebao/report/*` 与 `/zxbReport/report/*` 都会**忽略 `childrenId` 参数**，只返回服务端当前孩子（`curChildId`）的数据（`/user/info` 返回）。切换孩子必须像手机 App 一样调用：

| 接口 | 方法 | 参数 | 上游地址 | 说明 |
| --- | --- | --- | --- | --- |
| `/child/switch` | GET/POST | `child_id`（或 `childId`）、`token`、`user_id` | `GET https://www.zhixue.com/container/app/center/binds/setChangeChildren?userId=<孩子 id>` | 参数名是 `userId`；调用后轮询 `/user/info` 直到 `curChildId` 变为该孩子（约 1~2 秒生效） |

### 学情报告 H5 接口（`/zxbReport/*`，2027-01 实测）

手机 App 首页「学情报告」卡片跳转的是 H5 页面 `https://www.zhixue.com/htmStudentReport/`（接口前綴 `/zxbReport`，H5 以 `studentApp` tag 打开时部分路径为 `/zxbReport/stu`），请求头带 `token` + `sucUserToken` + `auth*` 签名头，`token` 同时放 query（GET）或表单（POST），**同一个请求只能放一次**（query 与表单都带会让 `academicYear` 返回 `errorCode 3001 Token过期`）。

| 接口 | 方法 | 参数 | 上游地址 | 说明 |
| --- | --- | --- | --- | --- |
| `/zxb/academic/year` | POST | `token` | `POST https://www.zhixue.com/zxbReport/base/common/academicYear` | 学年列表 `result[{name,code,beginTime,endTime}]`（起止毫秒时间戳） |
| `/zxb/exam/list` | POST | `page_index`、`page_size`、`exam_name`、可选 `start_school_year`/`end_school_year` | `POST https://www.zhixue.com/zxbReport/report/getPageAllExamList`（`reportType=exam`） | 考试列表；默认遍历全部学年合并去重；无数据学年 `40210` 按空处理 |
| `/zxb/homework/list` | POST | `page_index`、`page_size`、`subject_code`、可选 `start_school_year`/`end_school_year` | `POST https://www.zhixue.com/zxbReport/report/getPageAllExamList`（`reportType=homework`） | 练习/作业列表；行字段 `examId,examName,examCreateDateTime,examType,score,standardTotalScore,hasExamReport,isSinglePublish...` |
| `/zxb/report/main` | GET | `exam_id`、`token` | `GET https://www.zhixue.com/zxbReport/report/exam/getReportMain?examId=` | **真实分数**：`result.paperList[{paperId,subjectName,subjectCode,userScore,standardScore}]` + `result.totalScore{userScore,standardScore}`；未发布返回 200 空响应（已转为 `errorCode 40210`），无权限 `40201` |
| `/zxb/homework/subjects` | GET | `token` | `GET https://www.zhixue.com/zxbReport/report/getSupportHomeworkAndPriSubject` | `result{issupportHomework,subjectList[{name,code}]}`（科目编码：01语文 02数学 03英语 03A英语附加 05物理 12历史 13生物学 14地理 239道德与法治） |

### 考试 / 作业报告

| 接口 | 方法 | 关键参数 | 上游接口（基址） | APK 源码 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `/exam/recent` | GET | 无业务参数 | `GET https://www.zhixue.com/zhixuebao/stu/report/exam/getRecentExamInfo` | `a.java x1`；manager `i1` | 首页最近考试信息 |
| `/exam/list` | POST | `report_type`(exam/homework，默认 exam)、`page_index`、`page_size`、`actual_position`、`children_id`、`subject_code`、`exam_name` | `POST https://www.zhixue.com/zhixuebao/report/getPageAllExamList` | `a.java f7429k`；manager `i0` | 考试/作业报告列表 |
| `/homework/list` | POST | `page_index`、`page_size`、`children_id`、`subject_code` 等 | `POST https://www.zhixue.com/zhixuebao/report/getPageAllExamList`（`reportType=homework`） | 同上 | 作业列表（复用列表接口） |
| `/exam/report/main` | POST | `exam_id`（可省略或传空，返回最近考试）、`children_id` | `POST https://www.zhixue.com/zhixuebao/report/getRecentAllExamInfo` | `a.java f7428j`；manager `k0`/`j0` | 主报告 / 指定考试完整信息 |
| `/exam/paper/analysis` | GET | `paper_id`、`children_id` | `GET https://www.zhixue.com/zhixuebao/report/getPaperAnalysis` | `a.java f7431m`；manager `L0` | 单科逐题解析 |
| `/exam/paper/best/answer` | GET | `exam_id`、`topic_id`、`paper_id`、可选 `topic_number_list` | `GET https://www.zhixue.com/zhixuebao/report/paper/getBestAnswer` | `a.java f7434p`；manager `J` | 单题最佳答案 |
| `/exam/paper/url` | GET | 可选 `tag`（默认 `STU_ZXB_PAPER`） | `GET https://app.zhixue.com/study/home/menu` | `a.java R0`；manager `d0`；`ExamPaperActivity` 传 `tag=STU_ZXB_PAPER` | 答题卡 / 原卷 H5 地址（取 `productParams.url` / `analysisUrl`） |
| `/exam/paper/score/rank` | POST | `paper_id`、`children_id` | `POST https://app.zhixue.com/study/report/paper/getScoreAndRank` | `a.java B`；manager `I0` | 单科得分与排名（线上探测 200） |
| `/exam/score/distribution` | GET | `topic_set_id`、`children_id` | `GET https://app.zhixue.com/study/newreport/paper/getScoreDistribution` | `a.java a0`；manager `l1` | 分数分布（线上路由存在，无效 token 返回 `errorCode:-1`） |
| `/exam/lost/topics` | POST | `topic_set_id`（`paper_id` 可作为别名）、`children_id` | `POST https://app.zhixue.com/study/newreport/paper/getLostTopics` | `a.java u`；manager `K0` | 失分题目与解析（线上路由存在，无效 token 返回 `errorCode:-1`） |
| `/exam/report/card` | POST | `exam_id`、`children_id` | `POST https://app.zhixue.com/study/newreport/paper/getReportCard` | `a.java i0`；manager `H` | 成绩报告卡（线上探测 200） |
| `/exam/score/gap` | POST | `exam_id`、`children_id` | `POST https://app.zhixue.com/study/newreport/paper/getScoreGap` | `a.java E`；manager `m1` | 与目标分数差距（线上路由存在，无效 token 返回 `errorCode:-1`） |
| `/exam/knowledge/category` | GET | `paper_id`、`children_id` | `GET https://app.zhixue.com/study/report/exam/getUserSubjectKnowledgeCategory` | `a.java x`；manager `I1` | 学科知识点分类（线上探测 200） |
| `/exam/knowledge/ratio` | GET | `paper_id`、`knowledge_code`、`children_id` | `GET https://app.zhixue.com/study/report/exam/getUserSubjectKnowledgeRatio` | `a.java y`；manager `J1`（`knowledgeCode`） | 学科知识点掌握比例（线上探测 200） |

### 本次核对移除的旧接口

| 旧路由 | 原上游路径 | 处理原因 / 替代 |
| --- | --- | --- |
| ~~`/exam/report/main`（原 zxbReport）~~ | `/zxbReport/report/exam/getReportMain` | **2027-01 更正**：该路径确实是手机 App「学情报告」H5 的接口（见上方「学情报告 H5 接口」），且是唯一直接返回各科 `userScore/standardScore` 与总分的接口；此前「APK 无此调用」的判断有误（它由 H5 JS 发起而非原生） |
| `/exam/check/sheet`、`/legacy/check/sheet` | `/zxbReport/report/paper/getCheckSheet`、`/zhixuebao/report/checksheet/` | APK 没有独立答题卡 JSON 接口；手机端通过 `/study/home/menu?tag=STU_ZXB_PAPER` 拿 H5 地址 → `/exam/paper/url` |
| `/exam/subject/diagnosis` | `/zxbReport/report/exam/getSubjectDiagnosis` | APK 无此路径 |
| `/exam/points` | `/zxbReport/report/paper/getExamPointsAndScoringAbility` | APK 无此路径；改用 `/exam/paper/score/rank`、`/exam/knowledge/category`、`/exam/knowledge/ratio`、`/exam/score/distribution` |
| `/exam/level/trend`、`/paper/level/trend` | `/zxbReport/.../getLevelTrend` | APK 无此路径；APK 的 `study/newreport/paper/getChangTrend` 实测线上 404，暂不暴露 |
| `/legacy/recent/exam` | `/zhixuebao/report/getRecentAllExamInfo`（旧路由名） | 并入 `/exam/report/main`；首页最近考试另提供 `/exam/recent` |
| `/legacy/error/book` | `/zhixuebao/report/paper/getLostTopicAndAnalysis` | APK 无此路径；改用 `/exam/lost/topics`（`getLostTopics`） |
| `/legacy/academic/year` | `/zhixuebao/base/common/academicYear` | APK 无此路径 |
| `/legacy/base/info` | `/zhixuebao/report/exam/reportList/baseInfo` | APK 无此路径；APK 的 `study/report/getSupportHomeworkAndPriSubject` 实测 404，未收录 |
| `/legacy/exam/list` | `/zhixuebao/report/exam/getUserExamList` | APK 无此路径；改用 `/exam/list` |
| `/legacy/report/main` | `/zhixuebao/report/exam/getReportMain` | APK 无此路径；改用 `/exam/report/main` |
| `/user/current`、`/user/account` | `/zhixuebao/base/common/getUserInfo` | 合并为 `/user/info` |

> 另外，APK 源码中存在但 2026-12-31 实测线上返回 404 的端点未收录：`study/report/exam/getSummary`、`study/report/exam/getScoreAndRank`、`study/newreport/paper/getChangTrend`、`study/newreport/paper/getUserLevel`、`study/newreport/paper/getWrongTopics`、`study/report/getSupportHomeworkAndPriSubject`、`study/report/paper/getSummaryOfDifficulty`、`study/report/paper/getRatioContrast`；`study/report/paper/getLearnKnowledgeDetail` 探测结果不稳定（404/405），也暂未收录。
>
> 所有接口支持 `no_cache=1` 或 `timestamp=...` 绕过默认 2 分钟响应缓存；支持 GET/POST（参数可放 query、JSON body 或 form body）。

### 调用示例

```shell
# 1. 登录（密码传明文，API 内部做 native RC4 加密）
curl -X POST 'http://localhost:3000/login' \
  -H 'Content-Type: application/json' \
  -d '{"login_name":"13800138000","password":"your-password"}'
# 响应 body.token、body.userId 用于后续请求

# 2. 考试列表
curl -X POST 'http://localhost:3000/exam/list' \
  -H 'Content-Type: application/json' \
  -d '{"token":"<token>","user_id":"<userId>","report_type":"exam","page_index":1,"page_size":20}'

# 3. 单科逐题解析（GET）
curl 'http://localhost:3000/exam/paper/analysis?paper_id=xxx&token=<token>&user_id=<userId>'

# 4. 使用 Authorization Bearer
curl 'http://localhost:3000/user/info?user_id=<userId>' \
  -H 'Authorization: Bearer <token>'

# 5. 主报告 / 最近考试 / 答题卡 H5 入口
curl -X POST 'http://localhost:3000/exam/report/main' \
  -H 'Content-Type: application/json' \
  -d '{"token":"<token>","user_id":"<userId>","exam_id":"<examId>"}'
curl 'http://localhost:3000/exam/recent?token=<token>&user_id=<userId>'
curl 'http://localhost:3000/exam/paper/url?token=<token>&user_id=<userId>&tag=STU_ZXB_PAPER'

# 6. 退出登录
curl -X POST 'http://localhost:3000/logoff' \
  -H 'Content-Type: application/json' \
  -d '{"token":"<token>"}'
```

## 编程式调用

```js
const api = require('./main');

const login = await api.login({
  login_name: '13800138000',
  password: 'your-password',
});
const { token, userId } = login.body;

const list = await api.exam_list({
  token,
  user_id: userId,
  report_type: 'exam',
  page_index: 1,
  page_size: 20,
});
const examId = list.body.result.examInfoList[0].examId;
const paper = await api.exam_paper_analysis({ token, user_id: userId, paper_id: 'xxx' });
console.log(paper.body.result);
```

## 项目结构

```
.
├── app.js               # CLI 入口（读取 --proxy= 等参数后启动服务）
├── index.js             # 服务启动入口（require('./app')）
├── server.js            # Express 服务：动态路由、token/user_id 解析、缓存、错误处理
├── main.js              # 编程式 API 入口（不经 HTTP 直接调用各接口）
├── interface.d.ts       # TypeScript 类型声明
├── module/              # API 模块：文件名下划线转路由斜杠（exam_list.js → /exam/list）
│   ├── login.js / logoff.js / user_info.js
│   ├── exam_recent.js / exam_list.js / homework_list.js / exam_report_main.js
│   ├── exam_paper_analysis.js / exam_paper_best_answer.js / exam_paper_url.js
│   ├── exam_paper_score_rank.js / exam_score_distribution.js / exam_lost_topics.js
│   └── exam_report_card.js / exam_score_gap.js / exam_knowledge_category.js / exam_knowledge_ratio.js
├── util/
│   ├── request.js       # 手机端请求封装：auth 签名头、设备头、RC4 userId、token 注入、错误映射
│   ├── crypto.js        # MD5 / UUID / Base64 / RC4（密码与 userId 加密）/ auth 签名
│   ├── util.js          # 参数工具
│   ├── apicache.js      # 内存响应缓存
│   └── runtime.js       # CLI 参数与环境变量、代理配置
├── public/index.html    # 简单接口索引页
├── test/api.test.js     # 离线测试（本地假上游校验手机端登录/签名/RC4/缓存/路由）
├── Dockerfile
├── .env.example
└── .github/workflows/ci.yml
```

## 测试

```shell
npm test
```

测试完全离线：在本地启动假智学网上游，校验手机端登录表单与 RC4 密码加密、auth 签名头、Base64 设备头、`sucUserToken`/`userId` RC4 请求头、token 自动注入 query/表单、响应缓存、401/404 错误映射。

## 免责声明

> 1. 本项目仅供学习与技术交流，仅用于查询**你自己合法账号**的成绩，请勿用于商业行为或非法用途。
> 2. 本项目不提供任何账号或学生数据；所有数据均来自智学网官方接口，版权归原平台所有。
> 3. **禁止在违反当地法律法规的情况下使用本项目。** 使用本项目产生的任何直接或间接责任由使用者承担。
> 4. 接口来自智学网 Android 客户端，若官方调整接口导致部分功能不可用，欢迎反馈。
> 5. 如果官方平台觉得本项目不妥，可联系本项目更改或移除。

## License

[MIT](LICENSE)
