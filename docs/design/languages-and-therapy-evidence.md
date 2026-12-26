# 中英文切换、公开内容翻译和胰腺癌药物证据

2026-12-26 · Plan 007 P1-05 / P1-06

## 三类内容分别维护

- 界面用 i18next 和 react-i18next。原词典的中文与英文各 48 键，数量相同仍有页面写死中文。登录与导航只展示中文和 English，保留旧语言代码的类型。语言变更更新文档 lang，保留当前筛选和本地偏好。主导航、部分首页文案已迁移，尚有专属页、画像、助手、指南等旧文案。继续按页面建立命名空间，较大的词典随页面加载，CI 同时检查键和值及 JSX 中的固定文字。参考 [React 绑定](https://react.i18next.com/latest/usetranslation-hook)、[分包加载](https://www.i18next.com/how-to/add-or-load-translations)、[提取与检查](https://github.com/i18next/i18next-cli)。Lingui 也支持[编译期提取](https://lingui.dev/introduction)，当前复用已有词典无需增加宏转换。
- 药物证据用人工整理的双语对照，统一药名、编号和来源。切换界面立即显示对应文本。每次更新需核对地区、人群、线次、数据截止时间、分母和主要终点。来源见 src/lib/therapyEvidence.ts。登记状态请查原站。SKB264 只保留其他癌种证据，旧 RMC-055 条目没有核实，已撤下。取消随机更新人数、模拟同步时间和无来源的剂量、结构式及疗效表。后续接入同步时只更新有来源的登记字段，疗效经复核后发布。
- 动态数据保留原文和链接。公开新闻、文献标题和摘要、登记标题按条请求翻译，数字或特定编号不一致时放弃译文。缓存键使用引擎、版本、语种、记录 ID 和实际文本，最多 100 条，仅在内存保留。超过 4000 字符保留原文。翻译请求不包含用户画像、聊天、个人配置或自带 API Key。旧 Node 接口仍在，前端翻译已停用该路径。

## 零预算部署

默认使用 [浏览器 Translator API](https://developer.chrome.com/docs/ai/translator-api)。需支持语言对；首次下载语言包单独确认。缺少支持时保留原文。未实现其他语种自动检测，适用于中英互译。

CloudBase 上海环境 adequate-crane-d9g1u83s670d801d0 只读核验结果如下。

- DescribeAIModels 返回 cloudbase 组没有已启用的模型。DescribeEnvPostpayPackage 返回 0 个资源包。DescribeManagedAIModelList 列出 hy-mt2-lite，输入和输出分别有计费项。
- [小程序成长计划限制](https://docs.cloudbase.net/ai/ai-inspire-plan-usage-governance)不允许 Web SDK 使用该项赠送额度。未启用模型、未购买资源包、未执行云端推理。
- VITE_CLOUDBASE_TRANSLATION 留空。将来只在确认 Web 额度、费用上限及服务端访问控制后，按 [CloudBase 模型清单](https://docs.cloudbase.net/ai/available-models) 和 [Web SDK](https://docs.cloudbase.net/ai/model/web-access) 验证模型，再将开关设为 hy-mt2-lite 并重新构建。开关仅控制应用行为，不能代替云端权限和费用控制。国内正式账号才走混元，海外走本机，不自动切换到收费服务。


## 2026-12-27 · 智谱免费模型与新闻翻译

- 仅使用智谱标准接口的 `glm-4.7-flash`，关闭深度思考。密钥放在进程环境或本机 `.env.local` 的 `GLM_API_KEY`，不使用 VITE_ 前缀。云端部署不自动获得本机配置。混元仍未开启。
- 演示站执行 `npm run translate:demo`，仅处理选定的公开样本。缓存位于 Git 忽略的 data/glm-demo，原文或提示词变化时重新生成。限流时有限重试，可再次运行继续。全部通过后原子替换 src/lib/news/demoZh.json，提交前检查原文、措辞、研究阶段、机构名和数字。原文与缓存不一致时继续使用内置译文。静态站展示预译文，无需访客调用模型。
- Node 服务仅为已经审核的公开新闻生成内容索引。中文界面点击翻译时，浏览器只提交索引，服务端将标题和摘要发给智谱。索引随进程重启清空，最多保留 500 条。单并发，忙时或服务错误提示改用本机。未审核公开新闻仍只允许本机翻译。手工提交、个人画像、用户密钥与历史对话不进入该调用链。
- 提示词在 scripts/lib/glmNews.ts。约束术语、媒体署名和证据强度，保留不确定性。校验编号及数字、拒绝截断，不能据此认定医学语义完全正确。EN 下文章翻译入口保持隐藏。

## 2026-12-27 · Actions 和上海中心库

- GitHub Actions Secrets 需要 GLM_API_KEY 与 CLOUDBASE_SERVICE_KEY。Variables 仅配置 CLOUDBASE_ENV_ID 和 CLOUDBASE_REGION。工作流只接受 main，默认手动试跑只读库，会调用免费模型。限流不会自动切换到收费模型。
- news-sync.yml 每天北京时间 09:23 和 21:23 拉取 PanCAN、Pancreatic Cancer UK 的公开 RSS。按 30 天窗口、来源域名、标题主题筛选，保留标题、链接、发布日期与译文。以 URL 去重，用原文哈希复用译文。单条失败保留旧版，按来源写入 osintel_sync_runs。标题预译不等于已完成医学审核。网页显示最近内容变更时间，并区分演示数据。
- trial-titles.yml 每天 09:47 和 21:47 从 v1_trial_translation_queue 取最多 80 个未翻译的 NCT 英文标题，手动每次 8 个。优先胰腺癌，去重后分组生成，校验失败不展示，次日重试。请勿据首次试跑推断全量已完成。查看 public.v1_trial_titles_zh 核对关联的登记记录数。客户端按页读取，原文必须匹配。
- CloudBase 事件函数 translate-trial 仅接收 recordKey。使用公开只读凭证查登记原文，运行时缓存最多 200 条，不接收患者信息。已登录国内账号可点击调用，访客仅使用预译和浏览器本机翻译。实时结果不写库，定时任务负责持久化。
- 使用官方 tcb 3.10.1，运行 node scripts/deploy-trial-translator.mjs 重新部署或轮换密钥。脚本从 .env.local 读取 GLM_API_KEY、VITE_CLOUDBASE_ACCESS_KEY 和 VITE_CLOUDBASE_ENV_ID，只打包代码到独立目录，通过临时配置写入函数环境，退出时移除临时目录。更新 GitHub Secret 不会自动更新云函数配置。
