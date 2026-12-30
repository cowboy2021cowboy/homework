#!/usr/bin/env python3
"""百科小课堂: 10 short non-fiction picture books (animals / ocean / space / festivals), emoji scenes, 4 pages + 2 comprehension questions each.
Text written for this app, simple facts only; NOT reviewed by a native speaker. Reuses the generator in make_emoji_books.py but writes only these books.
Run from repo root: python3 tools/make_encyclopedia.py"""
import os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import make_emoji_books as M
M.BOOKS.clear()
M.BG['night'] = ('#1b2a5c', '#4a5a9c', '#2d3a6b', 400)
M.BG['sea'] = ('#7fc8ff', '#cfeeff', '#3f9fe0', 260)
GROUP = '🔭 百科小课堂'
def B(id, title, en, bg, cover, pages, quiz): M.book(id, title, en, 'science', en, bg, cover, pages, quiz)
B('enc-elephant', '大象', 'The Elephant', 'zoo', [('🐘', 50, 62, 280), ('🌿', 20, 80, 100), ('💧', 82, 40, 90)], [
 ('大象|有|一|条|长|鼻子|。', 'The elephant has a long trunk.', 'zoo', [('🐘', 50, 62, 290)], '一头大象', [('大象', 'elephant', 0), ('鼻子', 'trunk / nose', 0)]),
 ('大象|用|鼻子|喝水|。', 'The elephant drinks water with its trunk.', 'zoo', [('🐘', 36, 62, 240), ('💧', 70, 50, 120), ('💦', 80, 70, 100)], '大象用鼻子喝水', [('喝水', 'drink water', 1), ('鼻子', 'trunk', 0)]),
 ('大象|吃|草|和|树叶|。', 'Elephants eat grass and leaves.', 'zoo', [('🐘', 34, 64, 230), ('🌿', 68, 72, 130), ('🍃', 82, 44, 110)], '大象吃草和树叶', [('草', 'grass', 1), ('树叶', 'leaves', 2)]),
 ('大象|是|很|大|的|动物|。', 'The elephant is a very big animal.', 'zoo', [('🐘', 50, 62, 320), ('🧒', 86, 84, 70)], '大象比小朋友大很多', [('大', 'big', 0), ('动物', 'animal', 0)])],
 [('大象有什么长长的？', ['鼻子', '耳朵', '尾巴'], '鼻子'), ('大象吃什么？', ['草和树叶', '肉', '糖'], '草和树叶')])
B('enc-bee', '小蜜蜂', 'The Little Bee', 'garden', [('🐝', 50, 50, 240), ('🌸', 24, 76, 130), ('🍯', 80, 76, 130)], [
 ('小蜜蜂|飞|到|花|上|。', 'The little bee flies to a flower.', 'garden', [('🐝', 40, 40, 170), ('🌸', 60, 72, 220)], '蜜蜂飞到花上', [('蜜蜂', 'bee', 0), ('飞', 'fly', 0)]),
 ('它|采|花蜜|。', 'It collects nectar.', 'garden', [('🌼', 56, 70, 230), ('🐝', 40, 44, 150)], '蜜蜂采花蜜', [('花蜜', 'nectar', 0), ('采', 'collect', 1)]),
 ('花蜜|回|到|家|，|变成|蜂蜜|。', 'The nectar goes home and becomes honey.', 'garden', [('🏠', 28, 56, 200), ('🐝', 56, 40, 120), ('🍯', 74, 74, 180)], '花蜜变成了蜂蜜', [('家', 'home', 0), ('蜂蜜', 'honey', 2)]),
 ('蜂蜜|很|甜|。', 'Honey is very sweet.', 'day', [('🍯', 50, 62, 250), ('😋', 80, 30, 110)], '甜甜的蜂蜜', [('蜂蜜', 'honey', 0), ('甜', 'sweet', 1)])],
 [('小蜜蜂采什么？', ['花蜜', '雨水', '草'], '花蜜'), ('蜂蜜是什么味道？', ['甜', '酸', '苦'], '甜')])
B('enc-frog', '青蛙长大了', 'How a Frog Grows', 'water', [('🐸', 50, 56, 240), ('🥚', 22, 80, 100), ('🐟', 80, 80, 100)], [
 ('青蛙|宝宝|是|蝌蚪|。', 'A baby frog is a tadpole.', 'water', [('🐟', 50, 62, 220), ('💧', 24, 36, 90)], '小蝌蚪', [('蝌蚪', 'tadpole', 0), ('宝宝', 'baby', 0)]),
 ('蝌蚪|住|在|水|里|。', 'Tadpoles live in the water.', 'water', [('🐟', 34, 62, 150), ('🐟', 62, 72, 130), ('🌊', 50, 40, 160)], '蝌蚪住在水里', [('水', 'water', 2), ('住', 'live', 0)]),
 ('蝌蚪|长|出|小|腿|。', 'The tadpole grows little legs.', 'water', [('🐟', 50, 60, 200), ('🦵', 74, 70, 120)], '蝌蚪长出小腿', [('腿', 'leg', 1), ('长', 'grow', 0)]),
 ('蝌蚪|长大|了|，|变成|青蛙|。', 'The tadpole grows up and becomes a frog.', 'garden', [('🐸', 50, 62, 260), ('🌿', 22, 80, 100)], '变成了青蛙', [('长大', 'grow up', 0), ('青蛙', 'frog', 0)])],
 [('青蛙宝宝叫什么？', ['蝌蚪', '小鱼', '小鸟'], '蝌蚪'), ('蝌蚪先长出什么？', ['小腿', '翅膀', '尾巴'], '小腿')])
B('enc-penguin', '企鹅', 'The Penguin', 'sea', [('🐧', 50, 58, 260), ('🧊', 22, 80, 110), ('❄️', 80, 30, 90)], [
 ('企鹅|是|一|种|鸟|。', 'A penguin is a kind of bird.', 'sea', [('🐧', 50, 62, 260)], '一只企鹅', [('企鹅', 'penguin', 0), ('鸟', 'bird', 0)]),
 ('企鹅|不|会|飞|。', 'Penguins cannot fly.', 'sea', [('🐧', 50, 62, 230), ('🚫', 78, 30, 100)], '企鹅不会飞', [('飞', 'fly', 1), ('不会', 'cannot', 1)]),
 ('企鹅|会|游泳|。', 'Penguins can swim.', 'sea', [('🐧', 40, 52, 190), ('🌊', 50, 82, 240)], '企鹅在游泳', [('游泳', 'swim', 0), ('会', 'can', 0)]),
 ('企鹅|住|在|很|冷|的|地方|。', 'Penguins live in very cold places.', 'sea', [('🐧', 40, 62, 200), ('🧊', 72, 70, 150), ('❄️', 56, 24, 100)], '企鹅住在很冷的地方', [('冷', 'cold', 1), ('地方', 'place', 1)])],
 [('企鹅会做什么？', ['游泳', '飞', '爬树'], '游泳'), ('企鹅住在哪里？', ['很冷的地方', '很热的地方', '沙漠'], '很冷的地方')])
B('enc-whale', '大鲸鱼', 'The Big Whale', 'sea', [('🐋', 50, 58, 300), ('💦', 78, 26, 110), ('🌊', 50, 86, 220)], [
 ('鲸鱼|住|在|大海|里|。', 'Whales live in the sea.', 'sea', [('🐋', 50, 56, 300), ('🌊', 50, 86, 220)], '大海里的鲸鱼', [('鲸鱼', 'whale', 0), ('大海', 'sea', 1)]),
 ('鲸鱼|是|很|大|的|动物|。', 'Whales are very big animals.', 'sea', [('🐋', 50, 56, 340), ('🐟', 86, 80, 60)], '鲸鱼非常大', [('大', 'big', 0), ('动物', 'animal', 0)]),
 ('鲸鱼|要|浮|上|来|呼吸|。', 'Whales come up to breathe.', 'sea', [('🐋', 40, 60, 240), ('💨', 72, 30, 100), ('☁️', 24, 20, 120)], '鲸鱼浮上来呼吸', [('呼吸', 'breathe', 1), ('浮', 'float', 0)]),
 ('它|会|喷|出|高高|的|水柱|。', 'It sprays a tall column of water.', 'sea', [('🐋', 40, 62, 230), ('💦', 72, 34, 190)], '鲸鱼喷出水柱', [('水柱', 'water spout', 1), ('喷', 'spray', 1)])],
 [('鲸鱼住在哪里？', ['大海里', '树上', '沙漠'], '大海里'), ('鲸鱼要浮上来做什么？', ['呼吸', '睡觉', '吃草'], '呼吸')])
B('enc-turtle', '小海龟', 'The Little Sea Turtle', 'sea', [('🐢', 50, 58, 250), ('🏖️', 22, 80, 120), ('🌊', 80, 80, 150)], [
 ('海龟|住|在|海|里|。', 'Sea turtles live in the sea.', 'sea', [('🐢', 50, 58, 240), ('🌊', 50, 86, 220)], '海里的海龟', [('海龟', 'sea turtle', 0), ('海', 'sea', 1)]),
 ('海龟|有|硬硬|的|壳|。', 'Sea turtles have a hard shell.', 'sea', [('🐢', 50, 62, 280)], '海龟的壳硬硬的', [('壳', 'shell', 0), ('硬', 'hard', 0)]),
 ('海龟|妈妈|在|沙滩|上|下蛋|。', 'The mother turtle lays eggs on the beach.', 'day', [('🏖️', 50, 56, 260), ('🐢', 30, 70, 150), ('🥚', 70, 76, 90)], '海龟妈妈在沙滩下蛋', [('沙滩', 'beach', 0), ('蛋', 'egg', 2)]),
 ('小|海龟|爬|回|大海|。', 'The baby turtles crawl back to the sea.', 'sea', [('🐢', 36, 66, 120), ('🐢', 56, 70, 110), ('🌊', 78, 60, 200)], '小海龟爬回大海', [('小海龟', 'baby sea turtle', 0), ('大海', 'sea', 2)])],
 [('海龟有什么？', ['硬硬的壳', '翅膀', '长鼻子'], '硬硬的壳'), ('海龟妈妈在哪里下蛋？', ['沙滩上', '树上', '云上'], '沙滩上')])
B('enc-sun-moon', '太阳和月亮', 'The Sun and the Moon', 'day', [('☀️', 28, 36, 200), ('🌙', 74, 40, 170), ('⭐', 52, 76, 100)], [
 ('白天|，|天上|有|太阳|。', 'In the day, there is the sun in the sky.', 'day', [('☀️', 60, 36, 260)], '白天的太阳', [('白天', 'daytime', 0), ('太阳', 'sun', 0)]),
 ('太阳|给|我们|光|和|热|。', 'The sun gives us light and warmth.', 'day', [('☀️', 50, 34, 230), ('💡', 24, 74, 100), ('🔥', 78, 74, 100)], '太阳给我们光和热', [('光', 'light', 1), ('热', 'warm / hot', 2)]),
 ('晚上|，|天上|有|月亮|。', 'At night, there is the moon in the sky.', 'night', [('🌙', 56, 36, 240)], '晚上的月亮', [('晚上', 'night', 0), ('月亮', 'moon', 0)]),
 ('月亮|旁边|有|很|多|星星|。', 'There are many stars next to the moon.', 'night', [('🌙', 40, 40, 200), ('⭐', 70, 30, 100), ('✨', 78, 56, 100), ('⭐', 22, 70, 90)], '月亮旁边有很多星星', [('星星', 'stars', 1), ('旁边', 'beside', 0)])],
 [('白天天上有什么？', ['太阳', '月亮', '星星'], '太阳'), ('太阳给我们什么？', ['光和热', '雨', '雪'], '光和热')])
B('enc-earth', '我们的地球', 'Our Earth', 'night', [('🌍', 50, 50, 300), ('⭐', 18, 22, 80), ('✨', 84, 76, 80)], [
 ('我们|住|在|地球|上|。', 'We live on the Earth.', 'night', [('🌍', 50, 52, 320), ('🧒', 82, 80, 70)], '我们住在地球上', [('地球', 'Earth', 0), ('住', 'live', 0)]),
 ('地球|像|一个|大|球|。', 'The Earth is like a big ball.', 'night', [('🌍', 50, 52, 340), ('⚽', 86, 80, 70)], '地球像大圆球', [('球', 'ball', 1), ('像', 'like', 0)]),
 ('地球|上|有|海洋|和|陆地|。', 'The Earth has oceans and land.', 'day', [('🌊', 28, 66, 200), ('⛰️', 72, 56, 220)], '地球上有海洋和陆地', [('海洋', 'ocean', 0), ('陆地', 'land', 1)]),
 ('这里|有|水|，|有|空气|，|有|很多|动物|。', 'Here there is water, air, and many animals.', 'day', [('💧', 22, 66, 130), ('🌬️', 50, 40, 130), ('🐘', 78, 68, 150)], '地球上有水、空气和动物', [('水', 'water', 0), ('空气', 'air', 1), ('动物', 'animals', 2)])],
 [('我们住在哪里？', ['地球上', '月亮上', '太阳上'], '地球上'), ('地球像什么？', ['大球', '方盒子', '长桌子'], '大球')])
B('enc-spring-festival', '春节', 'Spring Festival', 'party', [('🧧', 30, 60, 200), ('🏮', 74, 36, 170), ('🥟', 58, 82, 120)], [
 ('春节|是|中国|的|新年|。', 'Spring Festival is the Chinese New Year.', 'party', [('🏮', 30, 40, 200), ('🏮', 72, 40, 200), ('🎉', 50, 74, 130)], '春节挂着红灯笼', [('春节', 'Spring Festival', 0), ('新年', 'New Year', 2)]),
 ('大家|贴|红红|的|春联|。', 'Everyone puts up red couplets.', 'party', [('🏠', 50, 56, 260), ('🧧', 28, 60, 130), ('🧧', 72, 60, 130)], '家门口贴着春联', [('春联', 'couplets', 1), ('贴', 'stick up', 1)]),
 ('全家|一起|吃|饺子|。', 'The whole family eats dumplings together.', 'room', [('🥟', 50, 66, 220), ('👨‍👩‍👧', 50, 34, 150)], '全家一起吃饺子', [('全家', 'whole family', 1), ('饺子', 'dumplings', 0)]),
 ('小朋友|会|收到|红包|。', 'Children receive red envelopes.', 'party', [('🧒', 36, 66, 170), ('🧧', 68, 62, 180), ('😊', 50, 28, 100)], '小朋友收到红包', [('红包', 'red envelope', 1), ('小朋友', 'child', 0)])],
 [('春节是什么节日？', ['新年', '生日', '夏天'], '新年'), ('春节全家一起吃什么？', ['饺子', '冰淇淋', '汉堡'], '饺子')])
B('enc-mid-autumn', '中秋节', 'Mid-Autumn Festival', 'night', [('🌕', 50, 36, 220), ('🥮', 30, 78, 130), ('🏮', 78, 74, 120)], [
 ('中秋节|在|秋天|。', 'Mid-Autumn Festival is in autumn.', 'night', [('🌕', 50, 40, 240), ('🍂', 24, 78, 110), ('🍁', 78, 78, 110)], '秋天的中秋节', [('中秋节', 'Mid-Autumn Festival', 0), ('秋天', 'autumn', 1)]),
 ('晚上|，|月亮|又|大|又|圆|。', 'At night, the moon is big and round.', 'night', [('🌕', 50, 42, 280)], '又大又圆的月亮', [('月亮', 'moon', 0), ('圆', 'round', 0)]),
 ('全家|一起|吃|月饼|。', 'The whole family eats mooncakes together.', 'room', [('🥮', 50, 66, 220), ('👨‍👩‍👧', 50, 34, 150)], '全家一起吃月饼', [('月饼', 'mooncake', 0), ('全家', 'whole family', 1)]),
 ('月饼|圆圆|的|，|像|月亮|。', 'Mooncakes are round, like the moon.', 'night', [('🥮', 36, 62, 200), ('🌕', 72, 36, 180)], '月饼像月亮', [('月饼', 'mooncake', 0), ('像', 'like', 1)])],
 [('中秋节的月亮怎么样？', ['又大又圆', '很小', '看不见'], '又大又圆'), ('中秋节吃什么？', ['月饼', '粽子', '冰'], '月饼')])
EXTRA = {
 'enc-elephant': ('大象用鼻子做什么？', ['喝水', '唱歌', '睡觉'], '喝水'),
 'enc-bee': ('小蜜蜂飞到哪里？', ['花上', '水里', '地下'], '花上'),
 'enc-frog': ('蝌蚪住在哪里？', ['水里', '树上', '沙漠'], '水里'),
 'enc-penguin': ('企鹅是什么？', ['一种鸟', '一种鱼', '一种花'], '一种鸟'),
 'enc-whale': ('鲸鱼会喷出什么？', ['水柱', '火', '雪'], '水柱'),
 'enc-turtle': ('小海龟爬回哪里？', ['大海', '森林', '家里'], '大海'),
 'enc-sun-moon': ('晚上天上有什么？', ['月亮', '太阳', '彩虹'], '月亮'),
 'enc-earth': ('地球上有什么？', ['海洋和陆地', '只有沙子', '只有冰'], '海洋和陆地'),
 'enc-spring-festival': ('小朋友会收到什么？', ['红包', '书包', '帽子'], '红包'),
 'enc-mid-autumn': ('中秋节在哪个季节？', ['秋天', '春天', '冬天'], '秋天')}
for bk in M.BOOKS: bk['quiz'] = list(bk['quiz']) + [EXTRA[bk['id']]]
M.main()
p = os.path.join(M.ROOT, 'catalog.json'); c = json.load(open(p, encoding='utf8'))
for b in c['books']:
    if b['id'].startswith('enc-'): b['group'] = GROUP
json.dump(c, open(p, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
