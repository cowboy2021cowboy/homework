/* 熊猫去超市 · the story as data. Six scenes; each line: [clip id, speaker, Chinese, pinyin, English, stage directions].
   Stage directions: to:{actor:x} walks there during the line · point:1 the speaker points · cheer:[..] · fly:{item,n,from:[x,y]} things go into the cart · give:1 money goes to the uncle. x,y are on the 1280 x 720 picture. */
window.STORY = [
  { bg: 'home', title: '妈妈请帮忙', at: { m: 930, p: -170 }, lines: [
    ['s00', 'n', '早上，太阳出来了。妈妈在厨房里。', 'Zǎoshang, tàiyáng chūlái le. Māma zài chúfáng lǐ.', 'In the morning the sun comes up. Mum is in the kitchen.', { to: { p: 430 } }],
    ['s01', 'm', '乐乐，你能帮妈妈买东西吗？', 'Lèle, nǐ néng bāng māma mǎi dōngxi ma?', 'Lele, can you do some shopping for me?'],
    ['s02', 'p', '好的！要买什么？', 'Hǎo de! Yào mǎi shénme?', 'Sure! What shall I buy?'],
    ['s03', 'm', '两个苹果，三根香蕉，还有一盒牛奶。', 'Liǎng ge píngguǒ, sān gēn xiāngjiāo, háiyǒu yì hé niúnǎi.', 'Two apples, three bananas and a carton of milk.', { list: 1 }]],
    q: ['q0', '妈妈要几个苹果？', ['一个', '两个', '三个'], 1] },
  { bg: 'street', title: '出发去超市', at: { p: -170, r: -520 }, lines: [
    ['s04', 'r', '乐乐，等等我！我也想去！', 'Lèle, děngdeng wǒ! Wǒ yě xiǎng qù!', 'Lele, wait for me! I want to come too!', { to: { p: 560, r: 170 } }],
    ['s05', 'p', '太好了！我们一起走吧。', 'Tài hǎo le! Wǒmen yìqǐ zǒu ba.', 'Great! Let us go together.', { cheer: ['r'] }],
    ['s06', 'n', '过马路的时候，要先看红绿灯。', 'Guò mǎlù de shíhou, yào xiān kàn hónglǜdēng.', 'Before crossing the road, look at the traffic light.', { zoom: [270, 200, 1.35] }],
    ['s07', 'r', '红灯停，绿灯行。绿灯亮了，我们走！', 'Hóngdēng tíng, lǜdēng xíng. Lǜdēng liàng le, wǒmen zǒu!', 'Red means stop, green means go. It is green, let us go!', { to: { p: 1010, r: 700 } }]],
    q: ['q1', '什么灯可以走？', ['红灯', '绿灯', '黄灯'], 1] },
  { bg: 'fruit', title: '水果真多', at: { p: -170, r: -420 }, cart: 1, lines: [
    ['s08', 'n', '哇，超市里的水果真多啊！', 'Wa, chāoshì lǐ de shuǐguǒ zhēn duō a!', 'Wow, there is so much fruit in the supermarket!', { to: { p: 330, r: 1010 } }],
    ['s09', 'p', '苹果在这里！一个，两个。', 'Píngguǒ zài zhèlǐ! Yí ge, liǎng ge.', 'Here are the apples! One, two.', { point: 1, fly: { item: 'apple', n: 2, from: [650, 330] } }],
    ['s10', 'r', '香蕉弯弯的，像月亮！', 'Xiāngjiāo wānwān de, xiàng yuèliang!', 'Bananas are curved like the moon!', { point: 1 }],
    ['s11', 'p', '一根，两根，三根。', 'Yì gēn, liǎng gēn, sān gēn.', 'One, two, three.', { point: 1, fly: { item: 'banana', n: 3, from: [1090, 330] } }]],
    q: ['q2', '他们拿了几根香蕉？', ['两根', '三根', '四根'], 1] },
  { bg: 'dairy', title: '牛奶在哪里', at: { p: -170, r: -400, b: 1460 }, cart: 1, has: ['apple', 'apple', 'banana', 'banana', 'banana'], lines: [
    ['s12', 'r', '牛奶在哪里呢？我找不到。', 'Niúnǎi zài nǎlǐ ne? Wǒ zhǎo bu dào.', 'Where is the milk? I cannot find it.', { to: { p: 330, r: 130 } }],
    ['s13', 'p', '我们去问一问熊叔叔吧。', 'Wǒmen qù wèn yi wèn Xióng shūshu ba.', 'Let us ask Uncle Bear.', { to: { b: 1090 } }],
    ['s14', 'p', '叔叔，请问牛奶在哪里？', 'Shūshu, qǐngwèn niúnǎi zài nǎlǐ?', 'Excuse me, where is the milk?'],
    ['s15', 'b', '牛奶在冰箱里，就在面包的旁边。', 'Niúnǎi zài bīngxiāng lǐ, jiù zài miànbāo de pángbiān.', 'It is in the fridge, next to the bread.', { zoom: [640, 300, 1.12] }],
    ['s16', 'r', '找到了！谢谢叔叔！', 'Zhǎodào le! Xièxie shūshu!', 'Found it! Thank you!', { cheer: ['r'], fly: { item: 'milk', n: 1, from: [700, 260] } }]],
    q: ['q3', '牛奶在哪里？', ['冰箱里', '桌子上', '车里'], 0] },
  { bg: 'checkout', title: '付钱啦', at: { b: 760, p: -170, r: -420 }, cart: 1, has: ['apple', 'apple', 'banana', 'banana', 'banana', 'milk'], counter: 1, lines: [
    ['s17', 'b', '你们好！一共二十块钱。', 'Nǐmen hǎo! Yígòng èrshí kuài qián.', 'Hello! That is twenty yuan.', { to: { p: 330, r: 120 } }],
    ['s18', 'p', '给您，二十块钱。', 'Gěi nín, èrshí kuài qián.', 'Here you are, twenty yuan.', { point: 1, give: 1 }],
    ['s19', 'b', '谢谢你们！欢迎下次再来！', 'Xièxie nǐmen! Huānyíng xià cì zài lái!', 'Thank you! Come again!'],
    ['s20', 'r', '叔叔，再见！', 'Shūshu, zàijiàn!', 'Goodbye!', { cheer: ['r'] }]],
    q: ['q4', '离开的时候，我们说什么？', ['你好', '再见', '对不起'], 1] },
  { bg: 'dinner', title: '香蕉牛奶', at: { m: 1110, p: -170, r: -420 }, lines: [
    ['s21', 'p', '妈妈，我们回来了！', 'Māma, wǒmen huílái le!', 'Mum, we are back!', { to: { p: 320, r: 110 } }],
    ['s22', 'm', '你们真棒！我们一起做香蕉牛奶吧。', 'Nǐmen zhēn bàng! Wǒmen yìqǐ zuò xiāngjiāo niúnǎi ba.', 'Well done! Let us make banana milk together.'],
    ['s23', 'r', '哇，真好喝！', 'Wa, zhēn hǎohē!', 'Wow, it is delicious!', { cheer: ['r'] }],
    ['s24', 'n', '乐乐学会了自己买东西，今天真开心！', 'Lèle xuéhuì le zìjǐ mǎi dōngxi, jīntiān zhēn kāixīn!', 'Lele has learned to go shopping. What a happy day!', { cheer: ['p', 'r'], party: 1 }]] }];
