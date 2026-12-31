/**
 * Offline tests: a local fake Zhixue upstream verifies signing, XToken caching,
 * module routing, cookie handling, caching and auth error mapping.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const crypto = require('node:crypto');
const { cookieToJson, cookieToString } = require('../util/util');
const { signHeaders, md5 } = require('../util/crypto');
const { createRequest, clearTokenCache } = require('../util/request');
const { constructServer } = require('../server');
const api = require('../main');

const SALT = 'iflytek!@#123student';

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

test('cookie parsing and serialization', () => {
  const c = cookieToJson('Cookie: loginUserName=13800138000; auth=abc%3D;');
  assert.equal(c.loginUserName, '13800138000');
  assert.equal(c.auth, 'abc=');
  assert.deepEqual(cookieToJson('{"a":"1","b":2}'), { a: '1', b: '2' });
  assert.equal(cookieToString({ a: '1', b: '2' }), 'a=1; b=2');
  assert.deepEqual(cookieToJson(''), {});
});

test('sign headers follow md5(guid+timestamp+salt)', () => {
  const h = signHeaders(SALT);
  assert.equal(h.authbizcode, '0001');
  assert.match(h.authguid, /^[0-9a-f-]{36}$/);
  assert.match(h.authtimestamp, /^\d{13}$/);
  assert.equal(h.authtoken, crypto.createHash('md5').update(h.authguid + h.authtimestamp + SALT).digest('hex'));
});

test('end-to-end: modules, signing, XToken, caching, error mapping', async (t) => {
  const hits = { token: 0, examList: 0, currentUser: 0, homework: 0, baseInfo: 0 };
  let lastExamBody = '';
  let lastExamHeaders = {};
  let lastHomeworkQuery = {};
  let lastTokenCookie = '';

  const upstream = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    const body = await readBody(req);

    if (url.pathname === '/container/app/token/getToken') {
      hits.token += 1;
      lastTokenCookie = req.headers.cookie || '';
      const h = req.headers;
      assert.equal(h.authbizcode, '0001');
      assert.equal(h.authtoken, md5(h.authguid + h.authtimestamp + SALT));
      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ errorCode: 0, result: 'XT-TOKEN-1' }));
    }
    if (url.pathname === '/container/getCurrentUser') {
      hits.currentUser += 1;
      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ errorCode: 0, result: { role: 'student', name: '张三' } }));
    }
    if (url.pathname === '/zxbReport/report/getPageAllExamList') {
      hits.examList += 1;
      lastExamBody = body;
      lastExamHeaders = req.headers;
      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ errorCode: 0, result: { examInfoList: [{ examId: 'e1' }] } }));
    }
    if (url.pathname === '/zhixuebao/report/exam/getUserExamList') {
      hits.homework += 1;
      lastHomeworkQuery = Object.fromEntries(url.searchParams.entries());
      assert.equal(req.headers.xtoken, 'XT-TOKEN-1');
      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ errorCode: 0, result: { list: [{ examId: 'h1' }] } }));
    }
    if (url.pathname === '/zhixuebao/report/exam/reportList/baseInfo') {
      hits.baseInfo += 1;
      assert.equal(url.searchParams.get('token'), 'XT-TOKEN-1');
      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ errorCode: 0, result: { supportHomework: true } }));
    }
    if (url.pathname === '/container/container/student/account/') {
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
  clearTokenCache();

  const app = await constructServer();
  const server = http.createServer(app);
  const port = await listen(server);
  const base = `http://127.0.0.1:${port}`;
  const cookie = 'loginUserName=13800138000; sid=s1';

  t.after(() => {
    server.close();
    upstream.close();
    delete process.env.ZHIXUE_BASE_URL;
    delete process.env.ZHIXUE_CACHE_TTL;
  });

  // root + health
  let r = await fetch(`${base}/`);
  let j = await r.json();
  assert.equal(j.code, 200);
  assert.ok(j.data.endpoints.includes('/exam/list'));
  assert.ok(j.data.endpoints.includes('/legacy/error/book'));
  assert.equal((await fetch(`${base}/health`)).status, 200);

  // current user with cookie header
  r = await fetch(`${base}/user/current`, { headers: { Cookie: cookie } });
  j = await r.json();
  assert.equal(r.status, 200);
  assert.equal(j.result.name, '张三');

  // POST exam list with cookie in query and body params
  r = await fetch(`${base}/exam/list?cookie=${encodeURIComponent(cookie)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ report_type: 'exam', page_index: 2, page_size: 15 }),
  });
  j = await r.json();
  assert.equal(r.status, 200);
  assert.equal(j.result.examInfoList[0].examId, 'e1');
  assert.equal(lastExamHeaders.xtoken, 'XT-TOKEN-1');
  assert.match(lastExamHeaders['content-type'], /application\/x-www-form-urlencoded/);
  assert.equal(lastExamBody, 'reportType=exam&pageIndex=2&pageSize=15&actualPosition=0');
  assert.equal(hits.token, 1, 'XToken must be cached across requests');
  // uname derived from loginUserName
  assert.ok(lastTokenCookie.includes('uname=' + Buffer.from('13800138000').toString('base64')));

  // second identical call is served from the response cache
  r = await fetch(`${base}/exam/list?cookie=${encodeURIComponent(cookie)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ report_type: 'exam', page_index: 2, page_size: 15 }),
  });
  assert.equal(r.status, 200);
  assert.equal(hits.examList, 1, 'response cache should avoid second upstream call');

  // no_cache bypasses response cache
  r = await fetch(`${base}/exam/list?cookie=${encodeURIComponent(cookie)}&no_cache=1`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ report_type: 'exam', page_index: 2, page_size: 15 }),
  });
  assert.equal(r.status, 200);
  assert.equal(hits.examList, 2);

  // homework list (GET, token in query)
  r = await fetch(`${base}/homework/list?page_index=1&page_size=5&cookie=${encodeURIComponent(cookie)}&no_cache=1`);
  j = await r.json();
  assert.equal(r.status, 200);
  assert.equal(j.result.list[0].examId, 'h1');
  assert.equal(lastHomeworkQuery.reportType, 'homework');
  assert.equal(lastHomeworkQuery.token, 'XT-TOKEN-1');
  assert.equal(lastHomeworkQuery.subjectCode, '');

  // legacy baseInfo (token in query)
  r = await fetch(`${base}/legacy/base/info?cookie=${encodeURIComponent(cookie)}&no_cache=1`);
  j = await r.json();
  assert.equal(r.status, 200);
  assert.equal(j.result.supportHomework, true);

  // 302 redirect from upstream => 401
  r = await fetch(`${base}/user/account?cookie=${encodeURIComponent(cookie)}&no_cache=1`);
  j = await r.json();
  assert.equal(r.status, 401);
  assert.equal(j.code, 401);

  // HTML login page returned with HTTP 200 => 401
  r = await fetch(`${base}/exam/report/main?exam_id=e1&cookie=${encodeURIComponent(cookie)}&no_cache=1`);
  j = await r.json();
  assert.equal(r.status, 401);

  // unknown route => JSON 404
  r = await fetch(`${base}/not/exist`);
  j = await r.json();
  assert.equal(r.status, 404);
  assert.equal(j.code, 404);

  // programmatic API
  const res = await api.exam_list({ cookie, report_type: 'exam', page_index: 2, page_size: 15 });
  assert.equal(res.status, 200);
  assert.equal(res.body.errorCode, 0);
  assert.equal(hits.token, 1);
});
