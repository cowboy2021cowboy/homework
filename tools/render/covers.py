"""Cover pictures for the games. python covers.py <kart|dragon|treasure|world|market> out.png [samples]"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); os.environ.setdefault('CJK_FONT', '/usr/share/fonts/opentype/noto/NotoSansCJK-Black.ttc'); from lib import *
which, out = sys.argv[1:3]; N = int(sys.argv[3]) if len(sys.argv) > 3 else 40; W = int(os.environ.get('W', 1152)); reset(W, round(W / 1.9), N); rnd = random.Random(4)
grass = lambda s=3: tex2('#86d15a', '#5db348', s, bump=.35, rough=.9)
def confetti(c, r, n=40, s=.07):
    for i in range(n): box(mat(rnd.choice(['#ff5d73', '#ffd23f', '#4ecdc4', '#7b5cff', '#ffffff']), .4), [c[k] + rnd.uniform(-r[k], r[k]) for k in range(3)], (s, s * .25, s), [rnd.uniform(0, 3) for _ in range(3)], bevel=.004)
def tile(ch, loc, rot=(0, 0, 0), s=1, col='#fffaf0', edge='#ff9f43', ink='#2b3a55'):
    e = empty(loc, rot, s); box(mat(edge, .35, coat=.6), (0, .06, 0), (1.12, .3, 1.12), parent=e, bevel=.15); box(mat(col, .4, coat=.4), (0, -.06, 0), (.94, .24, .94), parent=e, bevel=.1); text(ch, mat(ink, .4), (0, -.2, 0), .78, (math.pi / 2, 0, 0), e, .02); return e
def lantern(loc, s=1):
    e = empty(loc, (0, 0, 0), s); ball(mat('#e8322c', .45, emit=.35, coat=.3), (0, 0, 0), (.3, .3, .26), parent=e)
    for z in (-.25, .25): cyl(mat('#ffcf4a', .3, metal=.6), (0, 0, z), .14, .07, parent=e)
    cyl(mat('#ffcf4a', .6), (0, 0, -.42), .05, .28, parent=e, r2=.03)
if which == 'kart':
    world('#3f9cf0', '#ffe9c8', 1.0); light('SUN', (-5, -6, 7), 3.6, '#fff0cf'); light('AREA', (5, -6, 3), 160, '#bcd9ff', 4)
    plane(grass(1.2), (0, 20, -.45), 120, 120); road = box(tex2('#5a606e', '#6b7282', 14, bump=.2), (0, 14, -.44), (8.2, 60, .1), bevel=0)
    for i in range(26):
        for sx in (-1, 1): box(mat('#e8352e' if i % 2 else '#ffffff', .4, coat=.4), (sx * 4.2, -6 + i * 1.5, -.33), (.5, 1.46, .2), bevel=.06)
    for i in range(9): box(mat('#ffffff', .6), (0, -4 + i * 4, -.38), (.22, 1.9, .02), bevel=0)
    K = kart((-.95, -.6, 0), (0, 0, .42), '#ea3a2f', 1, '1', .25); panda((0, .15, .42), (0, 0, 0), .78, K, look=(.3, 0), op=1, armL=(-.5, -1.0, .55), armR=(.95, -.55, 1.55), legL=(-.35, -.9, .0), legR=(.35, -.9, .0), shirt='#2f7de1', scarf='#ffd23f', head=(0, 0, -.12))
    K2 = kart((2.35, 2.3, 0), (0, 0, .22), '#2f8fe8', .95, '2', .15); rabbit((0, .15, .42), (0, 0, 0), .82, K2, op=.9, armL=(-.45, -.95, .5), armR=(.45, -.95, .5), legL=(-.3, -.8, 0), legR=(.3, -.8, 0), dress='#ff8f3d')
    # start arch with characters
    for sx in (-1, 1): cyl(mat('#e8352e', .35, coat=.6), (sx * 4.5, 9, 2.0), .26, 5, parent=None)
    box(mat('#e8352e', .35, coat=.6), (0, 9, 4.0), (9.8, .5, 1.4), bevel=.2)
    for i, ch in enumerate('汉字赛车'): text(ch, mat('#fff3c4', .3, emit=.5), (-2.6 + i * 1.75, 8.7, 4.0), 1.1, depth=.05)
    for i in range(18):
        for j in range(2): box(mat('#111111' if (i + j) % 2 else '#ffffff', .5), (-4.25 + i * .5, 8.72, 3.1 - j * .24), (.5, .04, .24), bevel=0)
    for x, y, s in [(-7, 10, 1.6), (-9, 16, 2), (-6.4, 4.5, 1.1), (7.4, 11, 1.7), (9.5, 18, 2.1), (6.6, 6, 1.2), (-12, 24, 2.4), (13, 26, 2.6), (0, 40, 3)]: tree((x, y, -.4), s, rnd.choice(['#4fae45', '#6cc04c']))
    for x, y in [(-5.2, 2.2), (5.4, 3.5), (-5.6, 7), (5.8, 8)]: cyl(mat('#7a4a28', .6), (x, y, .8), .06, 2.6); lantern((x, y, 2.0), 1)
    tile('快', (-3.6, 4.6, 1.5), (0, .1, .3), .95, edge='#ff5d8f'); tile('车', (.55, 5.2, 1.75), (0, -.1, .05), .95, edge='#3bb273'); tile('跑', (3.5, 6.2, 1.9), (0, .08, -.25), .95, edge='#7b5cff')
    for x, y, z, s in [(-9, 30, 11, 1.8), (6, 34, 13, 2.2), (15, 32, 9, 1.6)]: cloud((x, y, z), s)
    confetti((0, 2, 3), (4.5, 3, 1.6), 46); camera((.4, -7.9, 1.95), (.3, 0, 1.22), 35, 5.6, (-.9, -1.2, 1.2))
if which == 'dragon':
    world('#4aa6f2', '#ffe3c9', 1.05); light('SUN', (-4, -7, 7), 3.4, '#fff0cf'); light('AREA', (5, -5, 0), 140, '#ffd9c2', 4)
    D = dragon((-.25, 0, -.05), (-.1, .06, .3), 1.2, op=1, flap=.55, look=(.2, 0)); panda((0, .5, 1.12), (0, 0, 0), .62, D['root'], op=1, armL=(-1.0, -.35, 1.45), armR=(1.0, -.35, 1.45), legL=(-.75, -.25, -.1), legR=(.75, -.25, -.1), shirt='#e5484d', scarf='#ffd23f', head=(0, 0, -.1))
    def isl(loc, s, ch=None):
        e = empty(loc, (0, 0, 0), s); ball(tex2('#a9744a', '#7f5433', 3, bump=.7), (0, 0, -.55), (1.5, 1.5, 1.1), parent=e); cyl(grass(2.5), (0, 0, .12), 1.6, .5, parent=e, bevel=.2); return e
    isl((3.6, 3.4, -1.3), 1.0); tree((4.3, 3.6, -1.0), .95); tree((2.9, 4.0, -1.0), .7, '#ff9ec4'); isl((-5.4, 5.5, .2), 1.05); tree((-5.7, 5.7, .55), 1.05); isl((6.8, 10, 2.2), 1.1); tree((6.8, 10, 2.6), 1.1, '#ffb23f')
    tile('上', (-2.75, .3, 1.75), (.1, -.12, .3), .72, edge='#ff5d8f'); tile('左', (-3.2, .4, -.55), (0, .1, .35), .72, edge='#3b9cf0'); tile('右', (2.95, .5, .75), (0, -.08, -.3), .78, edge='#7b5cff'); tile('下', (2.1, -.6, -.75), (0, .1, -.2), .66, edge='#3bb273')
    for x, y, z, s in [(-3.2, 3, -2.6, 1.3), (.6, 4, -3, 1.7), (4.4, 2, -2.9, 1.2), (-6.5, 9, 3.8, 1.5), (2.4, 11, 4.2, 1.6), (-1.5, 1.8, -2.7, 1.0), (9, 8, -1.6, 1.8), (-9, 8, -2, 2.0)]: cloud((x, y, z), s)
    for i in range(16): star(mat('#ffd23f', .3, emit=.6), (rnd.uniform(-4.5, 4.5), rnd.uniform(1, 4), rnd.uniform(-1.6, 2.7)), rnd.uniform(.08, .17), .06, (1.57, rnd.uniform(0, 3), 0))
    camera((.1, -9.2, 1.0), (.1, 0, .95), 38, 6, (-.4, -1, .8))
if which == 'treasure':
    world('#3f9cf0', '#ffe6bd', 1.0); light('SUN', (-5, -5, 6), 3.8, '#ffeec6'); light('AREA', (5, -6, 3), 170, '#ffd9b0', 4)
    plane(tex2('#f6dc9e', '#e9c47c', 7, bump=.25), (0, 0, -.55), 26, 14); sea = plane(mat('#1fa9c9', .08, coat=1, bump=.35, bscale=5), (0, 50, -.62), 200, 88)
    for i in range(3): plane(mat('#ffffff', .8, emit=.3, alpha=.6 - i * .15), (0, 6.6 + i * .7, -.54 + .001 * i), 40, .22 - .04 * i)
    panda((-1.45, .25, 0), (0, 0, .28), 1.05, op=1, look=(.35, -.1), armL=(-.9, -.5, .35), armR=(.98, -.55, 1.4), shirt='#f08a3c', scarf='#e5484d', head=(0, 0, -.1))
    e = empty((-1.45, .25, 0), (0, 0, .28), 1.05); cyl(tex2('#c98d4e', '#a86f38', 12), (0, .0, 2.2), .92, .07, (.1, 0, 0), e, bevel=.03); ball(tex2('#c98d4e', '#a86f38', 12), (0, .04, 2.26), (.56, .54, .4), (.1, 0, 0), e); torus(mat('#7a3b22', .6), (0, .02, 2.3), .55, .06, (.1, 0, 0), e)
    gold = mat('#ffc62e', .22, metal=.85, coat=.5, emit=.12)
    k = empty((-.32, -.55, 1.72), (0, .5, .1), .62); torus(gold, (0, 0, .5), .24, .075, (1.57, 0, 0), k); cyl(gold, (0, 0, -.1), .06, .85, parent=k); box(gold, (.14, 0, -.42), (.24, .1, .1), parent=k, bevel=.03); box(gold, (.12, 0, -.24), (.18, .1, .09), parent=k, bevel=.03)
    ch = empty((1.65, .15, 0), (0, 0, -.28), 1.12); wood = tex2('#a5652f', '#7a4419', 5, 'wood', bump=.3)
    for x, y, sx, sy in [(0, -.55, 2.0, .12), (0, .55, 2.0, .12), (-.95, 0, .12, 1.2), (.95, 0, .12, 1.2)]: box(wood, (x, y, 0), (sx, sy, 1.0), parent=ch, bevel=.03)
    for x in (-.8, 0, .8): box(gold, (x, -.62, 0), (.16, .05, 1.04), parent=ch, bevel=.02)
    box(gold, (0, -.63, .47), (2.06, .06, .12), parent=ch, bevel=.02); box(gold, (0, -.68, .2), (.34, .08, .4), parent=ch, bevel=.05); ball(mat('#3a2413', .5), (0, -.73, .2), (.05, .02, .08), parent=ch)
    lid = empty((0, .6, .5), (-1.12, 0, 0), 1, ch); cyl(wood, (0, -.6, .02), .6, 2.0, (0, math.pi / 2, 0), lid); 
    for x in (-.8, 0, .8): cyl(gold, (x, -.6, .02), .63, .15, (0, math.pi / 2, 0), lid)
    box(mat('#5a2f12', .7), (0, 0, .28), (1.8, 1.0, .1), parent=ch)
    for i in range(110): a, r = rnd.uniform(0, 6.28), rnd.uniform(0, 1) ** .5; cyl(gold, (math.cos(a) * r * .84, math.sin(a) * r * .44, .42 + (1 - r) * .36 + rnd.uniform(-.03, .05)), .13, .035, (rnd.uniform(-.7, .7), rnd.uniform(-.7, .7), 0), ch, seg=24, bevel=.008)
    for i in range(16): cyl(gold, (1.65 + rnd.uniform(-1.7, 1.3), rnd.uniform(-1.5, -.8), -.5), .13, .035, (rnd.uniform(-.3, .3), rnd.uniform(-.3, .3), 0), seg=24, bevel=.008)
    for c, p in [('#ff3f6e', (-.35, -.3, .82)), ('#3fd0ff', (.4, -.25, .8)), ('#7dff8a', (.1, .1, .95)), ('#b56bff', (-.6, 0, .78))]: _o = ball(mat(c, .05, coat=1, emit=.25), p, (.15, .15, .13), parent=ch, seg=8, smooth=False)
    tile('宝', (1.55, .1, 2.3), (0, .08, -.25), .82, edge='#ffb02e', ink='#c0392b'); tile('山', (-3.7, 1.5, .1), (0, -.15, .4), .85, edge='#3bb273'); tile('水', (3.95, 1.9, .15), (0, .14, -.45), .9, edge='#3b9cf0'); tile('石', (-.05, 3.0, -.05), (0, .1, .1), .7, edge='#8a94a6')
    palm((-4.6, 2.6, -.6), 1.35, 0, .6); palm((5.2, 3.6, -.6), 1.5, math.pi, .8); palm((-6.8, 5, -.6), 1.3, .6, .7)
    for x, y, s in [(-3.0, -.2, .28), (3.6, -.2, .34), (3.95, .1, .22), (-4.3, .9, .4)]: ball(tex2('#a9a59c', '#87827a', 4, bump=.5), (x, y, -.5), (s, s * .8, s * .7))
    star(mat('#ff7f50', .7, bump=.4), (-2.7, -1.35, -.5), .24, .1, (0, 0, .3)); star(mat('#ff9ec4', .7, bump=.4), (.3, -1.7, -.5), .17, .08, (0, 0, .9))
    sh = empty((9.5, 34, -.2), (0, 0, .5), 1.6); box(tex2('#a5652f', '#7a4419', 5, 'wood'), (0, 0, .4), (4, 1.4, 1.1), parent=sh, bevel=.35); cyl(mat('#7a4419'), (0, 0, 2.6), .1, 4, parent=sh); box(mat('#fff5e0', .8), (0, -.1, 2.9), (2.6, .1, 2.0), (0, 0, 0), sh, bevel=.05); box(mat('#e5484d', .6), (.35, 0, 4.7), (.8, .05, .45), parent=sh)
    isl = ball(tex2('#5fb552', '#4a9a44', 2, bump=.6), (-13, 40, -1), (7, 4, 4.2)); 
    for x, y, z, s in [(-8, 34, 10, 1.9), (7, 36, 11.5, 2.2), (17, 34, 8, 1.6)]: cloud((x, y, z), s)
    camera((.3, -8.4, 1.75), (.25, 0, 1.15), 38, 6, (0, -.4, 1.1))
if which == 'world':
    world('#4aa6f2', '#ffe9d2', 1.05); light('SUN', (-5, -6, 7), 3.5, '#fff0cf'); light('AREA', (5, -6, 3), 160, '#ffd9ea', 4)
    plane(grass(1.4), (0, 20, -.55), 90, 50); 
    pts = [(.2, -6), (.4, -1), (-.6, 3), (.8, 7), (0, 12)]
    for i in range(34): u = i / 33 * 3.999; k = int(u); f = u - k; x = pts[k][0] * (1 - f) + pts[k + 1][0] * f; y = pts[k][1] * (1 - f) + pts[k + 1][1] * f; cyl(mat('#f3dfb4', .9), (x, y, -.56 + i * .0012), 1.25, .06, seg=24, bevel=.02)
    panda((-1.3, -.1, .35), (0, 0, .2), 1.05, op=1, armL=(-1.0, -.35, 1.5), armR=(1.0, -.35, 1.45), legL=(-.62, -.25, -.35), legR=(.5, -.55, -.2), shirt='#e5484d', scarf='#ffd23f', look=(.1, 0)); rabbit((1.35, .15, 0), (0, 0, -.22), 1.0, op=1, armL=(-.75, -.35, 1.3), armR=(.85, -.3, .55), dress='#7b8cff')
    # ferris wheel
    F = empty((4.9, 9, 3.2), (0, 0, -.25), 1.15); wm = mat('#ff6b81', .35, coat=.6)
    for y in (-.45, .45): torus(wm, (0, y, 0), 2.8, .1, (math.pi / 2, 0, 0), F); torus(mat('#ffffff', .4), (0, y, 0), 1.5, .06, (math.pi / 2, 0, 0), F)
    for i in range(10):
        a = i / 10 * math.tau; box(mat('#ffffff', .4), (math.cos(a) * 1.4, 0, math.sin(a) * 1.4), (2.8, .08, .1), (0, -a, 0), F, bevel=.02); p = (math.cos(a) * 2.8, 0, math.sin(a) * 2.8 - .35); c = ['#ffd23f', '#4ecdc4', '#7b5cff', '#ff9f43', '#54a0ff'][i % 5]; ball(mat(c, .3, coat=.8), p, (.42, .42, .3), parent=F); cyl(mat(c, .3, coat=.8), (p[0], 0, p[2] + .42), .42, .26, parent=F, r2=.05); 
    cyl(mat('#ffd23f', .3, coat=.8), (0, 0, 0), .4, 1.2, (math.pi / 2, 0, 0), F)
    for sx in (-1, 1): tube(mat('#ffffff', .4), [(0, 0, 0), (sx * 1.1, 0, -2.0), (sx * 1.9, 0, -3.6)], .13, F)
    # carousel tent
    C = empty((-5.0, 6.5, -.5), (0, 0, 0), 1.15); cyl(mat('#ffd9ea', .5), (0, 0, .15), 1.8, .3, parent=C); 
    for i in range(16): a0, a1 = i / 16 * math.tau, (i + 1) / 16 * math.tau; me = bpy.data.meshes.new('r'); me.from_pydata([(0, 0, 3.7), (math.cos(a0) * 2.1, math.sin(a0) * 2.1, 2.5), (math.cos(a1) * 2.1, math.sin(a1) * 2.1, 2.5), (math.cos(a1) * 2.1, math.sin(a1) * 2.1, 2.15), (math.cos(a0) * 2.1, math.sin(a0) * 2.1, 2.15)], [], [(0, 1, 2), (1, 4, 3, 2)]); o = bpy.data.objects.new('r', me); bpy.context.scene.collection.objects.link(o); o.data.materials.append(mat('#ff5d8f' if i % 2 else '#ffffff', .5)); o.parent = C
    for i in range(6): a = i / 6 * math.tau + .3; cyl(mat('#ffcf4a', .3, metal=.6), (math.cos(a) * 1.4, math.sin(a) * 1.4, 1.3), .06, 2.3, parent=C); ball(mat(['#ffffff', '#ffd23f', '#9be7ff'][i % 3], .4, coat=.6), (math.cos(a) * 1.4, math.sin(a) * 1.4, 1.1), (.42, .2, .26), parent=C); ball(mat(['#ffffff', '#ffd23f', '#9be7ff'][i % 3], .4, coat=.6), (math.cos(a) * 1.4 - .38, math.sin(a) * 1.4, 1.42), (.16, .13, .22), parent=C)
    ball(mat('#ffd23f', .3, coat=1), (0, 0, 3.8), .2, parent=C)
    # candy trees, house, blocks
    for x, y, c in [(-2.6, 7.5, '#ff6b9d'), (-7.4, 3.6, '#7bdff2'), (2.3, 11, '#b388ff'), (7.6, 5, '#ffd166')]: cyl(mat('#ffffff', .5), (x, y, .6), .09, 2.4); ball(mat(c, .25, coat=1), (x, y, 2.2), (.8, .3, .8)); torus(mat('#ffffff', .4), (x, y - .27, 2.2), .42, .07, (1.57, 0, 0))
    H = empty((.6, 14, -.5), (0, 0, -.2), 1.3); box(mat('#fff0d6', .6), (0, 0, 1), (2.6, 2, 2), parent=H); cyl(mat('#e5484d', .5), (0, 0, 2.7), 2.1, 1.5, (0, 0, .785), H, r2=.05, seg=4); box(mat('#8a5a3a', .6), (0, -1.02, .6), (.6, .08, 1.2), parent=H)
    for i, (x, y, ch, c) in enumerate([(-3.7, .9, '玩', '#ff9f43'), (3.6, 1.2, '跳', '#3bb273'), (3.25, 1.4, '乐', '#ff5d8f')]): tile(ch, (x, y, -.08 + (1.0 if i == 2 else 0)), (0, 0, [.35, -.3, -.15][i]), .92, edge=c)
    for x, z, y, c in [(-3.4, 3.3, 4, '#ff5d73'), (-2.7, 3.7, 4.4, '#ffd23f'), (2.3, 3.6, 4, '#7b5cff')]: ball(mat(c, .15, coat=1), (x, y, z), (.42, .42, .5)); tube(mat('#ffffff'), [(x, y, z - .5), (x + .1, y, z - 1), (x - .05, y, z - 1.6)], .012)
    for x, y, s in [(-9, 12, 1.8), (9.5, 14, 2), (-11, 20, 2.4), (12, 22, 2.4), (5, 24, 2.2), (-3, 24, 2.3)]: tree((x, y, -.5), s)
    for x, y, z, s in [(-9, 30, 11, 1.8), (3, 34, 13, 2.0), (14, 32, 10, 1.6)]: cloud((x, y, z), s)
    confetti((0, 1.5, 2.9), (4.4, 2, 1), 30); camera((.1, -8.8, 1.95), (.1, 0, 1.45), 36, 6, (0, -.5, 1.2))
if which == 'bubbles':
    world('#4aa6f2', '#fff0dc', 1.05); light('SUN', (-5, -6, 7), 3.5, '#fff0cf'); light('AREA', (5, -6, 3), 170, '#d9ecff', 4)
    plane(grass(1.4), (0, 20, -.55), 90, 50); panda((-1.5, 0, 0), (0, 0, .22), 1.05, op=.55, look=(.4, .4), armL=(-.75, -.6, .55), armR=(.62, -1.0, 1.12), shirt='#7b5cff', scarf='#ffd23f')
    w = empty((-.72, -1.02, 1.32), (0, .25, 0), .8); cyl(mat('#ff5d8f', .4, coat=.5), (0, 0, -.25), .045, .6, parent=w); torus(mat('#ffd23f', .3, coat=.8), (0, 0, .3), .24, .045, (1.57, 0, .3), w)
    for x, y, z, r, ch, c in [(1.35, .1, 1.35, .82, '花', '#ff5d8f'), (3.1, .8, 2.1, .72, '鸟', '#2b8fe0'), (2.75, -.3, .35, .55, '鱼', '#1fa98a'), (.35, 1.5, 2.75, .55, '月', '#c98a00'), (-3.5, 1.2, 2.2, .66, '日', '#e5484d'), (-3.6, .2, .55, .5, '草', '#3f9a45')]:
        b = ball(mat('#e4f4ff', .02, trans=1, coat=1), (x, y, z), r, seg=48); b.data.materials[0].node_tree.nodes['Principled BSDF'].inputs['IOR'].default_value = 1.03; text(ch, mat(c, .4, emit=.55), (x, y - r * .3, z), r * 1.05, depth=.06); ball(mat('#ffffff', .2, emit=1.2), (x - r * .45, y - r * .72, z + r * .5), (r * .16, r * .05, r * .1), (0, -.6, 0))
    for i in range(22): x, y, z, r = rnd.uniform(-4.6, 4.6), rnd.uniform(.5, 4), rnd.uniform(.2, 3.8), rnd.uniform(.06, .22); b = ball(mat('#d9f0ff', .02, trans=1, coat=1), (x, y, z), r, seg=24)
    for x, y, s in [(-7, 10, 1.7), (7, 11, 1.8), (-11, 18, 2.2), (11, 19, 2.3), (1, 24, 2.4)]: tree((x, y, -.5), s)
    for i in range(26): x, y = rnd.uniform(-6, 6), rnd.uniform(.8, 7); e = empty((x, y, -.5), (0, 0, 0), rnd.uniform(.5, .9)); [ball(mat(c, .6), (math.cos(a / 5 * 6.28) * .16, math.sin(a / 5 * 6.28) * .16, .4), (.12, .12, .06), parent=e, seg=12) for c in [rnd.choice(['#ff8fb8', '#ffd166', '#ffffff'])] for a in range(5)]; ball(mat('#ffb02e'), (0, 0, .43), .08, parent=e, seg=12); cyl(mat('#4a9a52'), (0, 0, .2), .02, .4, parent=e)
    for x, y, z, s in [(-9, 30, 11, 1.8), (4, 34, 12, 2.0), (14, 32, 9, 1.6)]: cloud((x, y, z), s)
    camera((.1, -8.8, 1.95), (.1, 0, 1.45), 36, 6, (0, -.5, 1.2))
if which == 'jump':
    world('#3f9cf0', '#ffe6cf', 1.05); light('SUN', (-5, -6, 7), 3.6, '#fff0cf'); light('AREA', (5, -6, 3), 160, '#d9ecff', 4)
    def blk(x, y, z, c, ch=None, s=1.3): e = empty((x, y, z), (0, 0, 0), s); box(tex2('#b87a45', '#9a6236', 4, bump=.4), (0, 0, -.12), (1, 1, .8), parent=e, bevel=.07); box(mat(c, .5, coat=.2, bump=.1), (0, 0, .36), (1.06, 1.06, .26), parent=e, bevel=.09); ch and text(ch, mat('#fff8e6', .4, emit=.2), (0, -.53, -.12), .46, parent=e, depth=.03)
    blk(-3.6, .3, -.5, '#6cc94e', '大'); blk(-3.6, 1.65, -.5, '#6cc94e'); blk(1.2, .2, .15, '#ff9f43', '小'); blk(3.0, .6, .95, '#7b8cff', '山'); blk(4.7, 1.2, 1.7, '#ff6b9d', '火'); blk(-5.1, 1.0, -.1, '#6cc94e')
    panda((-1.2, -.1, .75), (0, .12, .38), 1.0, op=1, armL=(-1.0, -.35, 1.4), armR=(.95, -.5, 1.5), legL=(-.6, .1, -.4), legR=(.45, -.75, -.15), shirt='#2f7de1', scarf='#ffd23f', look=(.4, 0))
    for x, z in [(-.6, 3.0), (.35, 3.1), (1.3, 2.75)]: star(mat('#ffc62e', .25, metal=.5, emit=.35, coat=.6), (x + .6, .4, z + .15), .27, .12, (1.57, .2, 0))
    for i in range(4): ball(mat('#ffffff', .9, alpha=.75, emit=.3), (-2.75 + i * .22, -.1, .35 + i * .06), .2 - i * .03, seg=16)
    plane(mat('#2aa5e0', .1, coat=1, bump=.3, bscale=6), (0, 40, -1.6), 200, 90)
    for x, y, z, s in [(-6, 9, -1.2, 2.2), (6.5, 11, -1.2, 2.6), (1.5, 16, -1.2, 2.6)]: ball(grass(1.5), (x, y, z - .6), (2.6 * s * .6, 2, 1.3)); tree((x, y, z + .4), .9 * s * .6)
    for x, y, z, s in [(-8, 24, 8, 1.8), (4, 28, 9.5, 2.0), (12, 26, 6, 1.6), (-3, 26, 4, 1.3)]: cloud((x, y, z), s)
    fl = empty((4.9, 1.2, 2.35), (0, 0, 0), 1); cyl(mat('#ffffff'), (0, 0, .7), .04, 1.6, parent=fl); box(mat('#e5484d', .5), (.36, 0, 1.25), (.7, .05, .45), parent=fl, bevel=.02)
    camera((.1, -8.6, 1.95), (.15, 0, 1.45), 36, 6, (0, -.4, 1.5))
if which == 'memory':
    world('#ffdca8', '#fff3dd', .9); light('SUN', (-5, -6, 7), 3.0, '#ffedc8'); light('AREA', (5, -5, 4), 180, '#ffe2ef', 4)
    plane(tex2('#d99a5b', '#c5824a', 2.5, 'wood'), (0, 4, -.55), 40, 24); box(mat('#ffeccb', .8), (0, 9, 4), (40, .3, 12), bevel=0); torus(mat('#ff9f7a', .9, bump=.3, bscale=60), (0, 1.2, -.54), 3.6, .12); cyl(mat('#ffd6b8', .95, sheen=.6, bump=.3, bscale=70), (0, 1.2, -.54), 3.5, .05)
    panda((-.1, 1.3, -.05), (0, 0, 0), 1.05, op=.9, look=(.1, -.3), armL=(-.95, -.65, .75), armR=(.95, -.65, .75), legL=(-.65, -.85, -.3), legR=(.65, -.85, -.3), shirt='#3bb273', scarf='#ff9f43', head=(.08, 0, 0))
    def card(loc, rot, face, c, s=1): e = empty(loc, rot, s); box(mat(c, .35, coat=.5), (0, 0, 0), (1.15, .1, 1.5), parent=e, bevel=.045); box(mat('#fffaf0', .5), (0, -.045, 0), (.98, .06, 1.33), parent=e, bevel=.02); face(e)
    T = lambda ch, c: (lambda e: text(ch, mat(c, .4), (0, -.09, 0), .62, parent=e, depth=.015)); star_ = lambda e: star(mat('#ffc62e', .3, emit=.2, coat=.6), (0, -.1, 0), .36, .06, parent=e)
    def moon(e): torus(mat('#ffc62e', .3, coat=.6), (0, -.1, 0), .24, .1, (1.57, 0, 0), e)
    card((-1.28, .3, .98), (.1, -.14, .22), T('果', '#e5484d'), '#ff5d8f'); card((1.28, .3, .98), (.1, .14, -.22), lambda e: apple((0, -.16, -.12), .27, e), '#ff5d8f')
    for x, y, c, f, rz in [(-3.3, .9, '#3b9cf0', T('鱼', '#2b6fc0'), .3), (3.3, .9, '#3bb273', T('树', '#2f8a4a'), -.3), (-2.9, 2.6, '#ffb02e', star_, .2), (3.0, 2.7, '#7b5cff', T('星', '#7b3fe4'), -.2)]: card((x, y, .3 + (y > 2) * .1), (-.12, 0, rz), f, c, 1.05)
    for x, y, c, rz in [(-1.7, -1.3, '#3b9cf0', .5), (.0, -1.5, '#ff5d8f', -.1), (1.75, -1.2, '#3bb273', -.6)]: e = empty((x, y, -.47), (-1.5708, 0, rz), .8); box(mat(c, .35, coat=.5), (0, 0, 0), (1.15, .1, 1.5), parent=e, bevel=.045); star(mat('#fff3c4', .5), (0, .0, 0), .3, .16, (1.57, 0, 0), e)
    for i in range(5): x = -6 + i * 3; box(mat('#fff8ea', .6), (x, 8.7, 4.2), (1.8, .1, 1.8), bevel=.08); [apple, star, tree, orange, melon][0]((x, 8.5, 4), .4) if i % 2 == 0 else star(mat('#ffd23f', .4), (x, 8.6, 4.2), .5, .1)
    camera((0, -8.3, 2.5), (0, .3, 1.0), 36, 6, (0, .2, 1.1))
render(out)
