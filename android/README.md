# 班车查询 Android 离线版

将 `https://bus2.qiutao20.online/` 打包为轻量原生 Android WebView APK：

- **离线秒开**：APK 内置完整的网页静态资源（`app/src/main/assets/web/`），首次安装无网也可直接查车。
- **联网热更新**：启动时以及后续每 6 小时切回前台时，在后台检查 `https://bus2.qiutao20.online/version.json`，按 SHA-256 增量下载并校验更新文件，完成后在底部提示“已同步最新班车时刻表 · 立即刷新”。
- **离线防阻塞**：断网时自动跳过可选的外部 `email.min.js` 脚本加载，避免页面卡顿。

## GitHub Actions 自动出包

推送到 `main` 分支后，GitHub Actions 会自动运行：

1. `Deploy GitHub Pages`：部署网页并自动生成线上 `version.json`。
2. `Build Android APK`：同步最新静态资源并编译出 `bus-shuttle.apk`，在仓库 **Actions -> Build Android APK -> Artifacts** 中直接下载。

如果需要生成永久下载链接，可以打一个 `apk-v1.0.0` 格式的 tag 并推送，工作流会自动创建 GitHub Release 并附带 `bus-shuttle.apk`。

## 可选：配置正式签名证书

未配置证书时，工作流会自动使用 Android 默认签名生成可直接安装的 APK（平时改时刻表会通过热更新同步，不需要重装 APK）。

如果后续希望多次重新发 APK 时支持覆盖安装，可在 GitHub 仓库 **Settings -> Secrets and variables -> Actions** 中添加以下 4 个 Secrets：

- `KEYSTORE_BASE64`：`.jks` 证书文件的 Base64 编码
- `KEYSTORE_PASSWORD`：Keystore 密码
- `KEY_ALIAS`：密钥别名
- `KEY_PASSWORD`：密钥密码
