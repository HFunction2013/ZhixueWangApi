#!/usr/bin/env node
/**
 * @fileoverview ZhixueWangApi CLI 入口
 * 读取环境变量与命令行参数（如 --proxy=、--port=）后启动 HTTP 服务。
 */

async function start() {
  require('./util/runtime').applyCliOverrides();
  await require('./server').startService();
}

start().catch((err) => {
  console.error(err);
  process.exit(1);
});
