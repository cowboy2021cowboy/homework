# Web Bot 集成说明
部署到 cartoons/panda-supermarket/，保持目录结构；在动画电影院添加入口，保留现有视频、绘本、游戏及学习数据。先独立分支预览，不覆盖 chinese.html。返回链接按实际部署路径调整。

## Curriculum Engine
在 app.js 之前设置 `window.LiamCartoonBridge = {getProfileId: () => activeProfileId}`，返回真实稳定用户 ID。每次切换用户应退出本集并重新开始，禁止跨用户归属。无 ID 时仅预览，不写生产记录。
监听 window 的 `liam-cartoon:attempt` 与 `liam-cartoon:complete`。事件 detail 包含 episodeId、runId、profileId、id；答题还含 questionId、target、skill、correct、assisted、choice。完成事件含 questionsCompleted、storySeconds。按 id 幂等去重，验证当前用户及任务匹配。题目是词义理解/数量/礼貌用语，不是单字识别。V4.1 原型 record 只接受已知单字 character，因此不能把 苹果、西瓜、再见 拆成单字计分。应接入现有词语级证据层；三的数量题也仅在课程明确支持该评估时映射。无词语级接口则保留原始事件，等待扩展。跟读未评估，不计口语掌握。完成事件仅在全部四题答对且故事结束后发出，适配器验证任务后才调用 complete(taskId,id)。不直接写 localStorage，不清空旧数据。跨页面同步使用现有权威数据层。

## 验收
检查全部 14 段字幕、6 幕、4 题、错误重试 assisted、重复事件、用户切换、后台暂停、声音开关、全屏、手机/Fire 平板。系统普通话优先，内置 eSpeak 普通话为离线备用（机械音，建议正式上线替换真人或高质量 TTS）。画面是原创3D风格插画镜头动画，不是逐帧角色骨骼动画。concept.webp 仅设计参考，不参与播放。生产前检查语音自然度、字幕及画面匹配，备份并保留回滚入口。
