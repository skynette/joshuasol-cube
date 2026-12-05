"use client";
import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import { BufferGeometry, Float32BufferAttribute, Group, Matrix4, Mesh, MeshStandardMaterial, PlaneGeometry, Quaternion, Vector3 } from "three";
import { cubieMatrices, explodeOffset, explodeTilt, FACE_N, HOMES, SP, type Face } from "./moves";
import { getLogos, getLooks, type CubeFinish } from "./materials";
import { poseAt } from "@/journey/tracks";
import { resolveAnchor, tryAnchor } from "@/journey/anchors";
import { damp, rangeZone, buyWeight, smooth } from "@/journey/weights";
import type { Resolved } from "@/journey/tracks";
import { state } from "@/journey/state";

const UP = new Vector3(0, 1, 0);
const CS = 0.985;
const FACES = Object.keys(FACE_N) as Face[];

type Piece = { group: Group; body: Mesh; stickers: { mesh: Mesh; face: Face }[]; logo?: Mesh };

/** Meshopt quantization stores geometry in normalised ints with the real scale on the node. Bake the node
 *  transform into float geometry so the parts can be placed freely. */
function bake(node: Mesh): BufferGeometry {
  node.updateWorldMatrix(true, false);
  const src = node.geometry;
  const geo = new BufferGeometry();
  for (const name of ["position", "normal"] as const) {
    const a = src.getAttribute(name);
    const f = new Float32Array(a.count * 3);
    for (let i = 0; i < a.count; i++) { f[i * 3] = a.getX(i); f[i * 3 + 1] = a.getY(i); f[i * 3 + 2] = a.getZ(i); }
    geo.setAttribute(name, new Float32BufferAttribute(f, 3));
  }
  if (src.index) geo.setIndex(src.index.clone());
  geo.applyMatrix4(node.matrixWorld);
  geo.computeBoundingSphere();
  return geo;
}

export function HeroCube() {
  const { nodes } = useGLTF("/models/cubie.glb", false, true) as unknown as { nodes: Record<string, Mesh> };
  const camera = useThree((s) => s.camera);
  const root = useRef<Group>(null);
  const last = useRef({ solve: -1, explode: -1, finish: "" as string });
  const w = useRef({ sel: 0, away: 0, dim: 0, focus: null as Resolved | null });

  const geos = useMemo(() => ({ body: bake(nodes.body), sticker: bake(nodes.sticker), tile: bake(nodes.tile) }), [nodes]);
  const pieces = useMemo<Piece[]>(() => {
    const looks = getLooks(), logos = getLogos();
    const logoGeo = new PlaneGeometry(0.82, 0.82).rotateX(-Math.PI / 2);
    return HOMES.map((home) => {
      const group = new Group();
      group.matrixAutoUpdate = false;
      const body = new Mesh(geos.body, looks.classic.body);
      group.add(body);
      const stickers: Piece["stickers"] = [];
      for (const face of FACES) {
        const n = FACE_N[face];
        if (Math.round(home.dot(n) / SP) !== 1) continue;
        const mesh = new Mesh(geos.sticker, looks.classic.stickers[face]);
        mesh.quaternion.copy(new Quaternion().setFromUnitVectors(UP, n));
        mesh.position.copy(n).multiplyScalar(CS / 2 + 0.0005);
        group.add(mesh);
        stickers.push({ mesh, face });
      }
      let logo: Mesh | undefined;
      if (home.x === 0 && home.z === 0 && home.y > 0) {
        logo = new Mesh(logoGeo, new MeshStandardMaterial({ map: logos.dark, transparent: true, roughness: 0.45, depthWrite: false }));
        logo.position.y = CS / 2 + 0.03 + 0.0012;
        group.add(logo);
      }
      return { group, body, stickers, logo };
    });
  }, [geos]);

  const m = useMemo(() => new Matrix4(), []);
  const pos = useMemo(() => new Vector3(), []);
  const q = useMemo(() => new Quaternion(), []);
  const scl = useMemo(() => new Vector3(), []);
  const tq = useMemo(() => new Quaternion(), []);

  useFrame(({ clock }, dt) => {
    const g = root.current;
    if (!g) return;
    const f = clock.elapsedTime; // one anchor lookup per element per frame
    const pose = poseAt(state.g, state.layout, (id) => resolveAnchor(id, camera, f));
    // clicks blend on top of the scroll pose: tapped in the range → to the focus view; another puzzle
    // picked in the buy section → step aside for it
    const W = w.current;
    W.sel = damp(W.sel, state.selected === "c3" ? 1 : 0, 7, dt);
    W.away = damp(W.away, state.buyPick === "c3" ? 0 : 1, 7, dt);
    W.dim = damp(W.dim, state.selected && state.selected !== "c3" ? 1 : 0, 9, dt);
    const focus = tryAnchor("range-focus", camera, f);
    if (focus) W.focus = focus;
    const sel = W.sel * rangeZone(state.g);
    if (sel > 0.001 && W.focus) {
      const F = W.focus, fit = F.length === 4 ? F[3] : 1;
      pose.pos = [pose.pos[0] + (F[0] - pose.pos[0]) * sel, pose.pos[1] + (F[1] - pose.pos[1]) * sel, 0];
      pose.scale += (fit * 0.82 - pose.scale) * sel;
      pose.rot = [pose.rot[0], pose.rot[1] + sel * clock.elapsedTime * 0.25, pose.rot[2]];
    }
    const hide = Math.max(W.away * buyWeight(state.g), W.dim * rangeZone(state.g));
    g.visible = hide < 0.99;
    g.position.set(pose.pos[0], pose.pos[1], pose.pos[2]);
    g.scale.setScalar(pose.scale * (1 - hide * 0.999));
    // drag-to-spin only counts inside the finishes section, faded in and out so it never jumps
    const sw = smooth(4.05, 4.25, state.g) * (1 - smooth(4.85, 5.05, state.g));
    // idle: a slow sway so the cube never sits dead still; off in the box and on the desk, where it rests
    const t = clock.elapsedTime, idle = smooth(0.6, 0.9, state.g) * (1 - smooth(5.0, 5.2, state.g) + smooth(5.9, 6.1, state.g));
    g.rotation.set(pose.rot[0] + state.spin[0] * sw + Math.sin(t * 0.5) * 0.035 * idle, pose.rot[1] + state.spin[1] * sw + Math.sin(t * 0.31) * 0.08 * idle, pose.rot[2]);
    g.position.y += Math.sin(t * 0.7) * 0.04 * idle * pose.scale;

    const L = last.current;
    if (pose.solve !== L.solve || pose.explode !== L.explode) {
      L.solve = pose.solve; L.explode = pose.explode;
      const mats = cubieMatrices(pose.solve);
      pieces.forEach((p, i) => {
        if (pose.explode > 0) {
          mats[i].decompose(pos, q, scl);
          pos.add(explodeOffset(HOMES[i], pose.explode, i));
          tq.setFromAxisAngle(explodeTilt(i), 0.55 * pose.explode);
          m.compose(pos, tq.multiply(q), scl);
          p.group.matrix.copy(m);
        } else p.group.matrix.copy(mats[i]);
        p.group.matrixWorldNeedsUpdate = true;
      });
    }
    const finish = (state.finish === "standard" ? "classic" : state.finish) as CubeFinish;
    if (finish !== L.finish) {
      L.finish = finish;
      const look = getLooks()[finish], logos = getLogos();
      for (const p of pieces) {
        p.body.material = look.body;
        for (const s of p.stickers) {
          s.mesh.material = look.stickers[s.face];
          s.mesh.geometry = look.tile ? geos.tile : geos.sticker;
        }
        if (p.logo) {
          (p.logo.material as MeshStandardMaterial).map = logos[look.logo];
          p.logo.position.y = CS / 2 + (look.tile ? 0.03 : 0.018) + 0.0012;
        }
      }
    }
  });

  return (
    <group ref={root}>
      {pieces.map((p, i) => <primitive key={i} object={p.group} />)}
    </group>
  );
}

useGLTF.preload("/models/cubie.glb", false, true);
