# Web Bot 集成说明
部署独立目录 cartoons/supermarket-v4/，保留旧版。入口 index.html。静态 HTTPS，无依赖。先在分支预览。
## 接口
在同一页面监听 window 的 `liam-cartoon:attempt` 和 `liam-cartoon:complete`。跨页面需由 Web Bot 在游戏页面加载现有引擎适配器，不要假定父页面能收到事件。detail 包含 eventId, profileId, activityId, chapter (0–9), level (0–3), timestamp, correct, skill, word, hinted；complete 包含 stars, branch。用 eventId 去重，映射真实 profile ID，校验活动和词语。meaning 是词语理解证据，不是独立汉字识别或发音。自由购物事件仅作练习记录（建议不计掌握度）。不要将星星换算成掌握度。现有数据库及 localStorage 不清空。
## 存储
独立 key `liam:panda-supermarket:v4:<encoded profile>`，last key `liam:panda-v4:last`。本地 profile 输入不是身份验证；正式集成应绑定现有儿童 Profile，避免共享设备串档。自由购物不覆盖故事存档。导出 JSON 为本地备份，不含跨设备同步。正式同步及迁移由 Web Bot 接入。
## 验收
四级分别完成10章；检查数量、称重、预算买/不买、扫描、付款、整理；刷新恢复；切换 profile；触屏点击和桌面拖拽；中文语音、字幕、声音；检查旧版及其他模块。浏览器语音依赖系统普通话语音，若无语音需提供真实配音。不要把当前 SVG 说成原生3D模型。
# 熊猫去超市 V4.0
解压后用静态服务器运行（例如 `python -m http.server 8000`），访问 index.html。也可部署到 GitHub Pages。选择学习者和难度。每章有三句可逐句播放的对话及互动任务；无自动播放整部影片。四级共用故事，购物数量和部分问题不同。点击商品适合触屏，桌面可拖拽。自由购物提供30种商品，不覆盖故事存档。称重为按固定示例重量计算的互动题，不是物理秤。预算分支改变购物车及后续结账。声音为浏览器TTS和合成音符，非录音。建议8–12分钟为目标，实际时长由阅读和操作速度决定，未实测。美术为原创可缩放SVG，非电影级3D。
