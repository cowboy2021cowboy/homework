"""Backgrounds and character sprites for the supermarket cartoon. python film.py bg:<name>|sp:<set> outdir [samples]"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); os.environ.setdefault('CJK_FONT', '/usr/share/fonts/opentype/noto/NotoSansCJK-Black.ttc'); import lib; from lib import *
job, out = sys.argv[1:3]; N = int(sys.argv[3]) if len(sys.argv) > 3 else 40; Q = float(os.environ.get('Q', 1)); kind, name = job.split(':'); rnd = random.Random(7)
def shelf(x, y, rows, w=3.4, col='#c98a4e', sign=None, sc='#3bb273', back='#8a5a35'):
    e = empty((x, y, -.55)); wd = tex2(col, '#b5763c', 4, 'wood', bump=.2); H = .55 + len(rows) * .95; box(mat(back, .8), (0, .42, H / 2), (w, .1, H), parent=e)
    for sx in (-1, 1): box(wd, (sx * w / 2, 0, H / 2), (.14, 1.0, H), parent=e, bevel=.04)
    for i, f in enumerate(rows): z = .45 + i * .95; box(wd, (0, -.05, z), (w, 1.05, .1), (-.0, 0, 0), e, bevel=.03); box(mat(sc, .5, coat=.3), (0, -.6, z), (w, .06, .2), parent=e, bevel=.02); f(e, z + .05, w)
    if sign: box(mat(sc, .4, coat=.6), (0, -.1, H + .35), (w * .8, .25, .75), parent=e, bevel=.12); text(sign, mat('#fffbe8', .4, emit=.3), (0, -.26, H + .35), .55, parent=e, depth=.03)
def row(fn, step, r, two=True):
    def f(e, z, w):
        n = int((w - .3) / step)
        for k in range(n):
            for j in ((0, 1) if two else (0,)): fn((-(n - 1) / 2 * step + k * step + rnd.uniform(-.02, .02), -.32 + j * .42, z + r), e)
    return f
def lamps(y=2):
    for x in (-4, 0, 4): cyl(mat('#ffffff', .4), (x, y, 5.6), .06, 1.4); cyl(mat('#ffd166', .4, coat=.5), (x, y, 4.85), .55, .4, r2=.12); ball(mat('#fff6d8', .4, emit=5), (x, y, 4.68), .2, seg=16)
def shopshell(wall='#fff0cf', stripe='#ffdf9e'):
    world('#fff3df', '#fff3df', .85); light('SUN', (-4, -7, 8), 2.4, '#fff0d2'); light('AREA', (0, -5, 5.5), 260, '#fff4e0', 7); plane(tex2('#f7ead2', '#ecd9b8', 1.1, 'check', .25, 0), (0, 2, -.55), 40, 24); box(mat(wall, .8), (0, 7, 4), (40, .3, 12), bevel=0)
    for i in range(20): box(mat(stripe, .8), (-14 + i * 1.5, 6.83, 4), (.7, .04, 12), bevel=0)
    lamps()
if kind == 'bg':
    cover = name.endswith('+'); name = name.rstrip('+'); reset(1000 if cover else int(1280 * Q), 526 if cover else int(720 * Q), N)
    if name == 'home' or name == 'dinner':
        ev = name == 'dinner'; world('#ffd9a0' if ev else '#cfe8ff', '#fff0d8', .55 if ev else .85); light('SUN', (5 if ev else -5, -4, 6), 2.2 if ev else 3.0, '#ffc98a' if ev else '#fff0cf'); light('AREA', (0, -5, 5), 230 if ev else 200, '#ffe2b8', 6)
        plane(tex2('#d99a5b', '#c5824a', 2.5, 'wood'), (0, 2, -.55), 40, 24); box(mat('#ffe9c4' if not ev else '#ffdcae', .85), (0, 5, 4), (40, .3, 12), bevel=0)
        for i in range(24): box(mat('#fff6e2', .7), (-12 + i, 4.82, .5), (.9, .06, 2.0), bevel=.03)
        g = '#6fae5c'; wd = tex2('#e8c08a', '#d6a566', 4, 'wood')
        box(mat(g, .5, coat=.3), (2.2, 4.2, .45), (7, 1.1, 2), bevel=.06); box(wd, (2.2, 4.1, 1.5), (7.3, 1.3, .14), bevel=.04)
        for i in range(5): box(mat('#7fc06a', .5, coat=.3), (-.7 + i * 1.45, 3.62, .5), (1.25, .06, 1.5), bevel=.05); ball(mat('#ffcf4a', .3, metal=.7), (-.25 + i * 1.45, 3.55, .7), .07)
        box(mat(g, .5, coat=.3), (4.6, 4.4, 4.7), (3, .8, 1.7), bevel=.06); [box(mat('#7fc06a', .5, coat=.3), (3.9 + i * 1.4, 3.97, 4.7), (1.25, .06, 1.45), bevel=.05) for i in range(2)]
        box(mat('#ffffff', .5), (.6, 4.78, 3.9), (3.4, .12, 2.6), bevel=.08); box(mat('#8fd0ff' if not ev else '#ff9f6b', .4, emit=1.0), (.6, 4.7, 3.9), (3.0, .06, 2.2), bevel=.02); ball(mat('#fff3b0', .4, emit=3), (1.4, 4.66, 4.3 if not ev else 3.4), (.33, .03, .33)); box(mat('#ffffff', .5), (.6, 4.62, 3.9), (.1, .08, 2.3)); box(mat('#ffffff', .5), (.6, 4.62, 3.9), (3.1, .08, .1))
        for sx in (-1, 1): box(mat('#ff8f7a', .8, sheen=.5), (.6 + sx * 1.95, 4.55, 3.9), (.7, .12, 2.9), bevel=.05)
        for x, c in ((-.6, '#e5484d'), (.1, '#3b9cf0'), (3.3, '#ffb02e')): cyl(mat(c, .3, coat=.8), (x, 4.1, 1.85), .26, .55, bevel=.08)
        cyl(mat('#ff8a3d', .3, coat=.8), (4.6, 4.0, 1.85), .5, .5, bevel=.08); box(mat('#2b2f38', .5), (4.6, 4, 1.6), (1.4, 1, .06)); broccoli((1.9, 4, 1.95), .35); apple((2.5, 3.9, 1.75), .17)
        fr = empty((-4.4, 4.0, 1.55)); box(mat('#9fd8ef', .3, coat=.8), (0, 0, 0), (2.0, 1.4, 4.2), parent=fr, bevel=.22); box(mat('#7fc0dd', .4), (0, -.72, .55), (1.9, .03, .06), parent=fr); [box(mat('#ffffff', .3, metal=.6), (.75, -.78, z), (.09, .1, .7), parent=fr, bevel=.04) for z in (1.1, 0)]; [star(mat(c, .5), (x, -.72, z), .13, .05, parent=fr) for x, z, c in ((-.4, 1.4, '#ffd23f'), (-.1, 1.0, '#ff5d8f'), (-.5, .9, '#3bb273'))]
        cyl(mat('#ffb9a0', .95, sheen=.6, bump=.3, bscale=70), (0, 1.0, -.54), 4.2, .04)
        if ev:
            cyl(wd, (0, -.4, .28), 2.0, .14, bevel=.05); cyl(wd, (0, -.4, -.15), .22, .8); 
            for x in (-1.1, 0, 1.1): cyl(mat('#e9f6ff', .05, trans=.6, coat=1), (x, -.75, .66), .19, .6, r2=.24); cyl(mat('#fff3c2', .4), (x, -.75, .62), .17, .46, r2=.21); tube(mat('#ff5d8f', .4), [(x, -.75, .5), (x + .06, -.75, 1.0), (x + .22, -.75, 1.16)], .025)
            banana((-.5, -.05, .55), .2, (0, 0, 1.2), n=2); apple((.6, -.05, .52), .17)
    if name == 'street':
        world('#4aa6f2', '#ffecd2', 1.05); light('SUN', (-5, -6, 7), 3.5, '#fff0cf'); light('AREA', (5, -6, 3), 160, '#d9ecff', 4); plane(tex2('#86d15a', '#5db348', 1.3, bump=.35, rough=.9), (0, 20, -.62), 90, 50); box(tex2('#e9dcc4', '#d9c8a8', 3, bump=.2), (0, -.4, -.6), (40, 3.4, .12), bevel=0); box(tex2('#5a606e', '#6b7282', 14, bump=.2), (0, -4.2, -.62), (40, 4, .08), bevel=0)
        for i in range(27): box(mat('#ffffff' if i % 2 else '#ffd23f', .6), (-13 + i, -2.15, -.55), (.96, .16, .14), bevel=.03)
        sm = empty((3.4, 6, -.6), (0, 0, -.12), 1.05); box(mat('#fff0d2', .7), (0, 0, 1.9), (7.4, 3, 3.8), parent=sm, bevel=.08); box(mat('#3bb273', .4, coat=.6), (0, -1.4, 4.1), (7.8, .5, 1.2), parent=sm, bevel=.15); text('熊猫超市', mat('#fffbe8', .4, emit=.4), (0, -1.68, 4.1), .82, parent=sm, depth=.04)
        for i in range(12): box(mat('#e5484d' if i % 2 else '#ffffff', .6), (-3.4 + i * .62, -1.9, 3.05), (.62, 1.1, .1), (.35, 0, 0), sm, bevel=.03)
        for x in (-2.4, 2.4): box(mat('#bfe8ff', .1, coat=1, emit=.25), (x, -1.5, 1.6), (1.9, .06, 1.7), parent=sm, bevel=.03); [apple((x - .6 + k * .4, -1.75, .9), .16, sm) for k in range(4)]; box(tex2('#c98a4e', '#b5763c', 4, 'wood'), (x, -1.8, .55), (1.9, .5, .5), parent=sm, bevel=.03)
        box(mat('#8fd3ef', .1, coat=1, emit=.2), (0, -1.5, 1.3), (1.5, .06, 2.5), parent=sm, bevel=.03); box(mat('#ffffff', .4), (0, -1.55, 1.3), (.07, .06, 2.5), parent=sm)
        for x, y, s, c in [(-6.5, 5, 1.5, '#4fae45'), (-3.6, 8, 1.7, '#ff9ec4'), (-10, 9, 2.0, '#6cc04c'), (9.6, 8, 1.8, '#4fae45'), (-1.5, 13, 2.2, '#6cc04c')]: tree((x, y, -.6), s, c)
        h = empty((-7.8, 8.5, -.6), (0, 0, .25), 1.2); box(mat('#ffd9b8', .7), (0, 0, 1.3), (3, 2.4, 2.6), parent=h, bevel=.05); cyl(mat('#5a8fe0', .5), (0, 0, 3.3), 2.5, 1.6, (0, 0, .785), h, r2=.05, seg=4)
        tl = empty((-2.2, -1.6, -.55)); cyl(mat('#3a4150', .4), (0, 0, 1.6), .09, 3.4, parent=tl); box(mat('#2b2f38', .4, coat=.5), (0, -.02, 3.6), (.62, .4, 1.6), parent=tl, bevel=.12); [ball(mat(c, .3, emit=em), (0, -.2, z), (.2, .1, .2), parent=tl) for c, z, em in (('#7a1f1f', 4.1, .1), ('#7a6420', 3.6, .1), ('#35e06a', 3.1, 3))]
        for i in range(7): box(mat('#ffffff', .7), (-4.6 + i * .62, -4.2, -.57), (.36, 3.6, .02), bevel=0)
        for x, y, z, s in [(-9, 30, 12, 1.8), (2, 34, 14, 2.0), (14, 32, 11, 1.6)]: cloud((x, y, z), s)
    A = lambda p, e: apple(p, .19, e); O = lambda p, e: orange(p, .21, e); B = lambda p, e: banana((p[0], p[1], p[2] + .06), .3, (0, 0, .2), e, 3); ME = lambda p, e: melon(p, .4, e); G = lambda p, e: apple(p, .19, e, '#8fd04a')
    MK = lambda p, e: milk(p, .3, e); BR = lambda p, e: bread(p, .3, e); JU = lambda p, e: cyl(mat(rnd.choice(['#ff9326', '#e5484d', '#8a4be0']), .2, coat=.8), p, .16, .55, parent=e, bevel=.06); CA = lambda p, e: carrot(p, .3, (1.2, 0, 0), e); BC = lambda p, e: broccoli(p, .34, e)
    if name == 'fruit':
        shopshell(); shelf(-4.7, 4.4, [row(ME, .95, .4, False), row(O, .44, .21), row(G, .42, .17)], 3.9, sign='橙子', sc='#ff9326'); shelf(.1, 4.6, [row(A, .42, .17), row(A, .42, .17), row(A, .42, .17)], 4.4, sign='苹果', sc='#e5484d'); shelf(4.9, 4.4, [row(B, .78, .16, False), row(B, .78, .16, False), row(B, .78, .16, False)], 4.0, sign='香蕉', sc='#e0a800')
        for x in (-7.6, 7.7): shelf(x, 2.8, [row(CA, .4, .15), row(BC, .6, .3)], 2.0, sc='#3bb273')
    if name == 'dairy':
        shopshell('#eaf6ff', '#d3ebfb'); fr = empty((1.6, 4.6, -.55)); box(mat('#5f9fd0', .3, coat=.8), (0, .1, 2.2), (5.4, 1.4, 4.4), parent=fr, bevel=.15); box(mat('#7fb9dc', .6, emit=.12), (0, -.5, 2.15), (5.0, .3, 3.7), parent=fr, bevel=.05)
        for z in (.55, 1.7, 2.85): box(mat('#ffffff', .3), (0, -.75, z), (5, .8, .08), parent=fr, bevel=.02); [milk((-2.1 + k * .6, -.85, z + .3), .3, fr) if z != 1.7 else JU((-2.1 + k * .47, -.85, z + .33), fr) for k in range(8 if z != 1.7 else 10)]
        box(mat('#3b9cf0', .4, coat=.6), (0, -.6, 4.85), (4, .3, .85), parent=fr, bevel=.14); text('牛奶', mat('#ffffff', .4, emit=.3), (0, -.79, 4.85), .62, parent=fr, depth=.03)
        shelf(-4.4, 4.4, [row(BR, .95, .22), row(BR, .95, .22), row(BR, .95, .22)], 4.0, sign='面包', sc='#c97a2a'); shelf(7.2, 3.6, [row(JU, .42, .28), row(A, .42, .17)], 2.4, sc='#8a4be0')
    if name == 'checkout':
        shopshell('#ffe9ef', '#ffd9e4'); cn = empty((1.4, 1.5, -.55)); box(mat('#e5484d', .4, coat=.5), (0, 0, .75), (5.4, 1.3, 1.5), parent=cn, bevel=.12); box(mat('#fff6e2', .3, coat=.5), (0, 0, 1.55), (5.7, 1.5, .14), parent=cn, bevel=.05); box(mat('#2b2f38', .6), (-1.2, -.1, 1.64), (2.7, 1.0, .06), parent=cn, bevel=.02)
        for i in range(3): star(mat('#ffd23f', .4, coat=.6), (-1.8 + i * 1.8, -.68, .75), .3, .08, parent=cn)
        rg = empty((1.85, .1, 1.62), (0, 0, .1), 1, cn); box(mat('#4a5568', .4, coat=.5), (0, 0, .25), (.95, .7, .5), parent=rg, bevel=.08); box(mat('#2b2f38', .3), (0, .1, .78), (.85, .1, .6), (-.25, 0, 0), rg, bevel=.04); box(mat('#9cf0b4', .3, emit=1.0), (0, .03, .78), (.7, .06, .44), (-.25, 0, 0), rg, bevel=.02); text('20', mat('#14532d', .5), (0, -.02, .78), .3, (math.pi / 2 - .25, 0, 0), rg, .01)
        box(mat('#3bb273', .4, coat=.6), (1.4, 5.6, 5.1), (4.4, .3, 1.0), bevel=.15); text('收银台', mat('#fffbe8', .4, emit=.4), (1.4, 5.42, 5.1), .72, depth=.03); shelf(-5.4, 4.6, [row(JU, .42, .28), row(O, .44, .21), row(BR, .95, .22)], 3.4, sc='#ff9326'); shelf(6.9, 4.6, [row(A, .42, .17), row(MK, .62, .3, False), row(O, .44, .21)], 3.0, sc='#3b9cf0')
        for i, c in enumerate(['#ff5d73', '#ffd23f', '#4ecdc4']): ball(mat(c, .15, coat=1), (-2.4 + i * .5, 5.6, 4.6 + (i % 2) * .5), (.33, .33, .4)); tube(mat('#ffffff'), [(-2.4 + i * .5, 5.6, 4.2 + (i % 2) * .5), (-1.9, 5.6, 2.6)], .012)
    if cover and name == 'fruit':
        c = empty((.35, -1.5, .0), (0, 0, .22), .95); cart((0, 0, 0), (0, 0, 0), 1, c); [apple((-.3 + i * .32, -.1 + (i % 2) * .3, 1.0 + (i % 2) * .12), .22, c) for i in range(4)]; banana((.45, .1, 1.35), .34, (0, .2, 1.2), c, 3); milk((-.45, .15, 1.2), .3, c)
        panda((-1.55, -1.55, 0), (0, 0, .42), .92, op=1, shirt='#ffc531', scarf='#3bb273', armL=(-.55, -.95, .95), armR=(.75, -.85, .95), look=(.2, 0)); rabbit((2.35, -1.3, 0), (0, 0, -.3), .92, op=1, dress='#ff7fa8', armL=(-.75, -.35, 1.35), armR=(.8, -.3, .5)); camera((.35, -9.8, 1.9), (.3, 0, 1.3), 40, 7, (0, -1.5, 1)); render(f'{out}/film.png')
    elif cover:
        panda((-1.5, -1.6, 0), (0, 0, .35), .95, op=1, shirt='#ffc531', scarf='#3bb273', armR=(1.0, -.7, 1.1), look=(.4, .1)); k = empty((-.3, -2.35, 1.12), (0, .12, .1), .42); box(mat('#f0b27a', .6), (0, 0, 0), (1.9, .06, .95), parent=k, bevel=.02); text('20元', mat('#7a3b12', .5), (0, -.05, 0), .42, parent=k, depth=.01)
        panda((1.2, 2.75, .2), (0, 0, -.2), 1.05, op=.9, base='#b9793f', dark='#8a5527', patch=False, muzzle='#f0d2a4', shirt='#3b9cf0', apron='#ffffff', armL=(-.95, -.7, .95)); e = empty((-.05, 1.0, 1.02)); apple((0, 0, .18), .2, e); apple((.42, -.1, .18), .2, e); banana((.95, 0, .2), .3, (0, .1, 1.3), e, 3); milk((-.5, 0, .3), .3, e)
        camera((.1, -9.6, 2.0), (.1, 0, 1.45), 40, 8, (0, -.8, 1)); render(f'{out}/market.png')
    else: camera((0, -9.6, 2.1), (0, 0, 1.75), 37, 9, (0, 2.0, 1)); render(f'{out}/bg-{name}.png')
else:
    W0, H0 = (480, 560) if name not in ('props',) else (420, 420)
    def stage(w=W0, h=H0, lens=92, cam=((0, -10, 1.5), (0, 0, 1.0))):
        reset(int(w * Q), int(h * Q), N, True); world('#cfe3f5', '#fff3df', .95); light('SUN', (-4, -6, 7), 2.9, '#fff0d2'); light('AREA', (4, -5, 3), 130, '#fff0e0', 4); camera(*cam, lens)
    PN = dict(shirt='#ffc531', scarf='#3bb273'); RB = dict(dress='#ff7fa8'); BE = dict(base='#b9793f', dark='#8a5527', patch=False, muzzle='#f0d2a4', shirt='#3b9cf0', apron='#ffffff'); MA = dict(shirt='#ff9db0', skirt='#ff9db0', apron='#fff8ea', bow='#e5484d')
    P = lambda **k: panda(**{**PN, **k}); R_ = lambda **k: rabbit(**{**RB, **k}); BEAR = lambda **k: panda(**{**BE, **k}); MOM = lambda **k: panda(**{**MA, **k})
    who = {'panda': (P, 'p', .3), 'rabbit': (R_, 'r', .3), 'bear': (BEAR, 'b', -.25), 'mom': (MOM, 'm', -.3)}
    if name in who:
        f, k, yaw = who[name]; small = name == 'rabbit'
        def go(tag, **a): stage(lens=82, cam=((0, -10, 1.5), (0, 0, 1.12))) if small else stage(); a.setdefault('rot', (0, 0, yaw)); f(**a); render(f'{out}/{k}-{tag}.png')
        dn = dict(armL=(-.85, -.4, .35), armR=(.85, -.4, .35))
        for tag, op, lid in (('idle', 0, 0), ('talk1', .45, 0), ('talk2', .95, 0), ('blink', 0, 1)): go(tag, op=op, lid=lid, **dn)
        if name in ('panda', 'rabbit'):
            for tag, op in (('point1', .4), ('point2', .95)): go(tag, op=op, armL=(-.85, -.4, .35), armR=(1.05, -.6, 1.15), look=(.4, .1))
            go('cheer', op=1, armL=(-.95, -.35, 1.45), armR=(.95, -.35, 1.45), loc=(0, 0, .12))
            for i in range(8):
                a = i / 8 * math.tau; s, c = math.sin(a), math.cos(a); lx = .3 if name == 'panda' else .24; ax = .72 if name == 'panda' else .6
                go(f'walk{i}', op=.35, rot=(0, 0, 1.02), loc=(0, 0, abs(s) * .07), legL=(-lx, -.05 - .42 * s, -.42 + max(0, c) * .16), legR=(lx, -.05 + .42 * s, -.42 + max(0, -c) * .16), armL=(-ax, -.15 + .42 * s, .32), armR=(ax, -.15 - .42 * s, .32), head=(0, .03 * s, 0))
    if name == 'props':
        C = ((0, -6, .3), (0, 0, 0))
        for tag, fn in (('apple', lambda: apple((0, 0, -.1), .5)), ('banana', lambda: banana((0, 0, 0), .5, (0, .3, 1.35), n=1)), ('milk', lambda: milk((0, 0, -.1), .62)), ('money', lambda: [box(mat('#f0b27a', .6), (0, 0, 0), (1.7, .04, .85), (0, .15, .15), bevel=.02), text('20元', mat('#8a4b1e', .5), (0, -.05, 0), .36, (1.57, .15, .15), depth=.01)])): stage(300, 300, 60, C); fn(); render(f'{out}/{tag}.png')
        stage(560, 480, 62, ((0, -9, 1.6), (-.1, 0, .72))); cart((0, 0, 0), (0, 0, -.12), 1); render(f'{out}/cart.png')
