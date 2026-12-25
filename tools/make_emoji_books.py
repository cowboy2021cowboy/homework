#!/usr/bin/env python3
"""Generates the emoji-scene picture books (books/<id>/book.json + images/*.svg) and appends them to books/catalog.json.
Text authored for this app; segmentation is explicit ('|'), pinyin from pypinyin. Not yet reviewed by a native speaker.
Run from the repo root:  python3 tools/make_emoji_books.py"""
import json, os, re
from pypinyin import pinyin, Style
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'books')
H = re.compile(r'[\u4e00-\u9fff]')
FONT = "'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif"
BG = {
 'day':  ('#9fd8ff', '#e6f6ff', '#8fd36b', 380),
 'party':('#ffd1e8', '#fff1f8', '#ffc86b', 400),
 'room': ('#ffe3b8', '#fff3dc', '#e8b97a', 400),
 'zoo':  ('#a8e0ff', '#eaf8ff', '#7ccc63', 360),
 'water':('#8fd0ff', '#d9f2ff', '#4fb3f0', 300),
 'street':('#b9e3ff', '#eef9ff', '#8d9aa5', 380),
 'garden':('#c9ecff', '#f3fbff', '#7fd36a', 350),
 'school':('#d8ecff', '#f4faff', '#c8e8a0', 380),
}
def svg(bg, items):
    top, mid, gr, gy = BG[bg]
    o = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="800" height="600">',
         '<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="%s"/><stop offset="1" stop-color="%s"/></linearGradient></defs>' % (top, mid),
         '<rect width="800" height="600" fill="url(#s)"/>',
         '<ellipse cx="150" cy="%d" rx="420" ry="90" fill="%s" opacity=".55"/>' % (gy + 10, gr),
         '<ellipse cx="640" cy="%d" rx="380" ry="80" fill="%s" opacity=".75"/>' % (gy + 30, gr),
         '<rect y="%d" width="800" height="%d" fill="%s"/>' % (gy + 60, 600 - gy - 60, gr)]
    if bg in ('day', 'zoo', 'garden', 'street', 'school', 'water'):
        o.append('<circle cx="700" cy="90" r="46" fill="#ffe066"/><g fill="#fff" opacity=".9"><ellipse cx="190" cy="90" rx="60" ry="22"/><ellipse cx="230" cy="78" rx="40" ry="20"/><ellipse cx="450" cy="130" rx="55" ry="20"/></g>')
    if bg == 'street':
        o.append('<rect y="430" width="800" height="110" fill="#6b7782"/><g fill="#fff"><rect x="40" y="480" width="90" height="10"/><rect x="230" y="480" width="90" height="10"/><rect x="420" y="480" width="90" height="10"/><rect x="610" y="480" width="90" height="10"/></g>')
    if bg == 'room':
        o.append('<rect x="560" y="70" width="170" height="150" rx="10" fill="#bfe6ff" stroke="#fff" stroke-width="10"/>')
    if bg == 'party':
        o.append('<g opacity=".8"><path d="M0 40 Q200 120 400 40 T800 40" stroke="#ff7ab8" stroke-width="6" fill="none"/></g>')
    for e, x, y, s in items:
        o.append('<text x="%d" y="%d" font-size="%d" text-anchor="middle" dominant-baseline="central" font-family="%s">%s</text>' % (x * 8, y * 6, s, FONT, e))
    o.append('</svg>')
    return '\n'.join(o)
def py(t): return ' '.join(x[0] for x in pinyin(t, style=Style.TONE))
def pagepy(segs):
    out = ''
    for t in segs:
        out += (' ' + py(t)) if H.match(t) else t
    out = out.strip(); return out[:1].upper() + out[1:]
BOOKS = []
def book(id, title, en, theme, sub, bg_cover, cover_items, pages, quiz):
    BOOKS.append(dict(id=id, title=title, en=en, theme=theme, sub=sub, bg=bg_cover, cover=cover_items, pages=pages, quiz=quiz))
# page = (text with | segmentation, english, bg, items[(emoji,x%,y%,size)], alt, hotspots[(word, english, item_index)])
book('rabbit-birthday', '小兔子过生日', "Little Rabbit's Birthday", 'celebration', "Little Rabbit's Birthday", 'party',
 [('🐰', 50, 62, 260), ('🎈', 22, 30, 120), ('🎈', 80, 28, 120), ('🎂', 52, 86, 110)],
 [('今天|是|小兔子|的|生日|。', "Today is Little Rabbit's birthday.", 'party', [('🐰', 50, 62, 230), ('🎈', 20, 30, 120), ('🎈', 82, 28, 120), ('🎉', 50, 22, 100)], '小兔子站在彩带和气球中间，今天是它的生日', [('小兔子', 'little rabbit', 0), ('生日', 'birthday', 3)]),
  ('妈妈|做|了|一个|大|蛋糕|。', 'Mom made a big cake.', 'room', [('🐇', 28, 60, 200), ('🎂', 68, 66, 220), ('🍓', 68, 40, 70)], '兔妈妈做了一个大蛋糕', [('妈妈', 'mom', 0), ('蛋糕', 'cake', 1)]),
  ('小熊|和|小猫|来|了|。', 'Little Bear and Kitty came.', 'party', [('🐻', 28, 62, 200), ('🐱', 56, 64, 170), ('🐰', 82, 66, 150)], '小熊和小猫来参加生日会', [('小熊', 'little bear', 0), ('小猫', 'kitten', 1)]),
  ('他们|送来|很多|礼物|。', 'They brought many presents.', 'party', [('🎁', 25, 66, 150), ('🎁', 50, 70, 190), ('🎁', 76, 66, 150), ('🐻', 20, 32, 100), ('🐱', 80, 32, 100)], '桌子上有很多礼物', [('礼物', 'presents', 1), ('他们', 'they', 3)]),
  ('大家|一起|唱|生日歌|。', 'Everyone sings the birthday song together.', 'party', [('🐰', 50, 66, 190), ('🐻', 22, 64, 160), ('🐱', 78, 64, 160), ('🎵', 38, 30, 90), ('🎶', 64, 26, 90)], '朋友们围在一起唱生日歌', [('大家', 'everyone', 1), ('生日歌', 'birthday song', 3)]),
  ('小兔子|吹|蜡烛|。', 'Little Rabbit blows out the candles.', 'party', [('🎂', 50, 70, 240), ('🕯️', 40, 42, 90), ('🕯️', 60, 42, 90), ('🐰', 20, 66, 150)], '小兔子在吹蛋糕上的蜡烛', [('蜡烛', 'candles', 1), ('吹', 'blow', 3)]),
  ('大家|吃|蛋糕|，|真|好吃|！', 'Everyone eats cake. So yummy!', 'party', [('🍰', 30, 66, 150), ('🍰', 55, 70, 150), ('🍰', 80, 66, 150), ('😋', 50, 30, 120)], '大家开心地吃蛋糕', [('蛋糕', 'cake', 1), ('好吃', 'yummy', 3)]),
  ('小兔子|说|：|“|谢谢|大家|！|”', 'Little Rabbit says: "Thank you, everyone!"', 'party', [('🐰', 50, 62, 240), ('💗', 28, 32, 90), ('💗', 72, 30, 90), ('🎈', 15, 70, 100), ('🎈', 86, 70, 100)], '小兔子笑着对朋友们说谢谢', [('谢谢', 'thank you', 0), ('大家', 'everyone', 1)])],
 [('谁的生日？', ['小兔子', '小熊', '小猫'], '小兔子'), ('妈妈做了什么？', ['蛋糕', '面包', '米饭'], '蛋糕'), ('大家一起做什么？', ['唱歌', '睡觉', '跑步'], '唱歌')])
book('my-good-friend', '我的好朋友', 'My Good Friend', 'friendship', 'My Good Friend', 'school',
 [('🧒', 32, 64, 230), ('👧', 68, 64, 230), ('❤️', 50, 30, 110)],
 [('我|有|一个|好|朋友|，|他|叫|小明|。', 'I have a good friend. His name is Xiaoming.', 'day', [('🧒', 30, 64, 200), ('👦', 68, 64, 200), ('❤️', 50, 28, 90)], '两个小朋友站在一起', [('朋友', 'friend', 1), ('我', 'me', 0)]),
  ('我们|一起|上学|。', 'We go to school together.', 'school', [('🧒', 22, 66, 150), ('👦', 42, 66, 150), ('🏫', 74, 56, 250)], '两个小朋友一起走向学校', [('上学', 'go to school', 2), ('一起', 'together', 0)]),
  ('下课|了|，|我们|玩|滑梯|。', 'Class is over. We play on the slide.', 'school', [('🛝', 62, 58, 240), ('🧒', 28, 70, 150), ('👦', 84, 50, 110)], '下课了，小朋友们在玩滑梯', [('滑梯', 'slide', 0), ('下课', 'class is over', 1)]),
  ('小明|哭|了|，|他|不|高兴|。', 'Xiaoming cried. He is not happy.', 'day', [('😢', 50, 50, 260), ('💧', 30, 62, 80), ('💧', 72, 64, 80)], '小明哭了，他不高兴', [('哭', 'cry', 0), ('不高兴', 'not happy', 0)]),
  ('我|对|他|说|：|“|别|哭|，|我|帮|你|。|”', 'I say to him: "Don\'t cry, I will help you."', 'day', [('🧒', 28, 64, 200), ('👦', 70, 66, 190), ('🤝', 50, 36, 90)], '我走过去安慰小明', [('帮', 'help', 2), ('别哭', "don't cry", 1)]),
  ('我|拿出|我的|玩具|给|他|。', 'I take out my toy and give it to him.', 'room', [('🧒', 25, 64, 190), ('🧸', 52, 62, 160), ('👦', 80, 64, 190)], '我把玩具给小明', [('玩具', 'toy', 1), ('给', 'give', 0)]),
  ('小明|笑|了|，|他|很|高兴|。', 'Xiaoming smiles. He is very happy.', 'day', [('😄', 50, 50, 260), ('✨', 28, 28, 90), ('✨', 74, 30, 90)], '小明笑了，很高兴', [('笑', 'smile', 0), ('高兴', 'happy', 0)]),
  ('好|朋友|在|一起|，|真|开心|！', 'Good friends together — so happy!', 'day', [('🧒', 28, 64, 190), ('👦', 70, 64, 190), ('🌈', 50, 26, 170)], '两个好朋友开心地在一起', [('开心', 'happy', 2), ('朋友', 'friend', 0)])],
 [('他们一起做什么？', ['上学', '睡觉', '吃饭'], '上学'), ('小明哭了，我怎么做？', ['给他玩具', '走开', '大笑'], '给他玩具'), ('最后，小明怎么样？', ['很高兴', '很累', '很饿'], '很高兴')])
book('zoo-day', '动物园里的一天', 'A Day at the Zoo', 'animals', 'A Day at the Zoo', 'zoo',
 [('🐘', 30, 62, 230), ('🐒', 70, 44, 150), ('🐼', 66, 74, 150), ('🦁', 84, 70, 100)],
 [('今天|，|我|和|爸爸|去|动物园|。', 'Today, Dad and I go to the zoo.', 'zoo', [('🚗', 30, 72, 190), ('👨', 62, 66, 130), ('🧒', 80, 70, 100), ('🦓', 82, 40, 100)], '爸爸和我去动物园', [('爸爸', 'dad', 1), ('动物园', 'zoo', 3)]),
  ('我|看见|一只|大象|，|它|的|鼻子|很|长|。', 'I see an elephant. Its trunk is very long.', 'zoo', [('🐘', 50, 62, 300)], '一只大象，鼻子很长', [('大象', 'elephant', 0), ('鼻子', 'nose / trunk', 0)]),
  ('猴子|在|树|上|，|它|爱|吃|香蕉|。', 'The monkey is in the tree. It loves to eat bananas.', 'zoo', [('🌳', 38, 50, 300), ('🐒', 38, 40, 130), ('🍌', 76, 66, 150)], '猴子在树上，旁边有香蕉', [('猴子', 'monkey', 1), ('香蕉', 'banana', 2)]),
  ('老虎|很|大|，|它|在|睡觉|。', 'The tiger is big. It is sleeping.', 'zoo', [('🐅', 50, 64, 280), ('💤', 74, 36, 100)], '大老虎在睡觉', [('老虎', 'tiger', 0), ('睡觉', 'sleep', 1)]),
  ('熊猫|在|吃|竹子|，|我|最|喜欢|它|。', 'The panda is eating bamboo. I like it best.', 'zoo', [('🐼', 40, 62, 260), ('🎋', 76, 56, 180), ('❤️', 40, 26, 80)], '熊猫在吃竹子', [('熊猫', 'panda', 0), ('竹子', 'bamboo', 1)]),
  ('小鸟|在|天上|飞|，|鱼|在|水|里|游|。', 'Birds fly in the sky. Fish swim in the water.', 'water', [('🐦', 28, 24, 130), ('🐟', 40, 74, 130), ('🐠', 68, 70, 130), ('🕊️', 74, 28, 110)], '鸟在天上飞，鱼在水里游', [('小鸟', 'bird', 0), ('鱼', 'fish', 1)]),
  ('我们|坐|在|树|下|，|吃|面包|。', 'We sit under a tree and eat bread.', 'zoo', [('🌳', 50, 40, 300), ('🧒', 30, 74, 120), ('👨', 70, 72, 130), ('🍞', 50, 84, 80)], '爸爸和我在树下吃面包', [('面包', 'bread', 3), ('树', 'tree', 0)]),
  ('再见|，|动物|朋友|！|明天|再|来|。', 'Goodbye, animal friends! We will come again tomorrow.', 'zoo', [('🐘', 24, 64, 150), ('🐼', 50, 66, 150), ('🐒', 74, 62, 140), ('👋', 50, 28, 110)], '向动物朋友挥手再见', [('再见', 'goodbye', 3), ('动物', 'animal', 1)])],
 [('谁和我去动物园？', ['爸爸', '妈妈', '老师'], '爸爸'), ('谁爱吃香蕉？', ['猴子', '大象', '老虎'], '猴子'), ('我最喜欢什么？', ['熊猫', '老虎', '小鸟'], '熊猫')])
book('panda-swim', '小熊猫学游泳', 'Little Panda Learns to Swim', 'sports', 'Little Panda Learns to Swim', 'water',
 [('🐼', 50, 56, 250), ('🏊', 24, 78, 120), ('🌊', 74, 82, 140)],
 [('夏天|到|了|，|天气|很|热|。', 'Summer is here. The weather is very hot.', 'day', [('☀️', 70, 22, 200), ('🐼', 30, 66, 180), ('🥵', 30, 40, 70)], '夏天太阳很大，天气很热', [('夏天', 'summer', 0), ('热', 'hot', 2)]),
  ('小熊猫|想|去|游泳|。', 'Little Panda wants to go swimming.', 'water', [('🐼', 30, 60, 200), ('🏊', 70, 70, 190), ('💭', 36, 30, 90)], '小熊猫想去游泳', [('游泳', 'swim', 1), ('小熊猫', 'little panda', 0)]),
  ('他|不|会|游泳|，|有点|怕|。', "He can't swim. He is a bit scared.", 'water', [('🐼', 36, 56, 210), ('😨', 36, 30, 90), ('🌊', 70, 76, 200)], '小熊猫不会游泳，有点怕', [('怕', 'afraid', 1), ('游泳', 'swim', 2)]),
  ('妈妈|说|：|“|别|怕|，|我|在|这里|。|”', 'Mom says: "Don\'t be afraid. I am here."', 'water', [('🐼', 62, 62, 210), ('🐼', 28, 68, 130), ('💪', 46, 30, 90)], '熊猫妈妈在旁边鼓励', [('妈妈', 'mom', 0), ('别怕', "don't be afraid", 2)]),
  ('小熊猫|下|水|了|，|水|很|凉|。', 'Little Panda gets in the water. The water is cool.', 'water', [('🐼', 50, 60, 200), ('💦', 24, 40, 110), ('💦', 78, 44, 110), ('🌊', 50, 84, 260)], '小熊猫进了水里，水很凉', [('水', 'water', 3), ('凉', 'cool', 1)]),
  ('他|用|手|和|脚|，|一下|，|一下|。', 'He uses his hands and feet, one stroke, another stroke.', 'water', [('🐼', 50, 58, 210), ('👐', 26, 42, 90), ('🦶', 76, 46, 90), ('🌊', 50, 84, 260)], '小熊猫用手和脚划水', [('手', 'hand', 1), ('脚', 'foot', 2)]),
  ('小熊猫|会|游|了|！', 'Little Panda can swim now!', 'water', [('🐼', 50, 56, 230), ('🎉', 26, 28, 110), ('🎉', 76, 28, 110), ('🌊', 50, 84, 260)], '小熊猫学会游泳了', [('游', 'swim', 0), ('会', 'can', 0)]),
  ('他|说|：|“|游泳|真|好玩|！|”', 'He says: "Swimming is so much fun!"', 'water', [('🐼', 50, 56, 220), ('😄', 22, 30, 90), ('💦', 78, 34, 100), ('🌊', 50, 84, 260)], '小熊猫开心地说游泳真好玩', [('好玩', 'fun', 0), ('游泳', 'swim', 3)])],
 [('天气怎么样？', ['很热', '很冷', '下雨'], '很热'), ('谁在旁边帮他？', ['妈妈', '老师', '小鸟'], '妈妈'), ('最后，小熊猫会什么？', ['游泳', '唱歌', '开车'], '游泳')])
book('cross-the-road', '过马路', 'Crossing the Road', 'safety', 'Crossing the Road', 'street',
 [('🚦', 28, 52, 230), ('🚗', 68, 70, 190), ('🧒', 50, 82, 130)],
 [('我|和|妈妈|去|商店|。', 'Mom and I go to the store.', 'day', [('👩', 28, 66, 190), ('🧒', 52, 72, 140), ('🏪', 78, 54, 230)], '妈妈和我去商店', [('妈妈', 'mom', 0), ('商店', 'store', 2)]),
  ('前面|有|一|条|马路|，|有|很多|车|。', 'There is a road ahead with many cars.', 'street', [('🚗', 25, 74, 150), ('🚌', 52, 72, 170), ('🚕', 78, 74, 150)], '马路上有很多车', [('马路', 'road', 1), ('车', 'car', 0)]),
  ('红灯|亮|了|，|我们|不|走|。', 'The red light is on. We do not go.', 'street', [('🔴', 50, 28, 140), ('🚦', 50, 52, 120), ('🛑', 22, 56, 120), ('🧒', 78, 80, 120)], '红灯亮了，要停下来', [('红灯', 'red light', 1), ('不走', 'do not go', 2)]),
  ('我们|站|在|这里|，|等|一|等|。', 'We stand here and wait a moment.', 'street', [('👩', 36, 70, 190), ('🧒', 62, 74, 140), ('⏳', 50, 32, 100)], '妈妈和我站着等', [('等', 'wait', 2), ('站', 'stand', 0)]),
  ('绿灯|亮|了|，|车|都|停|了|。', 'The green light is on. All the cars stopped.', 'street', [('🟢', 50, 28, 140), ('🚦', 50, 52, 120), ('🚗', 22, 76, 140), ('🚌', 78, 76, 150)], '绿灯亮了，车都停下来了', [('绿灯', 'green light', 1), ('停', 'stop', 2)]),
  ('我们|看|左边|，|看|右边|。', 'We look left, and we look right.', 'street', [('👩', 34, 68, 180), ('🧒', 60, 72, 140), ('⬅️', 14, 38, 100), ('➡️', 86, 38, 100), ('👀', 50, 32, 100)], '过马路前左右看一看', [('左边', 'left', 2), ('右边', 'right', 3)]),
  ('现在|可以|走|了|！|我们|走过|马路|。', 'Now we can go! We walk across the road.', 'street', [('👩', 30, 70, 180), ('🧒', 56, 74, 140), ('🦓', 50, 86, 70), ('👣', 76, 78, 90)], '我们走过了马路', [('走', 'walk', 0), ('马路', 'road', 2)]),
  ('到|商店|了|，|妈妈|买|了|一个|苹果|。', 'We reach the store. Mom buys an apple.', 'day', [('🏪', 36, 52, 240), ('👩', 74, 66, 170), ('🍎', 74, 38, 110)], '到了商店，妈妈买了苹果', [('商店', 'store', 0), ('苹果', 'apple', 2)])],
 [('红灯亮了，怎么办？', ['不走', '快跑', '睡觉'], '不走'), ('绿灯亮了，车怎么样？', ['停了', '开得很快', '飞了'], '停了'), ('我们去哪里？', ['商店', '学校', '公园'], '商店')])
book('grandma-garden', '奶奶的花园', "Grandma's Garden", 'nature', "Grandma's Garden", 'garden',
 [('👵', 30, 62, 220), ('🌷', 62, 70, 150), ('🌻', 82, 66, 150), ('🦋', 60, 34, 100)],
 [('奶奶|有|一个|小|花园|。', 'Grandma has a little garden.', 'garden', [('👵', 28, 64, 200), ('🌷', 56, 72, 140), ('🌼', 76, 70, 140), ('🏡', 76, 40, 160)], '奶奶和她的小花园', [('奶奶', 'grandma', 0), ('花园', 'garden', 3)]),
  ('春天|，|奶奶|种|了|红花|和|黄花|。', 'In spring, Grandma plants red flowers and yellow flowers.', 'garden', [('👵', 22, 62, 180), ('🌹', 54, 72, 140), ('🌻', 80, 70, 140), ('🌱', 50, 88, 80)], '春天，奶奶种红花和黄花', [('春天', 'spring', 0), ('红花', 'red flower', 1), ('黄花', 'yellow flower', 2)]),
  ('我|给|花|浇水|。', 'I water the flowers.', 'garden', [('🧒', 28, 62, 170), ('🚿', 44, 44, 130), ('🌷', 66, 72, 150), ('💧', 50, 56, 70)], '我给花浇水', [('浇水', 'water (verb)', 1), ('花', 'flower', 2)]),
  ('太阳|出来|了|，|花|长大|了|。', 'The sun comes out and the flowers grow.', 'garden', [('☀️', 70, 18, 200), ('🌻', 34, 66, 200), ('🌻', 68, 68, 220)], '太阳出来了，花长大了', [('太阳', 'sun', 0), ('长大', 'grow up', 2)]),
  ('小鸟|来|了|，|小鸟|在|树|上|唱歌|。', 'A little bird comes. The bird sings in the tree.', 'garden', [('🌳', 40, 50, 300), ('🐦', 40, 40, 100), ('🎵', 64, 34, 80), ('🌷', 76, 76, 130)], '小鸟在树上唱歌', [('小鸟', 'little bird', 1), ('唱歌', 'sing', 2)]),
  ('夏天|，|花园|里|有|很多|花|。', 'In summer, the garden has many flowers.', 'garden', [('🌺', 22, 70, 130), ('🌻', 44, 66, 150), ('🌷', 66, 72, 140), ('🌼', 84, 68, 120), ('🦋', 50, 32, 90)], '夏天花园里开满了花', [('花园', 'garden', 1), ('很多', 'many', 0)]),
  ('我|和|奶奶|一起|看|花|。', 'Grandma and I look at the flowers together.', 'garden', [('👵', 28, 62, 190), ('🧒', 52, 70, 140), ('🌸', 78, 68, 160), ('👀', 40, 32, 80)], '奶奶和我一起看花', [('看', 'look', 3), ('花', 'flower', 2)]),
  ('奶奶|说|：|“|你|是|我的|小|帮手|。|”', 'Grandma says: "You are my little helper."', 'garden', [('👵', 36, 62, 210), ('🧒', 68, 70, 160), ('💗', 52, 30, 100)], '奶奶夸我是小帮手', [('帮手', 'helper', 1), ('奶奶', 'grandma', 0)])],
 [('奶奶种了什么花？', ['红花和黄花', '白花', '蓝花'], '红花和黄花'), ('我做什么？', ['浇水', '吃饭', '睡觉'], '浇水'), ('谁在树上唱歌？', ['小鸟', '小狗', '小鱼'], '小鸟')])
def main():
    cat_path = os.path.join(ROOT, 'catalog.json'); cat = json.load(open(cat_path, encoding='utf8'))
    have = {b['id'] for b in cat['books']}
    for B in BOOKS:
        d = os.path.join(ROOT, B['id'], 'images'); os.makedirs(d, exist_ok=True)
        open(os.path.join(d, 'cover.svg'), 'w', encoding='utf8').write(svg(B['bg'], B['cover']))
        pages = []; acts = {}; tw = []; tc = []
        for i, (text, en, bg, items, alt, hs) in enumerate(B['pages'], 1):
            segs = text.split('|'); zh = ''.join(segs); pid = 'p%02d' % i
            open(os.path.join(d, '%02d.svg' % i), 'w', encoding='utf8').write(svg(bg, items))
            words = [s for s in segs if H.match(s)]
            hot = []
            for k, (w, wen, ii) in enumerate(hs):
                it = items[ii]; x = it[1] / 100; y = min(0.92, max(0.08, it[2] / 100 + 0.02))
                while any(abs(x - h['x']) < 0.13 and abs(y - h['y']) < 0.13 for h in hot):   # keep touch targets apart (same object, two words)
                    x += 0.14 if x < 0.7 else -0.14
                hot.append(dict(id='h%02d' % k, word=w, pinyin=py(w), english=wen, x=round(x, 2), y=round(y, 2)))
            chars = list(dict.fromkeys(c for w, _, _ in hs for c in w if H.match(c)))
            tw += [w for w, _, _ in hs]; tc += chars
            pages.append(dict(id=pid, image='images/%02d.svg' % i, alt=alt, text=zh, pinyin=pagepy(segs), english=en, segments=segs, words=words, targetCharacters=chars, hotspots=hot))
            acts[pid] = dict(type='sentence-builder', tiles=words, answer=words)
        quiz = [dict(id='q%d' % (n + 1), question=q, options=o, answer=a, skill='reading_comprehension') for n, (q, o, a) in enumerate(B['quiz'])]
        bk = dict(schemaVersion=1, id=B['id'], title=B['title'], titleEnglish=B['en'], theme=B['theme'], level='beginner', ageRange='4-7', status='published', cover='images/cover.svg',
                  review={'status': 'not reviewed by a native speaker'},
                  provenance={'text': 'written for this app (Dec 2026); not yet reviewed by a native speaker', 'artwork': 'generated emoji scenes (SVG, no third-party artwork)', 'audio': 'none; uses the device voice'},
                  targetWords=list(dict.fromkeys(tw)), targetCharacters=list(dict.fromkeys(tc)), pages=pages, activities=acts, quiz=quiz)
        json.dump(bk, open(os.path.join(ROOT, B['id'], 'book.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
        if B['id'] not in have:
            cat['books'].append(dict(id=B['id'], manifest=B['id'] + '/book.json', title=B['title'], theme=B['theme'], level='beginner', pages=len(pages), cover=B['id'] + '/images/cover.svg', status='published', coverTitle=True, subtitle=B['sub']))
    json.dump(cat, open(cat_path, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
    print('books', len(BOOKS), 'catalog', len(cat['books']))
if __name__ == '__main__': main()
