/* Small helpers on top of Babylon: cached flat-colour materials, primitives, rounded low-poly look. */
import { Color3, MeshBuilder, StandardMaterial, TransformNode, Vector3, DynamicTexture, Mesh, VertexData } from '../bjs.js';
export function createKit(scene) {
  const cache = new Map();
  const mat = (hex, o = {}) => {
    const k = hex + (o.glow || '') + (o.alpha || '');
    let m = cache.get(k); if (m) return m;
    m = new StandardMaterial('m' + k, scene); const c = Color3.FromHexString(hex);
    m.diffuseColor = c; m.specularColor = Color3.Black(); m.emissiveColor = c.scale(o.glow ?? 0.1); m.freeze && 0;
    if (o.alpha) { m.alpha = o.alpha; } cache.set(k, m); return m;
  };
  const place = (m, parent, x = 0, y = 0, z = 0, kind = 'solid', o) => { m.position.set(x, y, z); if (parent) m.parent = parent; if (kit.hook && !(o && o.noShadow)) kit.hook(m, kind); return m; };
  const kit = {
    scene, mat,
    node(name, parent, x = 0, y = 0, z = 0) { const n = new TransformNode(name, scene); n.position.set(x, y, z); if (parent) n.parent = parent; return n; },
    box(w, h, d, hex, parent, x, y, z, o) { const m = MeshBuilder.CreateBox('b', { width: w, height: h, depth: d }, scene); m.material = mat(hex, o); return place(m, parent, x, y, z, 'solid', o); },
    ball(d, hex, parent, x, y, z, sx = 1, sy = 1, sz = 1, o) { const m = MeshBuilder.CreateSphere('s', { diameter: d, segments: 16 }, scene); m.material = mat(hex, o); m.scaling.set(sx, sy, sz); return place(m, parent, x, y, z); },
    cyl(dTop, dBot, h, hex, parent, x, y, z, seg = 14, o) { const m = MeshBuilder.CreateCylinder('c', { diameterTop: dTop, diameterBottom: dBot, height: h, tessellation: seg }, scene); m.material = mat(hex, o); return place(m, parent, x, y, z, 'solid', o); },
    capsule(r, h, hex, parent, x, y, z, o) { const m = MeshBuilder.CreateCapsule('cap', { radius: r, height: h, tessellation: 14, subdivisions: 3 }, scene); m.material = mat(hex, o); return place(m, parent, x, y, z, 'solid', o); },
    torus(d, th, hex, parent, x, y, z, o) { const m = MeshBuilder.CreateTorus('t', { diameter: d, thickness: th, tessellation: 16 }, scene); m.material = mat(hex, o); return place(m, parent, x, y, z, 'solid', o); },
    disc(r, hex, parent, x, y, z, o) { const m = MeshBuilder.CreateDisc('d', { radius: r, tessellation: 48 }, scene); m.rotation.x = Math.PI / 2; m.material = mat(hex, o); return place(m, parent, x, y, z, 'flat', o); },
    prism(w, h, d, hex, parent, x, y, z) { /* triangular roof prism, ridge along z, base on y=0 */
      const a = w / 2, l = d / 2, P = [], I = [];
      const face = (...v) => { const s = P.length / 3; for (const q of v) P.push(...q); for (let i = 1; i < v.length - 1; i++) I.push(s, s + i, s + i + 1); };
      face([-a, 0, -l], [0, h, -l], [a, 0, -l]); face([a, 0, l], [0, h, l], [-a, 0, l]);
      face([-a, 0, l], [0, h, l], [0, h, -l], [-a, 0, -l]); face([a, 0, -l], [0, h, -l], [0, h, l], [a, 0, l]); face([-a, 0, -l], [a, 0, -l], [a, 0, l], [-a, 0, l]);
      const m = new Mesh('prism', scene), vd = new VertexData(), N = []; vd.positions = P; vd.indices = I; VertexData.ComputeNormals(P, I, N); vd.normals = N; vd.applyToMesh(m); m.material = mat(hex); return place(m, parent, x, y, z); },
    /* a flat label with Chinese text on a board */
    label(text, hex, w = 3, h = 1.2, bg = '#fff9e9', fg = '#234b40', fontPx = 160) {
      const tex = new DynamicTexture('lbl', { width: 512, height: Math.round(512 * h / w) }, scene, false); const ctx = tex.getContext();
      ctx.fillStyle = bg; ctx.fillRect(0, 0, 512, 512); ctx.fillStyle = fg; ctx.font = `bold ${fontPx}px system-ui, "PingFang SC", "Noto Sans CJK SC", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, 256, Math.round(256 * h / w)); tex.update();
      const m = MeshBuilder.CreatePlane('lab', { width: w, height: h }, scene); const mm = new StandardMaterial('lm', scene); mm.diffuseTexture = tex; mm.emissiveTexture = tex; mm.specularColor = Color3.Black(); mm.disableLighting = true; mm.backFaceCulling = false; m.material = mm; m.tex = tex; return m;
    },
    colorMat(hex, o) { return mat(hex, o); },
    /* merge freshly built parts (all created with parent = null, so their positions are the local coordinates) into ONE mesh; the caller parents it. */
    mergeLocal(parts) { const m = Mesh.MergeMeshes(parts, true, true, undefined, false, true); if (m) { m.isPickable = false; m.name = 'mergedLocal'; } return m; },
    /* build several parts with fn(null) and make them ONE mesh under `parent` (for things that move as a whole) */
    solidPart(parent, fn) { const had = new Set(scene.meshes); fn(null); const parts = scene.meshes.filter(m => !had.has(m)); const m = parts.length > 1 ? kit.mergeLocal(parts) : parts[0]; if (m) { m.parent = parent; if (kit.hook) kit.hook(m, 'solid'); } return m; },
    /* merge the plain, static, same-material meshes under the given nodes into one mesh per material (fewer draw calls). Labels, transparent parts and billboards stay as they are. */
    merge(roots, skip) {
      const groups = new Map();
      for (const r of roots) for (const m of r.getChildMeshes(false)) {
        if (!(m instanceof Mesh) || m.billboardMode || !m.getTotalVertices() || (skip && skip(m))) continue;
        const mt = m.material; if (!mt || mt.diffuseTexture || mt.emissiveTexture || (mt.alpha != null && mt.alpha < 1)) continue;
        (groups.get(mt) || groups.set(mt, []).get(mt)).push(m);
      }
      const out = [];
      for (const [mt, list] of groups) { if (list.length < 2) continue; for (const m of list) m.computeWorldMatrix(true);
        const merged = Mesh.MergeMeshes(list, true, true, undefined, false, false); if (!merged) continue; merged.material = mt; merged.isPickable = false; merged.name = 'merged'; if (kit.hook) kit.hook(merged, 'solid'); merged.freezeWorldMatrix(); out.push(merged); }
      return out;
    },
    shade(mesh) { mesh.freezeWorldMatrix(); mesh.isPickable = false; return mesh; },
    V: Vector3,
  };
  return kit;
}
