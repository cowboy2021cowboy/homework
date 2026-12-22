# Web Bot 集成说明
独立部署至 cartoons/supermarket-motion-demo/，不覆盖原剧集。入口 index.html。无需依赖。实验约38秒，答题等待另计。使用 SVG 独立关节和苹果坐标动画；非真实3D模型。浏览器普通话 TTS 依赖设备，无离线旁白。事件 liam-cartoon:attempt / complete 在当前 window 派发；跨 iframe 或页面需由 Web Bot 安全桥接。attempt 包含 episodeId, sessionId, eventId, questionId, correct, assisted, attempt, skill。两题为数量与价格理解，不能直接记为单字掌握度。完成事件只表示体验结束。无存储写入。先测试浏览器、平板、暂停、重播、答题及声音，再接入现有 Profile 和 Daily Adventure。原网站不修改。当前仅 Node 语法检查，未做浏览器验收。

V3 Premium: 独立部署到 cartoons/supermarket-motion-premium/，episodeId 为 supermarket-motion-premium。保留 V2 版本。此版本在原 SVG 关节动画上增加渐变、阴影、货架、灯光、服装细节及界面样式；没有更改原剧情和题目。请测试原动作和事件回执，确认性能后再切换入口。未使用生成的分镜图作为动画素材。
