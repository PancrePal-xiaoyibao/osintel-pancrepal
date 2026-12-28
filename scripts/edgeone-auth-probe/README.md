# CloudBase 服务端连通性测试

仅供本地诊断。函数位于 scripts 子目录，避免随站点自动部署。不要公开部署此测试端点。每次测试向指定环境发出三次固定空 JSON 请求，可能消耗免费资源点，不使用密钥，不提交邮箱或密码。

在仓库根目录安装好 Makers CLI 1.0.2 后运行以下命令。构建目录只包含诊断函数与静态占位页。

```sh
work=$(mktemp -d)
cp -R scripts/edgeone-auth-probe/edge-functions "$work/"
echo 'Local check' > "$work/index.html"
(cd "$work" && PAGES_SOURCE=skills makers build --mode dev)
node scripts/edgeone-auth-probe/check.mjs "$work/.edgeone/.dev/edge-functions/index.js"
```

测试由 Node 模拟 fetch 事件，校验编译后路由和上游 400 INVALID_ARGUMENT。该响应只能证明服务端能访问参数校验入口。云端出口、有效账号验证、邮件投递、刷新和登出、用户数据权限及配额保护均需单独验收。
