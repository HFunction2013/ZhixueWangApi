# ZhixueWangApi

智学网（Zhixuewang）Node.js 版学生成绩 API 服务

[![](https://img.shields.io/badge/Author-HFunction2013-blueviolet?style=for-the-badge '作者')](https://github.com/HFunction2013)
![](https://img.shields.io/github/stars/HFunction2013/ZhixueWangApi.svg?style=for-the-badge&label=Star 'Star数量')
![](https://img.shields.io/github/forks/HFunction2013/ZhixueWangApi.svg?style=for-the-badge&label=Fork 'Fork数量')
![](https://img.shields.io/github/issues/HFunction2013/ZhixueWangApi.svg?style=for-the-badge&label=Issues 'Issues数量')
![](https://img.shields.io/github/package-json/v/HFunction2013/ZhixueWangApi?longCache=true&style=for-the-badge)
![](https://img.shields.io/badge/Node-18+-green.svg?longCache=true&style=for-the-badge)
![](https://img.shields.io/badge/License-mit-blue.svg?longCache=true&style=for-the-badge)

## 灵感来自

- [MakcRe/KuGouMusicApi](https://github.com/MakcRe/KuGouMusicApi)：目录结构、动态路由、编程式入口与文档风格
- [HFunction2013/zhixuewang-desktop](https://github.com/HFunction2013/zhixuewang-desktop)：已验证可用的智学网接口与签名方式
- [HFunction2013/zhixue-mobile](https://github.com/HFunction2013/zhixue-mobile)：智学网 Android 客户端反编译研究（私有仓库）

## 环境要求

需要 NodeJS 18+ 环境

## 工作原理

复用浏览器中登录智学网（www.zhixue.com）后的会话 Cookie，由服务端按网页端规则生成 `authbizcode/authguid/authtimestamp/authtoken` 签名头、自动获取并缓存 `XToken`，再调用智学网官方学生成绩接口（`zxbReport` / `zhixuebao` / `container`）。

## 免责声明

> 1. 本项目仅供学习与技术交流，仅用于查询**你自己合法账号**的成绩，请勿用于商业行为或非法用途。
> 2. 本项目不提供任何账号、Cookie 或学生数据；所有数据均来自智学网官方接口，版权归原平台所有。
> 3. **禁止在违反当地法律法规的情况下使用本项目。** 使用本项目产生的任何直接或间接责任由使用者承担。
> 4. 接口来自智学网公开网页端/App 端，若官方调整接口导致部分功能不可用，欢迎反馈。
> 5. 如果官方平台觉得本项目不妥，可联系本项目更改或移除。

### 安装

```shell
git clone https://github.com/HFunction2013/ZhixueWangApi.git
cd ZhixueWangApi
npm install
```

### 配置

复制 `.env.example` 为 `.env`（可选）：

```env
PORT=3000
HOST=
ZHIXUE_BASE_URL=https://www.zhixue.com
ZHIXUE_TIMEOUT=30000
ZHIXUE_PROXY=
ZHIXUE_CACHE_TTL=120
```

### 运行

```shell
npm start
```

服务器启动默认端口为 3000。修改端口 / 监听地址：

```shell
PORT=4000 npm start
HOST=127.0.0.1 npm start
# 或
node app.js --port=4000 --host=127.0.0.1
```

### 代理配置

```shell
ZHIXUE_PROXY=http://127.0.0.1:7890 npm start
# 或
node app.js --proxy=http://127.0.0.1:7890
```

### Docker

```shell
docker build -t zhixuewangapi .
docker run -d --name zhixuewangapi -p 3000:3000 zhixuewangapi
```

### 登录态 / Cookie 传递方式

所有接口都通过 Cookie 识别智学网会话（在浏览器登录 `www.zhixue.com` 后复制完整 Cookie，至少包含 `loginUserName` 等字段）。支持三种传法：

1. 请求头：`Cookie: loginUserName=13800138000; ...`
2. URL/请求体参数：`cookie=loginUserName=13800138000; ...`（或 JSON 对象）
3. 请求头：`Authorization: loginUserName=13800138000; ...`

服务端会自动根据 `loginUserName` 派生 `uname`，并自动获取/缓存 `XToken`（25 分钟），无需手动传 token。

## 接口列表

所有接口返回智学网上游原始响应体（包含 `errorCode`、`result` 等字段），与 KuGouMusicApi 一致。登录失效或上游返回 HTML 登录页时，返回 HTTP `401` 且 body 为 `{ code: 401, msg: '登录状态已失效，请重新登录', data: null }`。

### 账号

| 接口 | 方法 | 参数 | 说明 |
| --- | --- | --- | --- |
| `/token` | GET | `cookie` | 获取当前会话 XToken |
| `/user/current` | GET | `cookie` | 当前登录用户信息（校验 Cookie 是否有效） |
| `/user/account` | GET | `cookie` | 学生账号基础信息（姓名/学校/班级） |
| `/user/info` | POST | `cookie` | 学生扩展信息 |

### 考试 / 作业报告（zxbReport）

| 接口 | 方法 | 参数 | 说明 |
| --- | --- | --- | --- |
| `/exam/list` | GET/POST | `cookie`, `report_type`(exam/homework), `page_index`, `page_size`, `actual_position` | 考试 / 作业报告列表 |
| `/exam/report/main` | GET/POST | `cookie`, `exam_id` | 主报告：总分、各科得分、满分、等第、排名 |
| `/exam/check/sheet` | GET/POST | `cookie`, `exam_id`, `paper_id` | 单科答题卡：逐题得分、答案、解析、图片 |
| `/exam/subject/diagnosis` | GET/POST | `cookie`, `exam_id` | 学科诊断与点评 |
| `/exam/paper/analysis` | GET | `cookie`, `exam_id`, `paper_id` | 单科逐题解析（`result` 为 JSON 字符串） |
| `/exam/points` | GET/POST | `cookie`, `exam_id`, `paper_id` | 知识点掌握程度与得分能力 |
| `/exam/level/trend` | GET/POST | `cookie`, `exam_id`, `page_size` | 总成绩等第趋势 |
| `/paper/level/trend` | GET/POST | `cookie`, `exam_id`, `paper_id`, `page_size` | 单科等第趋势 |
| `/homework/list` | GET | `cookie`, `page_index`, `page_size`, `subject_code` | 作业列表（H5 接口，家长账号可用） |

### 旧版接口（zhixuebao）

| 接口 | 方法 | 参数 | 说明 |
| --- | --- | --- | --- |
| `/legacy/academic/year` | GET | `cookie` | 学年列表 |
| `/legacy/exam/list` | GET | `cookie`, `page_index`, `page_size`, `start_school_year`, `end_school_year` | 按学年分页的考试列表 |
| `/legacy/recent/exam` | GET | `cookie`, `start_school_year`, `end_school_year` | 最近一次考试 |
| `/legacy/report/main` | GET | `cookie`, `exam_id` | 旧版主报告 |
| `/legacy/check/sheet` | GET | `cookie`, `exam_id`, `paper_id` | 旧版答题卡 |
| `/legacy/error/book` | GET | `cookie`, `exam_id`, `paper_id` | 错题本（失分题目与解析） |
| `/legacy/base/info` | GET | `cookie` | 报告列表基础配置（是否支持作业等） |

> 提示：所有接口均支持 `no_cache=1` 或 `timestamp=...` 绕过 2 分钟响应缓存；同时支持 GET/POST（参数可放在 query、JSON body 或 form body 中）。

### 调用示例

```shell
# 当前用户
curl 'http://localhost:3000/user/current' \
  -H 'Cookie: loginUserName=13800138000; ...'

# 考试列表（POST + query 传 cookie）
curl -X POST 'http://localhost:3000/exam/list?cookie=loginUserName%3D13800138000%3B%20...' \
  -H 'Content-Type: application/json' \
  -d '{"report_type":"exam","page_index":1,"page_size":20}'

# 主报告
curl 'http://localhost:3000/exam/report/main?exam_id=xxx' \
  -H 'Cookie: loginUserName=13800138000; ...'

# 作业列表（家长账号可用）
curl 'http://localhost:3000/homework/list?page_index=1&page_size=10' \
  -H 'Cookie: loginUserName=13800138000; ...'
```

## 编程式调用

```js
const api = require('./main');

const cookie = 'loginUserName=13800138000; ...';

const user = await api.user_current({ cookie });
const list = await api.exam_list({ cookie, report_type: 'exam', page_index: 1, page_size: 20 });
const examId = list.body.result.examInfoList[0].examId;
const report = await api.exam_report_main({ cookie, exam_id: examId });

console.log(report.body.result);
```

## 项目结构

```
.
├── app.js               # CLI 入口（读取 --proxy= 等参数后启动服务）
├── index.js             # 服务启动入口（require('./app')）
├── server.js            # Express 服务：动态路由、Cookie 解析、缓存、错误处理
├── main.js              # 编程式 API 入口（不经 HTTP 直接调用各接口）
├── interface.d.ts       # TypeScript 类型声明
├── module/              # API 模块：文件名下划线转路由斜杠（exam_list.js → /exam/list）
│   ├── token.js
│   ├── user_current.js / user_account.js / user_info.js
│   ├── exam_list.js / exam_report_main.js / exam_check_sheet.js ...
│   └── legacy_academic_year.js ...
├── util/
│   ├── request.js       # 请求封装：签名头、XToken 缓存、Cookie、错误映射
│   ├── crypto.js        # MD5 / UUID / auth 签名
│   ├── util.js          # Cookie 解析与工具
│   ├── apicache.js      # 内存响应缓存
│   └── runtime.js       # CLI 参数与环境变量、代理配置
├── public/index.html    # 简单接口索引页
├── test/api.test.js     # 离线测试（本地假上游校验签名/XToken/缓存/路由）
├── Dockerfile
├── .env.example
└── .github/workflows/ci.yml
```

## 测试

```shell
npm test
```

测试完全离线：在本地启动假智学网上游，校验签名算法、XToken 自动获取与缓存、Cookie `uname` 派生、路由分发、响应缓存与 401 错误映射。

## License

[MIT](LICENSE)
