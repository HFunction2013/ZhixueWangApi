/**
 * Offline tests: a local fake Zhixue upstream verifies mobile login encryption,
 * OkHttp-style mobile headers, RC4 userId header, token injection, caching and
 * auth error mapping.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const crypto = require('node:crypto');
const { md5, rc4Encode, encryptPassword, encodeUserId, base64, signHeaders } = require('../util/crypto');
const { createRequest } = require('../util/request');
const { constructServer } = require('../server');
const api = require('../main');

const SALT = 'iflytek!@#123student';
const RC4_KEY = 'iflytek_pass_edp';
const TEST_TOKEN = 'ZX-TOKEN-1';
const TEST_USER_ID = 'U1001';

function listen(server) {
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server.address().port)));
}

function readBody(req) {
  return new Promise((resolve) => {
    let raw = '';
    req.on('data', (c) => (raw += c));
    req.on('end', () => resolve(raw));
  });
}

test('RC4 password/userId encryption matches native libPackageUtils.so', () => {
  // Standard RC4 test vector
  assert.equal(rc4Encode('Plaintext', 'Key').toString('hex'), 'bbf316e8d940af0ad3');
  // Verified against native jniEncryptPwd(key="iflytek_pass_edp")
  assert.equal(encryptPassword('dummy_pass_123'), '01dd852cc46016bc8a11bf4710e2');
  assert.equal(encodeUserId('U1001'), rc4Encode('U1001', RC4_KEY).toString('hex'));
  assert.equal(encryptPassword('dummy_pass_123'), encryptPassword('dummy_pass_123').toLowerCase());
});

test('mobile auth headers follow app interceptor', () => {
  const h = signHeaders(SALT);
  assert.equal(h.authbizcode, '0001');
  assert.match(h.authguid, /^[0-9a-f-]{36}$/);
  assert.match(h.authtimestamp, /^\d{13}$/);
  assert.equal(h.authtoken, crypto.createHash('md5').update(h.authguid + h.authtimestamp + SALT).digest('hex'));
  assert.equal(base64('dev-1'), 'ZGV2LTE=');
});

test('end-to-end: mobile login, headers, token injection, caching, error mapping', async (t) => {
  const hits = { login: 0, examList: 0, userInfo: 0, paper: 0, recent: 0, badLogin: 0 };
  let lastLoginBody = {};
  let lastLoginHeaders = {};
  let lastExamBody = {};
  let lastExamHeaders = {};
  let lastUserQuery = {};
  let lastUserHeaders = {};
  let lastPaperQuery = {};
  let lastRecentBody = {};

  const upstream = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    const raw = await readBody(req);

    const assertMobileHeaders = (headers) => {
      assert.equal(headers.authbizcode, '0001');
      assert.equal(headers.authtoken, md5(headers.authguid + headers.authtimestamp + SALT));
      assert.equal(headers.appname, 'com.iflytek.elpmobile.smartlearning');
      assert.match(headers.browserversion, /^Android_/);
      assert.match(headers.channelid, /^Android_/);
      assert.equal(headers.deviceid, base64('probe-device'));
      assert.equal(headers.devicemac, base64('00:00:00:00:00:00'));
      assert.equal(headers.cookie, undefined);
      assert.equal(headers.xtoken, undefined);
    };

    if (url.pathname === '/container/app/login') {
      hits.login += 1;
      lastLoginHeaders = req.headers;
      lastLoginBody = Object.fromEntries(new URLSearchParams(raw).entries());
      assertMobileHeaders(req.headers);
      assert.equal(req.headers.sucusertoken, undefined);
      assert.equal(lastLoginBody.loginName, '13800138000');
      assert.equal(lastLoginBody.password, encryptPassword('p@ssw0rd'));
      assert.equal(lastLoginBody.description, "{'encrypt':['password']}");
      assert.equal(lastLoginBody.deviceId, 'probe-device');
      assert.equal(lastLoginBody.deviceMac, '00:00:00:00:00:00');
      res.writeHead(200, { 'Content-Type': 'text/plain;charset=UTF-8' });
      return res.end(JSON.stringify({
        errorCode: 0,
        errorInfo: '',
        success: true,
        result: JSON.stringify({ role: 'student', token: TEST_TOKEN, id: TEST_USER_ID, name: '张三' }),
      }));
    }

    if (url.pathname === '/zhixuebao/report/getPageAllExamList') {
      hits.examList += 1;
      lastExamHeaders = req.headers;
      lastExamBody = Object.fromEntries(new URLSearchParams(raw).entries());
      assertMobileHeaders(req.headers);
      assert.equal(req.headers.sucusertoken, TEST_TOKEN);
      assert.equal(req.headers.userid, encodeUserId(TEST_USER_ID));
      assert.equal(lastExamBody.token, TEST_TOKEN);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ errorCode: 0, result: { examInfoList: [{ examId: 'e1' }] } }));
    }
    if (url.pathname === '/zhixuebao/base/common/getUserInfo') {
      hits.userInfo += 1;
      lastUserQuery = Object.fromEntries(url.searchParams.entries());
      lastUserHeaders = req.headers;
      assertMobileHeaders(req.headers);
      assert.equal(lastUserQuery.token, TEST_TOKEN);
      if (url.searchParams.get('user_id')) {
        assert.equal(req.headers.userid, encodeUserId(TEST_USER_ID));
      }
      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ errorCode: 0, result: { role: 'student', name: '张三' } }));
    }
    if (url.pathname === '/zhixuebao/report/getPaperAnalysis') {
      hits.paper += 1;
      lastPaperQuery = Object.fromEntries(url.searchParams.entries());
      assertMobileHeaders(req.headers);
      if (url.searchParams.get('token') === 'BAD') {
        res.writeHead(200, { 'Content-Type': 'application/json', tokenstatus: 'timeout' });
        return res.end('');
      }
      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ errorCode: 0, result: { list: [] } }));
    }
    if (url.pathname === '/zhixuebao/report/getRecentAllExamInfo') {
      hits.recent += 1;
      lastRecentBody = Object.fromEntries(new URLSearchParams(raw).entries());
      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ errorCode: 0, result: { examId: 'recent-1' } }));
    }
    if (url.pathname === '/zhixuebao/report/exam/reportList/baseInfo') {
      assert.equal(url.searchParams.get('token'), TEST_TOKEN);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ errorCode: 0, result: { supportHomework: true } }));
    }
    if (url.pathname === '/zxbReport/report/paper/getCheckSheet') {
      res.writeHead(302, { Location: '/login' });
      return res.end();
    }
    if (url.pathname === '/zxbReport/report/exam/getReportMain') {
      res.writeHead(200, { 'Content-Type': 'text/html' });
      return res.end('<html>login</html>');
    }
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end('{"errorCode":404}');
  });

  const upstreamPort = await listen(upstream);
  process.env.ZHIXUE_BASE_URL = `http://127.0.0.1:${upstreamPort}`;
  process.env.ZHIXUE_CACHE_TTL = '120';
  process.env.ZHIXUE_DEVICE_ID = 'probe-device';

  const app = await constructServer();
  const server = http.createServer(app);
  const port = await listen(server);
  const base = `http://127.0.0.1:${port}`;

  t.after(() => {
    server.close();
    upstream.close();
    delete process.env.ZHIXUE_BASE_URL;
    delete process.env.ZHIXUE_CACHE_TTL;
    delete process.env.ZHIXUE_DEVICE_ID;
  });

  // root + health
  let r = await fetch(`${base}/`);
  let j = await r.json();
  assert.equal(j.code, 200);
  assert.equal(j.data.auth, 'mobile-token');
  assert.ok(j.data.endpoints.includes('/login'));
  assert.ok(j.data.endpoints.includes('/exam/list'));
  assert.ok(!j.data.endpoints.includes('/token'));
  assert.equal((await fetch(`${base}/health`)).status, 200);

  // login with mock credentials
  r = await fetch(`${base}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ login_name: '13800138000', password: 'p@ssw0rd', device_id: 'probe-device' }),
  });
  j = await r.json();
  assert.equal(r.status, 200);
  assert.equal(j.errorCode, 0);
  assert.equal(j.token, TEST_TOKEN);
  assert.equal(j.userId, TEST_USER_ID);
  assert.equal(j.result.token, TEST_TOKEN);
  assert.equal(j.result.role, 'student');
  assert.equal(lastLoginHeaders.accept, 'application/json, text/plain, */*');

  // login via programmatic API too, token fields available
  const loginRes = await api.login({ login_name: '13800138000', password: 'p@ssw0rd', device_id: 'probe-device' });
  assert.equal(loginRes.body.token, TEST_TOKEN);
  assert.equal(loginRes.body.userId, TEST_USER_ID);
  assert.equal(loginRes.body.result.name, '张三');

  // missing token => local 401 before upstream
  r = await fetch(`${base}/exam/list`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
  j = await r.json();
  assert.equal(r.status, 401);
  assert.match(j.msg, /token/);

  // exam list via JSON body + token/user_id
  r = await fetch(`${base}/exam/list`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token: TEST_TOKEN, user_id: TEST_USER_ID, report_type: 'exam', page_index: 2, page_size: 15 }),
  });
  j = await r.json();
  assert.equal(r.status, 200);
  assert.equal(j.result.examInfoList[0].examId, 'e1');
  assert.equal(lastExamHeaders.sucusertoken, TEST_TOKEN);
  assert.equal(lastExamHeaders.userid, encodeUserId(TEST_USER_ID));
  assert.match(lastExamHeaders['content-type'], /application\/x-www-form-urlencoded/);
  assert.equal(lastExamBody.reportType, 'exam');
  assert.equal(lastExamBody.pageIndex, '2');
  assert.equal(lastExamBody.pageSize, '15');
  assert.equal(lastExamBody.actualPosition, '0');
  assert.equal(lastExamBody.token, TEST_TOKEN);
  assert.equal(hits.examList, 1);

  // second identical call is served from response cache
  r = await fetch(`${base}/exam/list`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token: TEST_TOKEN, user_id: TEST_USER_ID, report_type: 'exam', page_index: 2, page_size: 15 }),
  });
  assert.equal(r.status, 200);
  assert.equal(hits.examList, 1, 'response cache should avoid second upstream call');

  // no_cache bypasses response cache
  r = await fetch(`${base}/exam/list`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token: TEST_TOKEN, user_id: TEST_USER_ID, report_type: 'exam', page_index: 2, page_size: 15, no_cache: 1 }),
  });
  assert.equal(r.status, 200);
  assert.equal(hits.examList, 2);

  // homework list also uses mobile getPageAllExamList POST
  r = await fetch(`${base}/homework/list`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token: TEST_TOKEN, user_id: TEST_USER_ID, page_index: 1, page_size: 5, subject_code: '02', no_cache: 1 }),
  });
  j = await r.json();
  assert.equal(r.status, 200);
  assert.equal(lastExamBody.reportType, 'homework');
  assert.equal(lastExamBody.subjectCode, '02');
  assert.equal(lastExamBody.token, TEST_TOKEN);

  // user/current via Authorization Bearer (GET, token in query)
  r = await fetch(`${base}/user/current?no_cache=1`, { headers: { Authorization: `Bearer ${TEST_TOKEN}` } });
  j = await r.json();
  assert.equal(r.status, 200);
  assert.equal(j.result.name, '张三');
  assert.equal(lastUserQuery.token, TEST_TOKEN);
  assert.equal(lastUserHeaders.userid, undefined, 'user_id absent means no userId header');

  // user/info with token + user_id => userId header is RC4 hex encoded
  r = await fetch(`${base}/user/info?token=${TEST_TOKEN}&user_id=${TEST_USER_ID}&no_cache=1`);
  j = await r.json();
  assert.equal(r.status, 200);
  assert.equal(lastUserQuery.token, TEST_TOKEN);
  assert.equal(lastUserHeaders.userid, encodeUserId(TEST_USER_ID));

  // paper analysis (GET, token + childrenId in query)
  r = await fetch(`${base}/exam/paper/analysis?paper_id=p1&children_id=C1&token=${TEST_TOKEN}&user_id=${TEST_USER_ID}&no_cache=1`);
  j = await r.json();
  assert.equal(r.status, 200);
  assert.equal(lastPaperQuery.paperId, 'p1');
  assert.equal(lastPaperQuery.childrenId, 'C1');
  assert.equal(lastPaperQuery.token, TEST_TOKEN);

  // recent exam (POST form: childrenId, examId, token)
  r = await fetch(`${base}/legacy/recent/exam`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token: TEST_TOKEN, user_id: TEST_USER_ID, exam_id: 'e1', children_id: 'C1', no_cache: 1 }),
  });
  j = await r.json();
  assert.equal(r.status, 200);
  assert.equal(lastRecentBody.examId, 'e1');
  assert.equal(lastRecentBody.childrenId, 'C1');
  assert.equal(lastRecentBody.token, TEST_TOKEN);

  // legacy baseInfo (GET, token auto in query)
  r = await fetch(`${base}/legacy/base/info?token=${TEST_TOKEN}&user_id=${TEST_USER_ID}&no_cache=1`);
  j = await r.json();
  assert.equal(r.status, 200);
  assert.equal(j.result.supportHomework, true);

  // upstream tokenstatus header + empty body => 401
  r = await fetch(`${base}/exam/paper/analysis?paper_id=p1&token=BAD&no_cache=1`);
  j = await r.json();
  assert.equal(r.status, 401);
  assert.match(j.msg, /tokenstatus=timeout/);

  // 302 redirect from upstream => 401
  r = await fetch(`${base}/exam/check/sheet?exam_id=e1&paper_id=p1&token=${TEST_TOKEN}&no_cache=1`);
  j = await r.json();
  assert.equal(r.status, 401);
  assert.equal(j.code, 401);

  // HTML 200 response => 401
  r = await fetch(`${base}/exam/report/main?exam_id=e1&token=${TEST_TOKEN}&user_id=${TEST_USER_ID}&no_cache=1`);
  j = await r.json();
  assert.equal(r.status, 401);

  // unknown route => JSON 404
  r = await fetch(`${base}/not/exist`);
  j = await r.json();
  assert.equal(r.status, 404);
  assert.equal(j.code, 404);

  // programmatic API exam_list
  const res = await api.exam_list({ token: TEST_TOKEN, user_id: TEST_USER_ID, report_type: 'exam', page_index: 2, page_size: 15, no_cache: 1 });
  assert.equal(res.status, 200);
  assert.equal(res.body.errorCode, 0);
  assert.equal(typeof res.body, 'object');
});

test('direct createRequest rejects missing token for authenticated endpoints', async () => {
  await assert.rejects(
    () => createRequest({ url: '/zhixuebao/report/getPageAllExamList', method: 'POST', data: {} }),
    (err) => err.status === 401 && /缺少登录 token/.test(err.message)
  );
});
