# applicableai.notes

一份可实践、可检索的 AI 学习笔记，涵盖：

- 在线访问：<https://jyjy-art.github.io/applicableai-notes/>
- Codex 的工作方式、任务表达、项目定制与验证
- OpenAI Responses API 的基础使用、安全边界与上线检查
- CC Switch 的定位、供应商切换流程与排查方法
- 上下文工程、MCP、Skills、Agents 与可复用提示词

## 本地预览

这是纯静态站点，无需安装依赖。可以直接双击 `index.html`，或在目录中启动任意静态文件服务器。

## 部署

仓库根目录就是 GitHub Pages 发布目录。推送到 GitHub 后，在仓库的 **Settings → Pages** 中选择 **Deploy from a branch**，分支选择 `main`，目录选择 `/ (root)` 即可。

## 内容原则

- 先解释适用场景，再给操作步骤
- 区分 Codex、OpenAI API 与 CC Switch 的职责
- 不展示或提交 API Key 等敏感配置
- 产品细节会变化，关键事实应回链到官方文档或项目主页核对
