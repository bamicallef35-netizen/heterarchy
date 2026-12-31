"""Turn one Blender model into a light GLB for the web page.

    python3 -I tools/export_web.py -- "models/houses/circle house.blend" out.glb

Parts that move together become one node, so a house of thousands of parts turns
into a few hundred pieces. Bevels and anything under 7 cm are left out. The 240
frames run A, B, C and back to A. Needs `pip install bpy numpy`. Then pack it:

    npx gltfpack -i out.glb -o web/models/house.glb -cc -kn -si 0.5 -se 0.002 -vp 16 -at 14 -ar 14
"""
import sys, json, struct
import numpy as np
import bpy

SRC, OUT = sys.argv[-2:]
STEP, SMALL = 4, 0.07
bpy.ops.wm.open_mainfile(filepath=SRC)
sc = bpy.context.scene
frames = sorted(set(range(1, 241, STEP)) | {10, 90, 170, 240})

# name: colour, roughness, metalness, group
LOOK = {
    "black_steel": ("#26262a", .5, .6), "bright_steel": ("#a9abad", .35, .8),
    "maroon_ebicha": ("#6B1C2B", .55, .2), "tea_brown": ("#8F6645", .7, 0),
    "cherry_blossom_grey": ("#B9AFB1", .8, 0), "navy": ("#1C2642", .55, .1),
    "canvas_natural": ("#E8DBBF", .95, 0), "canvas_undyed": ("#E8DBBF", .95, 0),
    "timber_dark": ("#4a372b", .75, 0), "rubber": ("#1a1a19", .9, 0),
    "solar_glass": ("#1a2a4c", .2, .4), "insulation_board": ("#c9b48f", 1, 0),
    "floor_screed": ("#8f8a86", .9, 0), "scale_figure_grey": ("#7f7b80", 1, 0),
    "black_glass_hob": ("#15151a", .15, .2), "paper": ("#e9e2d3", 1, 0),
    "polished_steel_mirror": ("#c9c7c3", .1, 1), "sealant_navy": ("#1C2642", .8, 0),
    "wash_gravel": ("#b79c86", 1, 0), "concrete_painted_white": ("#d9d3cb", .9, 0),
}
def look(name):
    if name == "glass": return ("#b9cdd6", .08, 0, "glass")
    if name == "lamp_glow": return ("#ffc98a", 1, 0, "glow")
    if name in LOOK: return LOOK[name] + (("metal" if LOOK[name][2] > .3 else "matt"),)
    if name.startswith("concrete"): return ("#a19b96", .92, 0, "matt")
    for k in ("cherry_blossom_grey", "maroon", "navy", "tea_brown"):
        if name.endswith(k):
            return (LOOK.get(k, LOOK["maroon_ebicha"])[0], .95, 0, "matt")
    return ("#a19b96", .9, 0, "matt")
def linear(h):
    c = np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)])
    return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)

skip = {o.name for c in bpy.data.collections if c.name == "lights_and_cameras" for o in c.objects}
objs = [o for o in sc.objects if o.type == "MESH" and o.name not in skip and "sand" not in o.name
        and not o.hide_render and max(o.dimensions) < 200]
HIDDEN = {"insulation_board"}      # layers inside a wall, which only fight with its face once simplified
objs = [o for o in objs if np.linalg.norm(o.dimensions) >= SMALL
        and not any(m.material and m.material.name in HIDDEN for m in o.material_slots)]

M = {o.name: [] for o in objs}
keys = {o.name: o.data.shape_keys for o in objs if o.data.shape_keys}
W = {n: [] for n in keys}
for f in frames:
    sc.frame_set(f)
    for o in objs: M[o.name].append(np.array(o.matrix_world))
    for n, k in keys.items(): W[n].append([b.value for b in k.key_blocks[1:]])
A = frames.index(10)
Y = np.array([[1, 0, 0, 0], [0, 0, 1, 0], [0, -1, 0, 0], [0, 0, 0, 1.]])   # z up to y up

def arrays(o, co=None):
    me = o.data.copy()
    me.shade_smooth(); me.set_sharp_from_angle(angle=.6)
    if co is not None: me.vertices.foreach_set("co", co.ravel()); me.update()
    me.calc_loop_triangles()
    n = len(me.loop_triangles)
    if not n: return None
    loops = np.empty(n * 3, int); me.loop_triangles.foreach_get("loops", loops)
    mat = np.empty(n, int); me.loop_triangles.foreach_get("material_index", mat)
    vi = np.empty(len(me.loops), int); me.loops.foreach_get("vertex_index", vi)
    v = np.empty(len(me.vertices) * 3); me.vertices.foreach_get("co", v)
    nn = np.empty(len(me.loops) * 3); me.corner_normals.foreach_get("vector", nn)
    r = v.reshape(-1, 3)[vi[loops]], nn.reshape(-1, 3)[loops], mat
    bpy.data.meshes.remove(me)
    return r

groups, morphs = {}, []
for o in objs:
    D = np.array([m @ np.linalg.inv(M[o.name][A]) for m in M[o.name]])
    world = Y @ M[o.name][A]
    nrm = np.linalg.inv(world[:3, :3]).T
    a = arrays(o)
    if a is None: continue
    p, n, mat = a
    P = p @ world[:3, :3].T + world[:3, 3]
    N = n @ nrm.T; N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
    if np.linalg.det(world[:3, :3]) < 0:
        P = P.reshape(-1, 3, 3)[:, ::-1].reshape(-1, 3); N = N.reshape(-1, 3, 3)[:, ::-1].reshape(-1, 3)
    slots = [look(s.material.name if s.material else "") for s in o.material_slots] or [look("")]
    if o.name in keys:
        c0 = np.empty(len(o.data.vertices) * 3); keys[o.name].key_blocks[0].data.foreach_get("co", c0)
        base = arrays(o, c0.reshape(-1, 3)); targets = []
        for b in keys[o.name].key_blocks[1:]:
            c = np.empty_like(c0); b.data.foreach_get("co", c)
            q = arrays(o, c.reshape(-1, 3))
            targets.append(((q[0] - base[0]) @ world[:3, :3].T, (q[1] - base[1]) @ nrm.T))
        P = base[0] @ world[:3, :3].T + world[:3, 3]; N = base[1] @ nrm.T
        N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
        morphs.append((o.name, P, N, slots[0], targets, np.array(W[o.name])))
        continue
    g = groups.setdefault(np.round(D, 3).tobytes(), {"D": D, "parts": {}})
    for s in np.unique(mat):
        L = slots[min(s, len(slots) - 1)]
        t = np.repeat(mat == s, 3)
        g["parts"].setdefault(L[3], []).append((P[t], N[t], np.tile(linear(L[0]), (t.sum(), 1))))

# ---- GLB ----
buf, views, acc = bytearray(), [], []
def put(a, kind, target=None, mm=False):
    a = np.ascontiguousarray(a)
    while len(buf) % 4: buf.append(0)
    views.append({"buffer": 0, "byteOffset": len(buf), "byteLength": a.nbytes, **({"target": target} if target else {})})
    buf.extend(a.tobytes())
    d = {"bufferView": len(views) - 1, "componentType": {"f": 5126, "I": 5125}[a.dtype.char if a.dtype.char != "L" else "I"],
         "count": len(a), "type": kind}
    if mm: d["min"], d["max"] = np.atleast_1d(a.min(0)).tolist(), np.atleast_1d(a.max(0)).tolist()
    acc.append(d); return len(acc) - 1
def quat(R):
    U, _, Vt = np.linalg.svd(R); R = U @ Vt
    K = np.array([[R[0,0]-R[1,1]-R[2,2], 0, 0, 0], [R[0,1]+R[1,0], R[1,1]-R[0,0]-R[2,2], 0, 0],
                  [R[0,2]+R[2,0], R[1,2]+R[2,1], R[2,2]-R[0,0]-R[1,1], 0],
                  [R[2,1]-R[1,2], R[0,2]-R[2,0], R[1,0]-R[0,1], R[0,0]+R[1,1]+R[2,2]]]) / 3
    w, v = np.linalg.eigh(K); return v[:, -1]
mats = [{"name": "matt", "pbrMetallicRoughness": {"roughnessFactor": .9, "metallicFactor": 0}, "doubleSided": True},
        {"name": "metal", "pbrMetallicRoughness": {"roughnessFactor": .5, "metallicFactor": .35}, "doubleSided": True},
        {"name": "glass", "alphaMode": "BLEND", "pbrMetallicRoughness": {"baseColorFactor": [1, 1, 1, .28], "roughnessFactor": .05, "metallicFactor": 0}, "doubleSided": True},
        {"name": "glow", "emissiveFactor": [1, .62, .3], "pbrMetallicRoughness": {"roughnessFactor": 1, "metallicFactor": 0}}]
mid = {m["name"]: i for i, m in enumerate(mats)}
nodes, meshes, chans, samps = [], [], [], []
times = put(np.array([(f - 1) / 24 for f in frames], "f"), "SCALAR", mm=True)
def anim(node, path, arr, kind):
    samps.append({"input": times, "output": put(arr.astype("f"), kind), "interpolation": "LINEAR"})
    chans.append({"sampler": len(samps) - 1, "target": {"node": node, "path": path}})
YI = np.linalg.inv(Y); tris = 0
for i, g in enumerate(groups.values()):
    allp = np.concatenate([q[0] for v in g["parts"].values() for q in v])
    c = (allp.min(0) + allp.max(0)) / 2
    prims = []
    for k, v in g["parts"].items():
        P, N, C = (np.concatenate([q[j] for q in v]) for j in range(3))
        P = P - c; full = np.round(np.hstack([P * 1e4, N * 100, C * 1000])).astype(np.int64)
        _, first, inv = np.unique(full, axis=0, return_index=True, return_inverse=True)
        tris += len(inv) // 3
        prims.append({"attributes": {"POSITION": put(P[first].astype("f"), "VEC3", 34962, True), "NORMAL": put(N[first].astype("f"), "VEC3", 34962),
                      "COLOR_0": put(C[first].astype("f"), "VEC3", 34962)}, "indices": put(inv.ravel().astype("I"), "SCALAR", 34963), "material": mid[k]})
    meshes.append({"primitives": prims})
    D = np.array([Y @ d @ YI for d in g["D"]])
    T = np.array([d[:3, :3] @ c + d[:3, 3] for d in D]); Q = np.array([quat(d[:3, :3]) for d in D])
    for j in range(1, len(Q)):
        if Q[j] @ Q[j - 1] < 0: Q[j] *= -1
    if Q[A][3] < 0: Q = -Q
    nodes.append({"name": f"g{i}", "mesh": len(meshes) - 1, "translation": T[A].tolist(), "rotation": Q[A].tolist()})
    if np.ptp(T, axis=0).max() > 1e-3: anim(len(nodes) - 1, "translation", T, "VEC3")
    if np.abs(Q @ Q[A]).min() < 1 - 1e-7: anim(len(nodes) - 1, "rotation", Q, "VEC4")
for name, P, N, L, targets, w in morphs:
    prim = {"attributes": {"POSITION": put(P.astype("f"), "VEC3", 34962, True), "NORMAL": put(N.astype("f"), "VEC3", 34962),
            "COLOR_0": put(np.tile(linear(L[0]), (len(P), 1)).astype("f"), "VEC3", 34962)},
            "indices": put(np.arange(len(P), dtype="I"), "SCALAR", 34963), "material": mid["matt"],
            "targets": [{"POSITION": put(dp.astype("f"), "VEC3", 34962, True), "NORMAL": put(dn.astype("f"), "VEC3", 34962)} for dp, dn in targets]}
    tris += len(P) // 3
    meshes.append({"primitives": [prim], "weights": w[A].tolist()}); nodes.append({"name": name, "mesh": len(meshes) - 1})
    anim(len(nodes) - 1, "weights", w.reshape(-1), "SCALAR")
gl = {"asset": {"version": "2.0", "copyright": "Ben Micallef 2026"}, "scene": 0, "scenes": [{"nodes": list(range(len(nodes)))}],
      "nodes": nodes, "meshes": meshes, "materials": mats, "accessors": acc, "bufferViews": views,
      "animations": [{"name": "A B C", "channels": chans, "samplers": samps}], "buffers": [{"byteLength": len(buf)}]}
js = json.dumps(gl, separators=(",", ":")).encode(); js += b" " * (-len(js) % 4); buf += b"\0" * (-len(buf) % 4)
with open(OUT, "wb") as f:
    f.write(struct.pack("<III", 0x46546C67, 2, 28 + len(js) + len(buf)) + struct.pack("<II", len(js), 0x4E4F534A) + js + struct.pack("<II", len(buf), 0x004E4942) + buf)
print(f"{len(objs)} parts, {len(groups)} pieces, {len(morphs)} canvases, {tris} triangles, {len(chans)} channels, {28+len(js)+len(buf)} bytes")
