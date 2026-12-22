# Web Bot 集成
1. 独立分支，将目录放在 games/hanzi-kart/，在游戏岛增加入口，保留现有游戏。核实返回链接 ../../chinese.html。
2. 游戏在当前 window 发出 hanzi-kart:attempt 和 hanzi-kart:complete CustomEvent。监听器须在同一页面加载；若使用 iframe，需自行实现验证来源的消息桥。attempt detail 包含 gameId, sessionId, eventId, character, skill, correct, assisted；complete 包含 stars, rounds。按 eventId 去重，并由宿主绑定真实 profileId；不要将奖励星星视为掌握度。学习模式和重试均标记 assisted。skill recognition 只是提示练习，不作为独立测验；listening 模式独立首次答题才可计入听音辨字。实际映射须依据线上 V4.1 接口。完成事件只在8题完成时发出。
3. 主题数据在 game.js themes，接入现有课程时按当前用户词表替换，至少3个不同字，并保持拼音配对。不要清空旧存储。本游戏不自行保存个人记录。
4. 测试：每主题8题、错误重试、提示、切换主题、声音滑块、无中文语音、键盘触屏、手机横竖屏、事件去重、Profile隔离、返回导航。浏览器实机测试尚未执行。Node 语法检查通过。先预览再部署。
