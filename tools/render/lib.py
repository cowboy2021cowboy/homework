"""Small Blender (bpy, Cycles CPU) toolkit for the app's own 3D pictures: soft furry characters and toy-like props, all built from code.
pip install bpy  ->  python covers.py kart out.png"""
import bpy, math, random, sys, os
from mathutils import Vector, Euler, Matrix
S = None
FUR = True
def reset(w=1152, h=606, samples=48, transparent=False):
    global S
    bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; _m.clear()
    r = S.render; r.engine = 'CYCLES'; r.resolution_x = w; r.resolution_y = h; r.film_transparent = transparent
    c = S.cycles; c.device = 'CPU'; c.samples = samples; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.use_adaptive_sampling = True; c.adaptive_threshold = .03
    c.max_bounces = 5; c.diffuse_bounces = 3; c.glossy_bounces = 2; c.transmission_bounces = 4; c.transparent_max_bounces = 6; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 4
    r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA' if transparent else 'RGB'
    S.view_settings.view_transform = 'Standard'; S.view_settings.look = 'None'; S.view_settings.exposure = 0
    return S
_m = {}
def srgb(h):
    h = h.lstrip('#'); f = lambda v: v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4
    return tuple(f(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4)) + (1,)
def mat(col, rough=.45, emit=0, metal=0, coat=0, sheen=0, alpha=1, sss=0, trans=0, bump=0, bscale=20):
    k = (col, rough, emit, metal, coat, sheen, alpha, sss, trans, bump, bscale)
    if k in _m: return _m[k]
    m = bpy.data.materials.new('m'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; I = b.inputs
    I['Base Color'].default_value = srgb(col); I['Roughness'].default_value = rough; I['Metallic'].default_value = metal
    I['Coat Weight'].default_value = coat; I['Coat Roughness'].default_value = .08; I['Sheen Weight'].default_value = sheen; I['Alpha'].default_value = alpha
    I['Transmission Weight'].default_value = trans; I['Subsurface Weight'].default_value = sss; I['Subsurface Radius'].default_value = (.12, .05, .03)
    if emit: I['Emission Color'].default_value = srgb(col); I['Emission Strength'].default_value = emit
    if bump:
        n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = bscale; n.inputs['Detail'].default_value = 4; bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; nt.links.new(n.outputs[0], bp.inputs['Height']); nt.links.new(bp.outputs[0], I['Normal'])
    _m[k] = m; return m
def tex2(c1, c2, scale=6, kind='noise', rough=.7, bump=.15, ratio=.5):
    """two-colour procedural material (grass, wood, sand, bricks)"""
    k = (c1, c2, scale, kind, rough, bump, ratio)
    if k in _m: return _m[k]
    m = bpy.data.materials.new('t'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = rough
    co = nt.nodes.new('ShaderNodeTexCoord'); r = nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color = srgb(c1); r.color_ramp.elements[1].color = srgb(c2)
    if kind == 'wood':
        mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1, 9, 9); n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = 6; n.inputs['Distortion'].default_value = .6; nt.links.new(co.outputs['Object'], mp.inputs[0]); nt.links.new(mp.outputs[0], n.inputs[0]); r.color_ramp.elements[0].position = .35; r.color_ramp.elements[1].position = .65; out = n.outputs[0]
    elif kind == 'check':
        n = nt.nodes.new('ShaderNodeTexChecker'); n.inputs['Scale'].default_value = scale; nt.links.new(co.outputs['Object'], n.inputs[0]); out = n.outputs[1]
    elif kind == 'brick':
        n = nt.nodes.new('ShaderNodeTexBrick'); n.inputs['Scale'].default_value = scale; n.inputs['Color1'].default_value = srgb(c1); n.inputs['Color2'].default_value = srgb(c1); n.inputs['Mortar'].default_value = srgb(c2); n.inputs['Mortar Size'].default_value = .012; mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value = (math.pi / 2, 0, 0); nt.links.new(co.outputs['Object'], mp.inputs[0]); nt.links.new(mp.outputs[0], n.inputs[0]); nt.links.new(n.outputs[0], b.inputs['Base Color']); _m[k] = m; return m
    else:
        n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = 5; nt.links.new(co.outputs['Object'], n.inputs[0]); r.color_ramp.elements[0].position = ratio - .13; r.color_ramp.elements[1].position = ratio + .13; out = n.outputs[0]
    nt.links.new(out, r.inputs[0]); nt.links.new(r.outputs[0], b.inputs['Base Color'])
    if bump: bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; nt.links.new(out, bp.inputs['Height']); nt.links.new(bp.outputs[0], b.inputs['Normal'])
    _m[k] = m; return m
M = lambda m, **k: m if not isinstance(m, str) else mat(m, **k)
def _fin(o, m, loc, scale, rot, parent, smooth=True, bevel=0, **k):
    o.location = loc; o.scale = scale if hasattr(scale, '__len__') else (scale,) * 3; o.rotation_euler = rot
    if o.type in ('MESH', 'CURVE', 'FONT'): o.data.materials.clear(); o.data.materials.append(M(m, **k))
    if smooth and o.type == 'MESH':
        for p in o.data.polygons: p.use_smooth = True
    if bevel: md = o.modifiers.new('b', 'BEVEL'); md.width = bevel; md.segments = 4; md.harden_normals = False
    if parent: o.parent = parent
    return o
def _link(name, me): o = bpy.data.objects.new(name, me); S.collection.objects.link(o); return o
def _prim(fn, **k): fn(**k); return bpy.context.object
def ball(m, loc, scale=1, rot=(0, 0, 0), parent=None, seg=32, **k): return _fin(_prim(bpy.ops.mesh.primitive_uv_sphere_add, segments=seg, ring_count=seg // 2, radius=1), m, loc, scale, rot, parent, **k)
def box(m, loc, size, rot=(0, 0, 0), parent=None, bevel=.05, **k):
    o = _prim(bpy.ops.mesh.primitive_cube_add, size=1); o.data.transform(Matrix.Diagonal((*size, 1))); return _fin(o, m, loc, 1, rot, parent, bevel=min(bevel, min(size) * .45), **k)
def cyl(m, loc, r, h, rot=(0, 0, 0), parent=None, r2=None, seg=40, bevel=.02, **k):
    o = _prim(bpy.ops.mesh.primitive_cone_add, vertices=seg, radius1=r, radius2=r if r2 is None else r2, depth=h); o = _fin(o, m, loc, 1, rot, parent, smooth=False, bevel=bevel if (r2 is None or r2 > .03) else 0, **k)
    for p in o.data.polygons: p.use_smooth = len(p.vertices) < 5
    return o
def torus(m, loc, R, r, rot=(0, 0, 0), parent=None, **k): return _fin(_prim(bpy.ops.mesh.primitive_torus_add, major_radius=R, minor_radius=r, major_segments=48, minor_segments=16), m, loc, 1, rot, parent, **k)
def plane(m, loc, sx, sy, rot=(0, 0, 0), **k): return _fin(_prim(bpy.ops.mesh.primitive_plane_add, size=1), m, loc, (sx, sy, 1), rot, None, **k)
def tube(m, pts, r, parent=None, taper=None, **k):
    c = bpy.data.curves.new('c', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 6; c.use_fill_caps = True; sp = c.splines.new('NURBS'); sp.points.add(len(pts) - 1); sp.use_endpoint_u = True; sp.order_u = 3
    for i, p in enumerate(pts): sp.points[i].co = (*p, 1); sp.points[i].radius = 1 if not taper else taper[0] + (taper[1] - taper[0]) * i / (len(pts) - 1)
    return _fin(_link('tube', c), m, (0, 0, 0), 1, (0, 0, 0), parent, **k)
FONT = None
def text(s, m, loc, size=1, rot=(math.pi / 2, 0, 0), parent=None, depth=.06, **k):
    global FONT
    c = bpy.data.curves.new('f', 'FONT'); c.body = s; c.size = size * 1.55; c.extrude = depth; c.bevel_depth = .012 * size; c.align_x = 'CENTER'; c.align_y = 'CENTER'
    p = os.environ.get('CJK_FONT'); c.font = bpy.data.fonts.load(p, check_existing=True); return _fin(_link('txt', c), m, loc, 1, rot, parent, smooth=False, **k)
def star(m, loc, r=.3, d=.12, rot=(math.pi / 2, 0, 0), parent=None, inner=.5, n=5, **k):
    v = []; 
    for z in (-d / 2, d / 2):
        for i in range(n * 2): a = i / (n * 2) * math.tau + math.pi / 2; q = r if i % 2 == 0 else r * inner; v.append((math.cos(a) * q, math.sin(a) * q, z))
    N = n * 2; f = [tuple(range(N))[::-1], tuple(range(N, 2 * N))] + [(i, (i + 1) % N, N + (i + 1) % N, N + i) for i in range(N)]
    me = bpy.data.meshes.new('s'); me.from_pydata(v, [], f); me.update(); return _fin(_link('star', me), m, loc, 1, rot, parent, smooth=False, bevel=r * .12, **k)
def empty(loc=(0, 0, 0), rot=(0, 0, 0), scale=1, parent=None):
    o = bpy.data.objects.new('e', None); S.collection.objects.link(o); o.location = loc; o.rotation_euler = rot; o.scale = (scale,) * 3; o.parent = parent; return o
_fm = {}
def furmat(col):
    k = ('fur', col)
    if k in _m: return _m[k]
    m = bpy.data.materials.new('fur'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = srgb(col); b.inputs['Roughness'].default_value = .85; b.inputs['Specular IOR Level'].default_value = .15; b.inputs['Emission Color'].default_value = srgb(col); b.inputs['Emission Strength'].default_value = .2
    _m[k] = m; return m
def fur(o, col, length=.07, count=2600, kids=26, seed=1):
    """give a mesh short soft fur (legacy hair particles)"""
    o.data.materials.clear(); o.data.materials.append(furmat(col))
    if not FUR: return o
    md = o.modifiers.new('h', 'PARTICLE_SYSTEM'); ps = md.particle_system; ps.seed = seed; s = ps.settings; s.type = 'HAIR'; s.count = int(count * 1.5); s.hair_length = length * .58; s.hair_step = 3; s.render_step = 3; s.use_advanced_hair = True
    s.normal_factor = .02; s.tangent_factor = .006; s.factor_random = .008; s.object_align_factor = (0, 0, -.008); s.child_type = 'INTERPOLATED'; s.rendered_child_count = kids; s.child_length = 1; s.roughness_2 = .02; s.clump_factor = .25; s.root_radius = 1; s.tip_radius = .1; s.radius_scale = .0055
    s.brownian_factor = .01; return o
def fball(col, loc, scale, rot=(0, 0, 0), parent=None, length=.07, count=2600, kids=26, seg=48): return fur(ball(furmat(col), loc, scale, rot, parent, seg), col, length, count, kids)
def eye(P, x, y, z, r=.2, iris='#5a3418', look=(0, 0), lid=0):
    e = empty((x, y, z), (0, 0, 0), 1, P)
    if lid >= 1: tube('#1c1512', [(-r * .8, -r * .5, -r * .1), (0, -r * .62, r * .35), (r * .8, -r * .5, -r * .1)], r * .13, e); return e
    ball(mat('#ffffff', .12, coat=.6), (0, 0, 0), (r, r * .62, r * 1.12), parent=e); lx, lz = look
    ball(mat(iris, .15, coat=1), (lx * r * .3, -r * .33, lz * r * .3), (r * .68, r * .4, r * .76), parent=e); ball(mat('#0c0807', .08, coat=1), (lx * r * .36, -r * .5, lz * r * .34), (r * .45, r * .28, r * .52), parent=e)
    ball(mat('#ffffff', .2, emit=1.6), (lx * r * .36 - r * .2, -r * .79, lz * r * .34 + r * .26), (r * .17, r * .08, r * .19), parent=e); ball(mat('#ffffff', .2, emit=1.1), (lx * r * .36 + r * .2, -r * .77, lz * r * .34 - r * .2), (r * .08, r * .05, r * .08), parent=e); return e
def mouth(P, x, y, z, w=.24, open_=.7):
    """smile; open_ 0..1. A D-shaped open mouth with a tongue, or a drawn smile when closed"""
    c = [(x + w * q, y - dy, z + dz) for q, dy, dz in [(-1.18, -.0, .08), (-.85, .05, .0), (-.3, .085, -.02), (0, .09, .03), (.3, .085, -.02), (.85, .05, .0), (1.18, -.0, .08)]]
    tube('#2a1614', c, .017, P)
    if open_ <= .08: return
    n = 24; h = .08 + .3 * open_; pts = [(w * .92 * math.cos(t), -h * math.sin(t) ** .8 if math.sin(t) > 0 else 0) for t in [math.pi * i / n for i in range(n + 1)]]
    def slab(P2, col, d0, d1, **k):
        N = len(P2); v = [(px, d0 + abs(px) * .16, pz) for px, pz in P2] + [(px, d1 + abs(px) * .16, pz) for px, pz in P2]; f = [tuple(range(N)), tuple(range(N, 2 * N))[::-1]] + [(i, N + i, N + (i + 1) % N, (i + 1) % N) for i in range(N)]
        me = bpy.data.meshes.new('d'); me.from_pydata(v, [], f); me.update(); return _fin(_link('d', me), mat(col, **k), (x, y - .075, z - .01), 1, (0, 0, 0), P, smooth=False, bevel=.01)
    slab(pts, '#7a1622', -.02, .12, rough=.4)
    low = lambda q: -h * (max(0, 1 - (q / .92) ** 2) ** .5) ** .8
    qs = [-.62 + 1.24 * i / 14 for i in range(15)]; tg = [(w * q, low(q) * .95) for q in qs] + [(w * q, low(q) * .95 + h * .42 * (1 - (q / .62) ** 2) ** .6) for q in qs[::-1][1:-1]]
    slab(tg, '#ff6d72', -.03, .1, rough=.35, coat=.5)
def limb(col, a, b, r1, r2, parent, hand=True, length=.05, handr=1.25):
    """furry stubby limb from a to b"""
    a, b = Vector(a), Vector(b); d = b - a; q = d.to_track_quat('Z', 'Y').to_euler(); mid = (a + b) / 2
    fball(col, mid, ((r1 + r2) / 2, (r1 + r2) / 2, d.length / 2 + r1 * .5), q, parent, length, 1200, 22, 32)
    if hand: fball(col, b, (r2 * handr,) * 3, (0, 0, 0), parent, length, 900, 22, 32)
def panda(loc=(0, 0, 0), rot=(0, 0, 0), scale=1, parent=None, look=(0, 0), op=.8, lid=0, armL=(-.95, -.35, .55), armR=(.95, -.35, .55), legL=(-.42, -.2, -.45), legR=(.42, -.2, -.45), head=(0, 0, 0), shirt='#ffc531', pants=None, scarf=None, dark='#2a2320', lean=0, brows=0, base='#fffaf2', patch=True, skirt=None, apron=None, bow=None, muzzle=None):
    """our own round panda. Faces -Y. Feet near z=-.55. arm/leg = end points in body space"""
    W = base; R = empty(loc, rot, scale, parent); B = empty((0, 0, 0), (lean, 0, 0), 1, R)
    if shirt: ball(mat(shirt, .8, sheen=.6, bump=.12, bscale=60), (0, 0, .38), (.66, .56, .68), parent=B)
    else: fball(W, (0, 0, .38), (.64, .55, .68), parent=B, length=.06)
    if pants: ball(mat(pants, .8, sheen=.5, bump=.1, bscale=60), (0, 0, .02), (.665, .575, .42), parent=B)
    for e, sx in ((legL, -1), (legR, 1)): limb(dark, (sx * .3, 0, .02), e, .24, .25, B, True)
    for e, sx in ((armL, -1), (armR, 1)):
        a = Vector((sx * .5, -.05, .72)); 
        if shirt: v = Vector(e) - a; ball(mat(shirt, .8, sheen=.6, bump=.12, bscale=60), a + v * .22, (.235, .235, .3), v.to_track_quat('Z', 'Y').to_euler(), B)
        limb(dark, a, e, .175, .19, B, True)
    H = empty((0, -.05, 1.5), head, 1, B)
    fball(W, (0, 0, 0), (.95, .8, .8), parent=H, length=.075, count=4200, kids=30); fball(muzzle or W, (0, -.42, -.24), (.56, .42, .4), parent=H, length=.05, count=1500, kids=26)
    for sx in (-1, 1):
        fball(dark, (sx * .72, .08, .66), (.3, .17, .3), (0, sx * .3, 0), H, .06, 1100, 26, 32); ball(mat('#4a3a34', .9), (sx * .71, -.09, .65), (.16, .05, .17), parent=H)
        if patch: fball(dark, (sx * .39, -.63, .03), (.29, .21, .35), (0, sx * -.55, sx * .28), H, .035, 900, 22, 32)
        eye(H, sx * .345, -.83, .075, .2, look=look, lid=lid)
        ball(mat('#ff9d94', .9, sheen=.5, alpha=.55), (sx * .6, -.7, -.27), (.13, .06, .085), (0, 0, sx * .55), H)
        if brows: tube(dark, [(sx * .22, -.8, .42 + brows * .03), (sx * .36, -.78, .47), (sx * .5, -.72, .42)], .025, H)
    ball(mat('#171110', .18, coat=1), (0, -.88, -.12), (.125, .09, .085), parent=H); mouth(H, 0, -.875, -.27, .2, op)
    if scarf: torus(mat(scarf, .85, sheen=.8, bump=.2, bscale=50), (0, -.02, .93), .5, .14, (0, 0, 0), B)
    if skirt: cyl(mat(skirt, .8, sheen=.6, bump=.12, bscale=60), (0, 0, .05), .86, .6, r2=.6, parent=B, bevel=.05)
    if apron: ball(mat(apron, .8, sheen=.4, bump=.1, bscale=60), (0, -.1, .3), (.52, .56, .56), parent=B)
    if bow:
        for sx in (-1, 1): ball(mat(bow, .6), (.55 + sx * .19, -.3, .72), (.21, .1, .15), (0, sx * .3, 0), H)
        ball(mat('#ffd166', .4), (.55, -.4, .72), .08, parent=H)
    R_ = {'root': R, 'body': B, 'head': H}; return R_
def rabbit(loc=(0, 0, 0), rot=(0, 0, 0), scale=1, parent=None, look=(0, 0), op=.7, lid=0, armL=(-.8, -.3, .5), armR=(.8, -.3, .5), legL=(-.35, -.2, -.45), legR=(.35, -.2, -.45), head=(0, 0, 0), dress='#ff8fb4', col='#fff6ee', lean=0):
    R = empty(loc, rot, scale, parent); B = empty((0, 0, 0), (lean, 0, 0), 1, R); m = mat(dress, .8, sheen=.6, bump=.12, bscale=60)
    ball(m, (0, 0, .42), (.5, .45, .6), parent=B); cyl(m, (0, 0, .1), .72, .5, r2=.45, parent=B, bevel=.05)
    for e, sx in ((legL, -1), (legR, 1)): limb(col, (sx * .24, 0, .0), e, .17, .21, B)
    for e, sx in ((armL, -1), (armR, 1)): limb(col, (sx * .4, -.05, .72), e, .13, .15, B)
    H = empty((0, -.05, 1.4), head, 1, B); fball(col, (0, 0, 0), (.8, .7, .72), parent=H, length=.06, count=3600); 
    for sx in (-1, 1):
        fball(col, (sx * .33, .08, 1.06), (.2, .12, .62), (0, sx * .16, 0), H, .045, 1200, 24, 32); ball(mat('#ffb3bd', .8, sheen=.5), (sx * .33, -.045, 1.04), (.115, .03, .45), (0, sx * .16, 0), H)
        fball(col, (sx * .2, -.55, -.24), (.27, .22, .2), parent=H, length=.04, count=700, seg=32); eye(H, sx * .32, -.63, .08, .175, '#7a4a20', look, lid); ball(mat('#ff9d94', .9, alpha=.6), (sx * .53, -.55, -.15), (.12, .05, .08), (0, 0, sx * .6), H)
    ball(mat('#ff7f90', .3, coat=.6), (0, -.79, -.12), (.085, .06, .06), parent=H); mouth(H, 0, -.775, -.24, .14, op)
    if op > .3: box(mat('#ffffff', .2), (0, -.83, -.265), (.1, .03, .07), parent=H, bevel=.02)
    for sx in (-1, 1): ball(mat('#ff5d8f', .7), (-.5 + sx * .15, -.34, .56), (.17, .09, .13), (0, sx * .3, 0), H)
    ball(mat('#ffd166', .5), (-.5, -.42, .56), .07, parent=H); return {'root': R, 'body': B, 'head': H}
def world(top='#6fb7ee', hor='#fbe6c4', strength=.75):
    w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; nt = w.node_tree; bg = nt.nodes['Background']; bg.inputs[1].default_value = strength
    co = nt.nodes.new('ShaderNodeTexCoord'); sp = nt.nodes.new('ShaderNodeSeparateXYZ'); r = nt.nodes.new('ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].position = .0; e[0].color = srgb(hor); e[1].position = .28; e[1].color = srgb(top)
    nt.links.new(co.outputs['Generated'], sp.inputs[0]); nt.links.new(sp.outputs[2], r.inputs[0]); nt.links.new(r.outputs[0], bg.inputs[0])
def light(kind, loc, energy, col='#ffffff', size=2, target=(0, 0, 1)):
    l = bpy.data.lights.new('l', kind); l.energy = energy; l.color = srgb(col)[:3]; o = _link('l', l); o.location = loc; o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    if kind == 'AREA': l.size = size
    if kind == 'SUN': l.angle = .06
    return o
def camera(loc, target, lens=50, fstop=None, focus=None):
    c = bpy.data.cameras.new('c'); o = _link('cam', c); o.location = loc; o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); c.lens = lens; S.camera = o
    if fstop: c.dof.use_dof = True; c.dof.aperture_fstop = fstop; c.dof.focus_distance = (Vector(focus or target) - Vector(loc)).length
    return o
def render(path): S.render.filepath = path; bpy.context.view_layer.update(); bpy.ops.render.render(write_still=True)
def cloud(loc, s=1, col='#ffffff'):
    rnd = random.Random(int(loc[0] * 97 + loc[2] * 31)); e = empty(loc, (0, 0, 0), s)
    for i in range(7): ball(mat(col, .9, emit=.35), (i * .5 - 1.5, rnd.uniform(-.2, .2), rnd.uniform(-.1, .35) * (1 - abs(i - 3) / 4)), .42 + .32 * (1 - abs(i - 3) / 3) + rnd.uniform(0, .1), parent=e, seg=20)
def tree(loc, s=1, col='#58b04a', trunk='#8a5a35'):
    e = empty(loc, (0, 0, 0), s); rnd = random.Random(int(loc[0] * 13 + loc[1] * 7)); cyl(tex2(trunk, '#6b4326', 5, 'wood'), (0, 0, .7), .17, 1.5, parent=e, r2=.12)
    for i in range(8): a = i / 8 * math.tau; ball(tex2(col, '#8fd45f', 3.5, bump=.6, rough=.85), (math.cos(a) * .55, math.sin(a) * .55, 1.8 + rnd.uniform(-.15, .45)), rnd.uniform(.5, .68), parent=e, seg=20)
    ball(tex2(col, '#8fd45f', 3.5, bump=.6, rough=.85), (0, 0, 2.4), .72, parent=e, seg=20)
def palm(loc, s=1, rot=0, bend=.7):
    e = empty(loc, (0, 0, rot), s); pts = [(bend * (i / 6) ** 2, 0, i * .55) for i in range(7)]; tube(tex2('#a9743f', '#7d5230', 6, bump=.5), pts, .17, e, taper=(1.25, .7)); t = Vector(pts[-1])
    for i in range(7): tone = '#3fa24a' if i % 2 else '#59bd4f'; leaf(tone, t, i / 7 * math.tau, 1.9, e)
    for a in (0, 2.1, 4.2): ball(mat('#7a4a28', .6), t + Vector((math.cos(a) * .2, math.sin(a) * .2, -.15)), .16, parent=e, seg=20)
def leaf(col, at, ang, L, parent, w=.34):
    v, f = [], []; n = 9
    for i in range(n): u = i / (n - 1); ww = w * math.sin(math.pi * min(1, u * .92 + .08)) ** .7; x = u * L; z = .5 * math.sin(u * 2.5) - u * u * 1.05; v += [(x, -ww, z - .1), (x, 0, z), (x, ww, z - .1)]
    for i in range(n - 1): a = i * 3; f += [(a, a + 3, a + 4, a + 1), (a + 1, a + 4, a + 5, a + 2)]
    me = bpy.data.meshes.new('l'); me.from_pydata(v, [], f); me.update(); o = _fin(_link('leaf', me), mat(col, .5), at, 1, (0, 0, ang), parent); md = o.modifiers.new('s', 'SOLIDIFY'); md.thickness = .03; return o

def dragon(loc=(0, 0, 0), rot=(0, 0, 0), scale=1, parent=None, col='#58c86b', belly='#ffe9a3', wing='#ffb23f', op=.8, look=(0, 0), flap=.5, head=(0, 0, 0)):
    """friendly baby dragon, faces -Y, flying pose"""
    R = empty(loc, rot, scale, parent); m = mat(col, .42, coat=.35, bump=.08, bscale=14, sss=.05); b = mat(belly, .55); sp = mat('#ff8a3d', .45, coat=.3)
    ball(m, (0, .1, 0), (.72, .95, .7), (.35, 0, 0), R); ball(b, (0, -.12, -.12), (.56, .82, .56), (.35, 0, 0), R)
    tube(m, [(0, .8, -.1), (0, 1.5, -.35), (.25, 2.1, -.2), (.6, 2.5, .25)], .34, R, taper=(1, .22)); star(sp, (.66, 2.55, .36), .3, .1, (1.2, .5, 0), R, inner=.55, n=4)
    for i, (y, z) in enumerate([(-.1, .78), (.35, .72), (.8, .42), (1.25, .1), (1.7, -.02)]): cyl(sp, (0, y, z), .15 - i * .015, .3 - i * .03, (-.5 - i * .1, 0, 0), R, r2=.01)
    for sx in (-1, 1):
        ball(m, (sx * .5, -.35, -.5), (.2, .3, .2), (.6, 0, sx * .3), R); ball(b, (sx * .52, -.6, -.56), (.13, .1, .12), parent=R); ball(m, (sx * .5, .62, -.48), (.26, .38, .24), (-.5, 0, 0), R); ball(b, (sx * .5, .38, -.72), (.17, .13, .13), parent=R)
        wv = [(0, 0, 0), (.55, .1, .55), (1.25, .0, .75), (1.75, .15, .45), (1.45, .5, .1), (1.05, .45, -.02), (.75, .55, -.2), (.4, .45, -.2)]; me = bpy.data.meshes.new('w'); me.from_pydata([(sx * x, y, z) for x, y, z in wv], [], [(0, 1, 7), (1, 6, 7), (1, 2, 5), (1, 5, 6), (2, 3, 4), (2, 4, 5)]); me.update()
        w = _fin(_link('wing', me), mat(wing, .5, sss=.2, coat=.2), (sx * .45, .1, .45), 1, (0, -sx * flap, 0), R, smooth=True); md = w.modifiers.new('s', 'SOLIDIFY'); md.thickness = .07
        tube(m, [(sx * .45, .1, .45), (sx * (.45 + .55 * math.cos(flap)), .18, .45 + .55 + .3 * flap), (sx * (.45 + 1.25 * math.cos(flap)), .1, .45 + .75 + .85 * flap)], .06, R)
    H = empty((0, -.75, .85), head, 1, R); ball(m, (0, 0, 0), (.72, .62, .62), parent=H); ball(m, (0, -.42, -.2), (.5, .42, .34), parent=H); 
    for sx in (-1, 1):
        cyl(mat('#fff0c9', .5), (sx * .33, .12, .66), .11, .42, (.3, sx * .3, 0), H, r2=.02); ball(m, (sx * .7, .1, .22), (.26, .08, .15), (0, sx * -.5, 0), H); eye(H, sx * .3, -.47, .2, .23, '#6a3fb0', look); ball(mat('#2b6b3a', .6), (sx * .15, -.8, -.08), .045, parent=H); ball(mat('#ff9d94', .9, alpha=.6), (sx * .47, -.62, -.12), (.11, .06, .08), (0, 0, sx * .6), H)
    mouth(H, 0, -.83, -.2, .24, op); return {'root': R, 'head': H}
def kart(loc, rot, col='#e8352e', scale=1, num='1', wheel_turn=0, parent=None):
    R = empty(loc, rot, scale, parent); m = mat(col, .25, coat=1); k = mat('#23262e', .55); y = mat('#ffd23f', .3, coat=.8); g = mat('#cfd6dd', .25, metal=1)
    box(m, (0, 0, .05), (1.5, 2.6, .3), parent=R, bevel=.14); ball(m, (0, -1.35, .12), (.72, .62, .3), parent=R); box(m, (0, .95, .42), (1.35, .55, .75), parent=R, bevel=.2); box(y, (0, -1.95, .02), (1.7, .22, .18), parent=R, bevel=.08); box(y, (0, 1.42, .0), (1.5, .2, .18), parent=R, bevel=.08)
    for sx in (-1, 1):
        box(m, (sx * .78, .1, .16), (.24, 1.5, .34), parent=R, bevel=.11); ball(mat('#fff7d0', .15, emit=1.2, coat=1), (sx * .42, -1.86, .2), (.15, .07, .13), parent=R); cyl(g, (sx * .45, 1.5, .3), .1, .5, (math.pi / 2 - .3, 0, 0), R)
        for wy, wr in ((-1.25, .42), (.95, .5)):
            t = empty((sx * 1.05, wy, -.02), (0, 0, wheel_turn if wy < 0 else 0), 1, R); torus(mat('#1c1e24', .75, bump=.2, bscale=40), (0, 0, 0), wr * .68, wr * .36, (0, math.pi / 2, 0), t); cyl(y, (0, 0, 0), wr * .5, .24, (0, math.pi / 2, 0), t); star(mat('#ffffff', .3, coat=1), (sx * .15, 0, 0), wr * .34, .05, (math.pi / 2, 0, math.pi / 2), t)
    torus(k, (0, -.72, .82), .27, .05, (-.95, 0, 0), R); cyl(g, (0, -.92, .6), .04, .5, (.6, 0, 0), R)
    cyl(mat('#ffffff', .3, coat=.6), (0, -1.5, .4), .27, .04, (.55, 0, 0), R); text(num, mat('#23262e', .5), (0, -1.545, .43), .36, (.55, 0, 0), R, .02); return R

def apple(loc, s=.2, parent=None, col='#e8302a'):
    e = empty(loc, (0, 0, 0), s, parent); m = mat(col, .22, coat=.8)
    for i in range(5): a = i / 5 * math.tau; ball(m, (math.cos(a) * .22, math.sin(a) * .22, 0), (.8, .8, .88), parent=e, seg=24)
    tube(mat('#6b4326', .8), [(0, 0, .75), (.05, 0, .98), (.12, 0, 1.15)], .06, e); ball(mat('#58b04a', .5), (.38, 0, 1.05), (.3, .12, .06), (0, -.4, 0), e, seg=16)
def banana(loc, s=.2, rot=(0, 0, 0), parent=None, n=1):
    e = empty(loc, rot, s, parent)
    for i in range(n): k = empty((0, 0, 0), (0, 0, (i - (n - 1) / 2) * .38), 1, e); tube(mat('#ffd52e', .35, coat=.4), [(0, -1.25, .45), (0, -1.1, .1), (0, -.55, -.32), (0, .2, -.38), (0, .8, -.05), (0, 1.1, .45)], .33, k, taper=(.55, .75)); ball(mat('#6b4a1e', .7), (0, 1.12, .5), (.16, .16, .2), parent=k, seg=12)
def orange(loc, s=.2, parent=None): ball(mat('#ff9326', .45, coat=.3, bump=.15, bscale=60), loc, s, parent=parent, seg=24)
def melon(loc, s=.4, parent=None): ball(tex2('#2f8f3e', '#83c94e', 2.2, 'wood', .35, 0), loc, (s, s * .92, s * .92), (0, math.pi / 2, .4), parent)
def milk(loc, s=.3, parent=None):
    e = empty(loc, (0, 0, 0), s, parent); box(mat('#ffffff', .35, coat=.4), (0, 0, 0), (1, 1, 1.5), parent=e, bevel=.05); box(mat('#3b9cf0', .35, coat=.4), (0, 0, -.45), (1.02, 1.02, .5), parent=e, bevel=.05); box(mat('#ffffff', .35), (0, 0, .92), (1, .14, .55), parent=e, bevel=.04); box(mat('#3b9cf0', .35), (0, 0, 1.18), (1.01, .16, .14), parent=e, bevel=.03); text('奶', mat('#2b6fc0', .5), (0, -.52, .22), .5, parent=e, depth=.01)
def bread(loc, s=.3, parent=None): ball(tex2('#e0963f', '#c97a2a', 3, bump=.2), loc, (s * 1.45, s * .75, s * .72), parent=parent, seg=24)
def carrot(loc, s=.3, rot=(0, 0, 0), parent=None):
    e = empty(loc, rot, s, parent); cyl(mat('#ff8a2b', .45, coat=.3), (0, 0, 0), .32, 1.6, (math.pi, 0, 0), e, r2=.04)
    for a in (-.4, 0, .4): ball(mat('#4faf45', .6), (a * .5, 0, 1.05), (.1, .1, .38), (0, a, 0), e, seg=12)
def broccoli(loc, s=.3, parent=None):
    e = empty(loc, (0, 0, 0), s, parent); cyl(mat('#9ed27a', .6), (0, 0, -.4), .25, .8, parent=e)
    for i in range(7): a = i / 6 * math.tau; ball(tex2('#3f9a45', '#5cbc55', 9, bump=1), (math.cos(a) * .42 * (i < 6), math.sin(a) * .42 * (i < 6), .15 + .28 * (i == 6)), .42, parent=e, seg=16)
def cart(loc=(0, 0, 0), rot=(0, 0, 0), s=1, parent=None, part='all'):
    e = empty(loc, rot, s, parent); g = mat('#e9eef2', .22, metal=.9); red = mat('#e5484d', .35, coat=.7); k = mat('#2b2f38', .6)
    X = lambda u, z: (-.7 - .12 * (z - .55) + u * (1.45 + .22 * (z - .55)))
    for z in (.55, .85, 1.15, 1.45):
        for y in (-.5, .5): tube(red if z == 1.45 else g, [(X(0, z), y, z), (X(1, z), y, z)], .045 if z == 1.45 else .022, e)
        for u in (0, 1): tube(red if z == 1.45 else g, [(X(u, z), -.5, z), (X(u, z), .5, z)], .045 if z == 1.45 else .022, e)
    for i in range(9):
        for y in (-.5, .5): tube(g, [(X(i / 8, .55), y, .55), (X(i / 8, 1.45), y, 1.45)], .018, e)
    for i in range(5): 
        for u in (0, 1): tube(g, [(X(u, .55), -.5 + i * .25, .55), (X(u, 1.45), -.5 + i * .25, 1.45)], .018, e)
    box(g, (.03, 0, .53), (1.4, 1, .03), parent=e, bevel=.01); tube(red, [(-1.2, -.5, 1.62), (-1.2, .5, 1.62)], .07, e)
    for y in (-.45, .45):
        tube(g, [(X(0, 1.45), y, 1.45), (-1.2, y, 1.62)], .035, e); tube(g, [(-.65, y, .55), (-.6, y, .05)], .035, e); tube(g, [(.7, y, .55), (.65, y, .05)], .035, e)
        for x in (-.6, .65): cyl(k, (x, y, -.05), .14, .09, (math.pi / 2, 0, 0), e)
    return e
