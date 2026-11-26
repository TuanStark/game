import * as THREE from 'three';
import type { SportType } from '../core/GameConfig';
import { getCharacterById, type CharacterId } from '../data/characters';
import { getPaddleById, type AccessoryId, type PaddleId } from '../data/gear';

export type AnimState =
  | 'idle'
  | 'run'
  | 'jump'
  | 'forehand'
  | 'dink'
  | 'smash'
  | 'dive'
  | 'victory'
  | 'wave';

export interface CharacterRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  paddleMount: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  tail?: THREE.Group;
  ledCtx?: CanvasRenderingContext2D;
  ledTex?: THREE.CanvasTexture;
  baseBodyY: number;
  animState: AnimState;
  animTimer: number;
  swingDuration: number;
}

// ---------- Shared 4-Step Toon Gradient & Warm Ink Outline ----------

let cachedGrad: THREE.DataTexture | null = null;
function getToonGradient(): THREE.DataTexture {
  if (!cachedGrad) {
    const data = new Uint8Array([168, 208, 238, 255]);
    cachedGrad = new THREE.DataTexture(data, 4, 1, THREE.RedFormat);
    cachedGrad.minFilter = THREE.NearestFilter;
    cachedGrad.magFilter = THREE.NearestFilter;
    cachedGrad.needsUpdate = true;
  }
  return cachedGrad;
}

const OUTLINE_INK = new THREE.Color(0x3b2620);
const outlineMatCache = new Map<number, THREE.ShaderMaterial>();

function getOutlineMat(thickness: number): THREE.ShaderMaterial {
  const key = Math.round(thickness * 10000);
  let mat = outlineMatCache.get(key);
  if (!mat) {
    mat = new THREE.ShaderMaterial({
      uniforms: {
        uThickness: { value: thickness },
        uColor: { value: OUTLINE_INK }
      },
      vertexShader: `
        uniform float uThickness;
        void main() {
          vec3 displaced = position + normalize(normal) * uThickness;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        void main() {
          gl_FragColor = vec4(uColor, 1.0);
        }
      `,
      side: THREE.BackSide
    });
    outlineMatCache.set(key, mat);
  }
  return mat;
}

export function makeToonMat(color: number, map?: THREE.Texture): THREE.MeshToonMaterial {
  return new THREE.MeshToonMaterial({
    color: map ? 0xffffff : color,
    map: map ?? null,
    gradientMap: getToonGradient()
  });
}

function addToonMesh(
  parent: THREE.Object3D,
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  outline = 0.015
): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  if (outline > 0) {
    m.add(new THREE.Mesh(geo, getOutlineMat(outline)));
  }
  parent.add(m);
  return m;
}

// ---------- CanvasTextures for Expressive Faces & Outfits ----------

function drawGlossyEye(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  iris = '#4a2e1b',
  lashes = false
): void {
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#2d1c16';
  ctx.lineWidth = lashes ? 5 : 3.5;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, Math.PI * 1.05, Math.PI * 1.95);
  ctx.stroke();

  ctx.fillStyle = iris;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 1, rx * 0.72, ry * 0.78, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#1e110c';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 1.5, rx * 0.42, ry * 0.46, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx - rx * 0.28, cy - ry * 0.28, rx * 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx + rx * 0.22, cy + ry * 0.22, rx * 0.12, 0, Math.PI * 2);
  ctx.fill();
}

function createFaceCanvas(): { c: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  return { c, ctx: c.getContext('2d')! };
}

function makeTex(c: HTMLCanvasElement): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildFaceTexture(id: CharacterId, baseHex: string): THREE.CanvasTexture {
  const { c, ctx } = createFaceCanvas();
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 256);

  if (id === 'bo') {
    ctx.fillStyle = '#5c3a21';
    ctx.fillRect(0, 0, 178, 256);
    ctx.fillRect(334, 0, 178, 256);
    ctx.fillRect(0, 0, 512, 68);
    ctx.beginPath();
    ctx.ellipse(180, 108, 12, 26, 0.15, 0, Math.PI * 2);
    ctx.ellipse(332, 108, 12, 26, -0.15, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#4a2e1b';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(225, 114, 16, Math.PI * 1.15, Math.PI * 1.82);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(287, 114, 16, Math.PI * 1.18, Math.PI * 1.85);
    ctx.stroke();

    drawGlossyEye(ctx, 226, 134, 15, 18, '#6f3e21', true);
    drawGlossyEye(ctx, 286, 134, 15, 18, '#6f3e21', true);

    ctx.fillStyle = 'rgba(255,130,145,0.55)';
    ctx.beginPath();
    ctx.ellipse(202, 158, 14, 8, 0, 0, Math.PI * 2);
    ctx.ellipse(310, 158, 14, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath();
    ctx.moveTo(239, 166);
    ctx.quadraticCurveTo(256, 165, 273, 166);
    ctx.quadraticCurveTo(271, 188, 256, 188);
    ctx.quadraticCurveTo(241, 188, 239, 166);
    ctx.fill();
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.ellipse(256, 181, 10, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'mochi') {
    ctx.fillStyle = '#fff5e4';
    ctx.beginPath();
    ctx.ellipse(256, 174, 48, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d97724';
    [244, 256, 268].forEach((sx, idx) => {
      ctx.beginPath();
      ctx.roundRect(sx - 3.5, idx === 1 ? 82 : 87, 7, idx === 1 ? 26 : 20, 4);
      ctx.fill();
    });
    [128, 144].forEach((sy) => {
      ctx.beginPath();
      ctx.roundRect(172, sy, 22, 6, 3);
      ctx.roundRect(318, sy, 22, 6, 3);
      ctx.fill();
    });
    drawGlossyEye(ctx, 218, 138, 12, 14, '#2d1c16');
    drawGlossyEye(ctx, 294, 138, 12, 14, '#2d1c16');
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.moveTo(250, 150);
    ctx.lineTo(262, 150);
    ctx.lineTo(256, 158);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#3b2620';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(248, 161, 8, 0.1, Math.PI - 0.15);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(264, 161, 8, 0.15, Math.PI - 0.1);
    ctx.stroke();
  } else if (id === 'barnaby') {
    ctx.strokeStyle = '#3b2012';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(212, 108);
    ctx.quadraticCurveTo(224, 101, 236, 107);
    ctx.moveTo(276, 107);
    ctx.quadraticCurveTo(288, 101, 300, 108);
    ctx.stroke();
    drawGlossyEye(ctx, 224, 128, 10, 12, '#2b1910');
    drawGlossyEye(ctx, 288, 128, 10, 12, '#2b1910');
  } else if (id === 'panko') {
    // Panda eye patches
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.ellipse(222, 132, 22, 26, -0.25, 0, Math.PI * 2);
    ctx.ellipse(290, 132, 22, 26, 0.25, 0, Math.PI * 2);
    ctx.fill();
    drawGlossyEye(ctx, 224, 134, 10, 12, '#0f172a');
    drawGlossyEye(ctx, 288, 134, 10, 12, '#0f172a');
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.ellipse(256, 152, 9, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(256, 162, 10, 0.1, Math.PI - 0.1);
    ctx.stroke();
  } else if (id === 'rose') {
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(0, 0, 178, 256);
    ctx.fillRect(334, 0, 178, 256);
    ctx.fillRect(0, 0, 512, 76);
    ctx.fillStyle = 'rgba(244,114,182,0.5)';
    ctx.beginPath();
    ctx.ellipse(205, 158, 14, 8, 0, 0, Math.PI * 2);
    ctx.ellipse(307, 158, 14, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3b2620';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(256, 162, 16, 0.15, Math.PI - 0.15);
    ctx.stroke();
  } else if (id === 'sunny') {
    ctx.fillStyle = '#fffbeb';
    ctx.beginPath();
    ctx.ellipse(256, 174, 52, 32, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(246, 145);
    ctx.lineTo(266, 145);
    ctx.lineTo(260, 92);
    ctx.lineTo(252, 92);
    ctx.closePath();
    ctx.fill();
    drawGlossyEye(ctx, 222, 132, 13, 15, '#3b2620');
    drawGlossyEye(ctx, 290, 132, 13, 15, '#3b2620');
    ctx.fillStyle = '#1e1b18';
    ctx.beginPath();
    ctx.ellipse(256, 152, 9, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Cozy generic animal face (Pomu, Ribbi, Yuzu, Momo, Mallow)
    drawGlossyEye(ctx, 222, 132, 12, 14, '#2d1c16');
    drawGlossyEye(ctx, 290, 132, 12, 14, '#2d1c16');
    ctx.fillStyle = 'rgba(255,130,155,0.52)';
    ctx.beginPath();
    ctx.ellipse(198, 154, 13, 7, 0, 0, Math.PI * 2);
    ctx.ellipse(314, 154, 13, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3b2620';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(256, 155, 11, 0.15, Math.PI - 0.15);
    ctx.stroke();
  }

  return makeTex(c);
}

function createStripedTexture(c1: string, c2: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 === 0 ? c1 : c2;
    ctx.fillRect(0, i * 32, 256, 33);
  }
  return makeTex(c);
}

function createPipLedTexture(): { tex: THREE.CanvasTexture; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 144;
  const ctx = canvas.getContext('2d')!;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  drawPipExpression(ctx, tex, 'happy');
  return { tex, ctx };
}

export function drawPipExpression(
  ctx: CanvasRenderingContext2D,
  tex: THREE.CanvasTexture,
  mood: 'happy' | 'focused' | 'shock' | 'star'
): void {
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 256, 144);
  ctx.strokeStyle = '#5eead4';
  ctx.fillStyle = '#5eead4';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (mood === 'happy') {
    ctx.beginPath();
    ctx.arc(74, 72, 20, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(182, 72, 20, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(128, 86, 14, 0.15, Math.PI - 0.15);
    ctx.stroke();
  } else if (mood === 'focused') {
    ctx.beginPath();
    ctx.moveTo(56, 52);
    ctx.lineTo(90, 70);
    ctx.lineTo(56, 88);
    ctx.moveTo(200, 52);
    ctx.lineTo(166, 70);
    ctx.lineTo(200, 88);
    ctx.stroke();
  } else if (mood === 'shock') {
    ctx.beginPath();
    ctx.arc(76, 68, 20, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(180, 68, 20, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.font = 'bold 46px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('★', 74, 68);
    ctx.fillText('★', 182, 68);
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(128, 90, 15, 0.15, Math.PI - 0.15);
    ctx.stroke();
  }
  tex.needsUpdate = true;
}

// ---------- Paddles & Badminton Rackets ----------

function createRoundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + r);
  s.lineTo(hw, hh - r);
  s.quadraticCurveTo(hw, hh, hw - r, hh);
  s.lineTo(-hw + r, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - r);
  s.lineTo(-hw, -hh + r);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return s;
}

export function buildEquipmentMesh(paddleId: PaddleId, sport: SportType): THREE.Group {
  const def = getPaddleById(paddleId);
  const group = new THREE.Group();

  const handle = addToonMesh(group, new THREE.CylinderGeometry(0.03, 0.034, 0.22, 10), makeToonMat(0x2b2d42), 0.008);
  handle.position.y = 0.11;
  const grip = addToonMesh(group, new THREE.CylinderGeometry(0.036, 0.036, 0.13, 10), makeToonMat(def.accentColor), 0.008);
  grip.position.y = 0.075;

  if (sport === 'badminton') {
    const shaft = addToonMesh(group, new THREE.CylinderGeometry(0.012, 0.014, 0.28, 8), makeToonMat(0x334155), 0.005);
    shaft.position.y = 0.34;
    const hoop = addToonMesh(group, new THREE.TorusGeometry(0.15, 0.016, 8, 20), makeToonMat(def.accentColor), 0.006);
    hoop.scale.set(0.86, 1.15, 1);
    hoop.position.y = 0.62;
    const meshStrings = new THREE.Mesh(
      new THREE.CircleGeometry(0.145, 16),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, side: THREE.DoubleSide })
    );
    meshStrings.scale.set(0.86, 1.15, 1);
    meshStrings.position.y = 0.62;
    group.add(meshStrings);
    return group;
  }

  if (paddleId === 'frying_pan') {
    const pan = addToonMesh(group, new THREE.CylinderGeometry(0.2, 0.18, 0.052, 20), makeToonMat(def.color), 0.012);
    pan.rotation.x = Math.PI / 2;
    pan.position.y = 0.37;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.188, 0.02, 8, 20), makeToonMat(def.accentColor));
    rim.position.set(0, 0.37, 0.02);
    group.add(rim);
  } else if (paddleId === 'cat_paw') {
    const base = addToonMesh(group, new THREE.CylinderGeometry(0.19, 0.18, 0.044, 18), makeToonMat(def.color), 0.012);
    base.rotation.x = Math.PI / 2;
    base.position.y = 0.36;
    const padMat = makeToonMat(0xffffff);
    const bean = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), padMat);
    bean.scale.set(1.2, 0.9, 0.38);
    bean.position.set(0, 0.33, 0.028);
    group.add(bean);
    [-0.08, 0, 0.08].forEach((x, idx) => {
      const toe = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), padMat);
      toe.scale.set(1, 1.15, 0.42);
      toe.position.set(x, idx === 1 ? 0.45 : 0.42, 0.028);
      group.add(toe);
    });
  } else if (paddleId === 'mech_keyboard') {
    const board = addToonMesh(group, new THREE.BoxGeometry(0.31, 0.38, 0.045), makeToonMat(def.color), 0.012);
    board.position.y = 0.39;
    const rgb = [0xff595e, 0xffca3a, 0x8ac926, 0x1982c4, 0x22d3ee, 0xc084fc];
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const key = new THREE.Mesh(
          new THREE.BoxGeometry(0.065, 0.065, 0.024),
          new THREE.MeshBasicMaterial({ color: rgb[(r * 3 + c) % rgb.length] })
        );
        key.position.set((c - 1) * 0.086, 0.29 + r * 0.092, 0.028);
        group.add(key);
      }
    }
  } else {
    const rimShape = createRoundedRectShape(0.31, 0.38, 0.09);
    const rimGeo = new THREE.ExtrudeGeometry(rimShape, {
      depth: 0.032,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.01,
      bevelSegments: 2
    });
    rimGeo.center();
    const rimMesh = addToonMesh(group, rimGeo, makeToonMat(def.accentColor), 0.011);
    rimMesh.position.y = 0.39;

    const faceShape = createRoundedRectShape(0.265, 0.335, 0.075);
    const faceGeo = new THREE.ExtrudeGeometry(faceShape, {
      depth: 0.042,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.005,
      bevelSegments: 2
    });
    faceGeo.center();
    const faceMesh = new THREE.Mesh(faceGeo, makeToonMat(def.color));
    faceMesh.position.y = 0.39;
    group.add(faceMesh);
  }
  return group;
}

function buildAccessory(accId: AccessoryId, head: THREE.Group, body: THREE.Group): void {
  if (accId === 'none') return;
  if (accId === 'sunglasses') {
    const fm = makeToonMat(0x1e293b);
    [-1, 1].forEach((d) => {
      const l = addToonMesh(head, new THREE.BoxGeometry(0.145, 0.08, 0.038), fm, 0.007);
      l.position.set(d * 0.095, 0.02, 0.31);
    });
  } else if (accId === 'crown') {
    const cm = makeToonMat(0xfbbf24);
    const b = addToonMesh(head, new THREE.CylinderGeometry(0.135, 0.115, 0.085, 10), cm, 0.009);
    b.position.y = 0.35;
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const s = addToonMesh(head, new THREE.ConeGeometry(0.04, 0.085, 6), cm, 0.007);
      s.position.set(Math.cos(a) * 0.095, 0.42, Math.sin(a) * 0.095);
    }
  } else if (accId === 'angel_wings') {
    [-1, 1].forEach((d) => {
      const w = addToonMesh(body, new THREE.BoxGeometry(0.3, 0.16, 0.048), makeToonMat(0xf8fafc), 0.009);
      w.position.set(d * 0.26, 0.1, -0.23);
      w.rotation.z = d * 0.35;
      w.rotation.y = -d * 0.3;
    });
  } else if (accId === 'pineapple_pack') {
    const p = addToonMesh(body, new THREE.SphereGeometry(0.17, 12, 10), makeToonMat(0xfacc15), 0.011);
    p.scale.set(0.95, 1.25, 0.75);
    p.position.set(0, 0.04, -0.24);
    const lv = addToonMesh(body, new THREE.ConeGeometry(0.1, 0.17, 6), makeToonMat(0x22c55e), 0.009);
    lv.position.set(0, 0.28, -0.24);
  }
}

function buildSneaker(shoeColor: number, soleColor: number, laceColor: number, sx = 1, sz = 1): THREE.Group {
  const g = new THREE.Group();
  const sole = addToonMesh(g, new THREE.BoxGeometry(0.16 * sx, 0.048, 0.24 * sz), makeToonMat(soleColor), 0.009);
  sole.position.set(0, -0.024, 0.03);
  const upper = addToonMesh(g, new THREE.CapsuleGeometry(0.07 * sx, 0.085 * sz, 6, 10), makeToonMat(shoeColor), 0.01);
  upper.rotation.x = Math.PI / 2;
  upper.position.set(0, 0.02, 0.035);
  const lace = new THREE.Mesh(new THREE.BoxGeometry(0.078 * sx, 0.02, 0.05), makeToonMat(laceColor));
  lace.position.set(0, 0.07, 0.04);
  g.add(lace);
  return g;
}

export function buildCharacterRig(opts: {
  characterId: CharacterId;
  paddleId: PaddleId;
  accessoryId: AccessoryId;
  sport: SportType;
}): CharacterRig {
  const def = getCharacterById(opts.characterId);
  const root = new THREE.Group();
  const id = opts.characterId;

  const isBear = id === 'barnaby' || id === 'panko';
  const isCat = id === 'mochi';
  const isRobot = id === 'pip';
  const baseBodyY = isBear ? 0.69 : isRobot ? 0.54 : 0.62;

  const bodyGroup = new THREE.Group();
  bodyGroup.position.y = baseBodyY;
  root.add(bodyGroup);

  const pri = def.palette.primary;
  const sec = def.palette.secondary;
  const skin = def.palette.skin;
  const skinHex = '#' + (id === 'bo' || id === 'rose' ? skin : pri).toString(16).padStart(6, '0');

  // Torso
  if (id === 'barnaby') {
    const tankTex = createStripedTexture('#5b9bd5', '#ffffff');
    const torso = addToonMesh(bodyGroup, new THREE.CapsuleGeometry(0.31, 0.34, 10, 16), makeToonMat(0xffffff, tankTex), 0.016);
    torso.scale.set(1.06, 1, 0.96);
    const belly = addToonMesh(bodyGroup, new THREE.CylinderGeometry(0.32, 0.27, 0.19, 16), makeToonMat(pri), 0.015);
    belly.position.y = -0.18;
  } else if (isRobot) {
    const torso = addToonMesh(bodyGroup, new THREE.SphereGeometry(0.24, 16, 14), makeToonMat(pri), 0.014);
    torso.scale.set(1, 1.08, 0.95);
    const collar = addToonMesh(bodyGroup, new THREE.TorusGeometry(0.18, 0.034, 8, 18), makeToonMat(sec), 0.009);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.2;
    const belt = addToonMesh(bodyGroup, new THREE.CylinderGeometry(0.21, 0.17, 0.12, 16), makeToonMat(sec), 0.011);
    belt.position.y = -0.15;
    const badge = addToonMesh(bodyGroup, new THREE.CylinderGeometry(0.06, 0.06, 0.028, 12), makeToonMat(0xfacc15), 0.007);
    badge.rotation.x = Math.PI / 2;
    badge.position.set(0, 0.04, 0.22);
  } else {
    const shirtCol = isCat ? sec : id === 'panko' ? 0x4ade80 : pri;
    const shirt = addToonMesh(bodyGroup, new THREE.CylinderGeometry(0.21, 0.25, 0.33, 16), makeToonMat(shirtCol), 0.014);
    shirt.position.y = 0.03;
    const lowerCol = isCat ? pri : sec;
    const lower = addToonMesh(bodyGroup, new THREE.CylinderGeometry(0.24, 0.22, 0.17, 16), makeToonMat(lowerCol), 0.013);
    lower.position.y = -0.17;
  }

  // Head
  const headGroup = new THREE.Group();
  headGroup.position.y = isBear ? 0.54 : isRobot ? 0.42 : 0.46;
  bodyGroup.add(headGroup);

  const headRadius = isBear ? 0.33 : isCat ? 0.31 : isRobot ? 0.28 : 0.3;
  let ledCtx: CanvasRenderingContext2D | undefined;
  let ledTex: THREE.CanvasTexture | undefined;

  if (isRobot) {
    const helmet = addToonMesh(headGroup, new THREE.SphereGeometry(headRadius, 20, 16), makeToonMat(pri), 0.015);
    helmet.scale.set(1.16, 0.96, 1);
    [-1, 1].forEach((dir) => {
      const pod = addToonMesh(headGroup, new THREE.CylinderGeometry(0.082, 0.082, 0.055, 12), makeToonMat(sec), 0.009);
      pod.rotation.z = Math.PI / 2;
      pod.position.set(dir * headRadius * 1.15, 0.01, 0);
      const ant = addToonMesh(headGroup, new THREE.CapsuleGeometry(0.015, 0.11, 4, 8), makeToonMat(sec), 0.007);
      ant.position.set(dir * headRadius * 1.18, 0.125, 0);
    });
    const bezel = addToonMesh(headGroup, new THREE.BoxGeometry(0.41, 0.24, 0.058), makeToonMat(0x111827), 0.009);
    bezel.position.set(0, -0.01, headRadius * 0.86);
    const led = createPipLedTexture();
    ledCtx = led.ctx;
    ledTex = led.tex;
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.37, 0.2), new THREE.MeshBasicMaterial({ map: ledTex }));
    screen.position.set(0, -0.02, headRadius * 0.99);
    headGroup.add(screen);
    const visorBand = addToonMesh(headGroup, new THREE.TorusGeometry(headRadius * 0.92, 0.034, 8, 20), makeToonMat(0xfb923c), 0.009);
    visorBand.rotation.x = Math.PI / 2 + 0.1;
    visorBand.position.set(0, 0.19, 0.01);
    const visorBrim = addToonMesh(
      headGroup,
      new THREE.CylinderGeometry(0.24, 0.26, 0.034, 14, 1, false, -Math.PI * 0.38, Math.PI * 0.76),
      makeToonMat(0xfb923c),
      0.009
    );
    visorBrim.position.set(0, 0.17, 0.13);
    visorBrim.rotation.x = 0.08;
  } else {
    const faceTex = buildFaceTexture(id, skinHex);
    const headMesh = addToonMesh(headGroup, new THREE.SphereGeometry(headRadius, 22, 18), makeToonMat(0xffffff, faceTex), 0.016);
    headMesh.rotation.y = -Math.PI / 2;
    if (isCat) headMesh.scale.set(1, 0.92, 1.07);
  }

  let tail: THREE.Group | undefined;

  if (id === 'bo') {
    [-1, 1].forEach((dir) => {
      const ear = addToonMesh(headGroup, new THREE.SphereGeometry(0.06, 8, 8), makeToonMat(skin), 0.009);
      ear.scale.set(0.65, 1, 0.8);
      ear.position.set(dir * headRadius * 0.96, -0.02, 0);
    });
    const hairMat = makeToonMat(0x5c3a21);
    [
      [-0.1, 0.13, 0.25, 0.28],
      [-0.01, 0.145, 0.265, -0.08],
      [0.09, 0.13, 0.25, -0.32]
    ].forEach(([hx, hy, hz, rz]) => {
      const tuft = addToonMesh(headGroup, new THREE.ConeGeometry(0.046, 0.095, 7), hairMat, 0.006);
      tuft.position.set(hx, hy, hz);
      tuft.rotation.x = 0.85;
      tuft.rotation.z = rz;
    });
    const capDome = addToonMesh(
      headGroup,
      new THREE.SphereGeometry(headRadius * 1.06, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.54),
      makeToonMat(0x5c78b8),
      0.012
    );
    capDome.position.y = 0.05;
    capDome.rotation.x = -0.16;
    const brim = addToonMesh(
      headGroup,
      new THREE.CylinderGeometry(0.24, 0.25, 0.034, 14, 1, false, Math.PI * 0.62, Math.PI * 0.76),
      makeToonMat(0x4b64a1),
      0.01
    );
    brim.position.set(0, 0.06, -headRadius * 0.68);
    brim.rotation.x = -0.15;
    const strap = addToonMesh(headGroup, new THREE.BoxGeometry(0.135, 0.036, 0.04), makeToonMat(0x4a2e1b), 0.006);
    strap.position.set(0, 0.185, headRadius * 0.88);
  } else if (id === 'mochi' || id === 'sunny') {
    [-1, 1].forEach((dir) => {
      const ear = addToonMesh(headGroup, new THREE.ConeGeometry(0.092, 0.18, 9), makeToonMat(pri), 0.011);
      ear.position.set(dir * 0.18, headRadius * 0.84, 0.01);
      ear.rotation.z = -dir * 0.24;
      const inner = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.1, 7), makeToonMat(0xfda4af));
      inner.position.set(dir * 0.18, headRadius * 0.81, 0.05);
      inner.rotation.z = -dir * 0.24;
      headGroup.add(inner);
    });
    if (isCat) {
      const band = addToonMesh(headGroup, new THREE.TorusGeometry(headRadius * 0.98, 0.036, 8, 22), makeToonMat(0xf48fb1), 0.01);
      band.rotation.x = Math.PI / 2 + 0.06;
      band.position.y = 0.11;
    }
    tail = new THREE.Group();
    tail.position.set(0, -0.15, -0.22);
    const ts = addToonMesh(tail, new THREE.CapsuleGeometry(0.044, 0.22, 6, 8), makeToonMat(isCat ? pri : 0xfffbeb), 0.01);
    ts.position.set(0, 0.1, -0.08);
    ts.rotation.x = -0.85;
    bodyGroup.add(tail);
  } else if (isBear) {
    const earCol = id === 'panko' ? 0x1e293b : pri;
    [-1, 1].forEach((dir) => {
      const ear = addToonMesh(headGroup, new THREE.SphereGeometry(0.092, 10, 10), makeToonMat(earCol), 0.011);
      ear.position.set(dir * 0.24, headRadius * 0.8, 0);
    });
    if (id === 'barnaby') {
      const snout = addToonMesh(headGroup, new THREE.SphereGeometry(0.135, 12, 10), makeToonMat(0xd99b66), 0.011);
      snout.scale.set(1.25, 0.88, 0.9);
      snout.position.set(0, -0.08, headRadius * 0.85);
      const nose = addToonMesh(headGroup, new THREE.SphereGeometry(0.046, 8, 8), makeToonMat(0x2d1c16), 0.007);
      nose.position.set(0, -0.02, headRadius * 1.18);
      const band = addToonMesh(headGroup, new THREE.TorusGeometry(headRadius * 0.97, 0.035, 8, 22), makeToonMat(0xef4444), 0.01);
      band.rotation.x = Math.PI / 2 + 0.08;
      band.position.y = 0.14;
    }
  } else if (id === 'pomu') {
    // Tall bunny ears + pink headband + fluffy bunny tail
    [-1, 1].forEach((dir) => {
      const ear = addToonMesh(headGroup, new THREE.CapsuleGeometry(0.068, 0.26, 6, 10), makeToonMat(0xfff5f5), 0.011);
      ear.position.set(dir * 0.14, headRadius + 0.14, 0);
      ear.rotation.z = -dir * 0.12;
      const inner = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.18, 4, 8), makeToonMat(0xfda4af));
      inner.position.set(dir * 0.14, headRadius + 0.14, 0.045);
      inner.rotation.z = -dir * 0.12;
      headGroup.add(inner);
    });
    const band = addToonMesh(headGroup, new THREE.TorusGeometry(headRadius * 0.98, 0.034, 8, 22), makeToonMat(0xf472b6), 0.01);
    band.rotation.x = Math.PI / 2;
    band.position.y = 0.12;
    tail = new THREE.Group();
    tail.position.set(0, -0.15, -0.24);
    addToonMesh(tail, new THREE.SphereGeometry(0.09, 10, 10), makeToonMat(0xffffff), 0.01);
    bodyGroup.add(tail);
  } else if (id === 'ribbi') {
    // Frog eyes on top of head!
    [-1, 1].forEach((dir) => {
      const bump = addToonMesh(headGroup, new THREE.SphereGeometry(0.095, 10, 10), makeToonMat(0x4ade80), 0.01);
      bump.position.set(dir * 0.15, headRadius * 0.82, 0.06);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), makeToonMat(0x1e293b));
      pupil.position.set(dir * 0.15, headRadius * 0.84, 0.14);
      headGroup.add(pupil);
    });
  } else if (id === 'yuzu') {
    const bill = addToonMesh(headGroup, new THREE.SphereGeometry(0.095, 10, 8), makeToonMat(0xf97316), 0.009);
    bill.scale.set(1.3, 0.6, 1.1);
    bill.position.set(0, -0.05, headRadius * 0.95);
  } else if (id === 'momo') {
    [-1, 1].forEach((dir) => {
      for (let i = 0; i < 3; i++) {
        const frill = addToonMesh(headGroup, new THREE.CapsuleGeometry(0.025, 0.11, 4, 6), makeToonMat(0xe879f9), 0.007);
        frill.position.set(dir * (headRadius + 0.05), 0.06 - i * 0.07, 0);
        frill.rotation.z = dir * (0.9 + i * 0.25);
      }
    });
  } else if (id === 'mallow') {
    const woolMat = makeToonMat(0xffffff);
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const puff = addToonMesh(headGroup, new THREE.SphereGeometry(0.11, 8, 8), woolMat, 0.009);
      puff.position.set(Math.cos(ang) * 0.18, headRadius * 0.78, Math.sin(ang) * 0.16);
    }
  } else if (id === 'rose') {
    const hair = addToonMesh(
      headGroup,
      new THREE.SphereGeometry(headRadius * 1.04, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.54),
      makeToonMat(0xe2e8f0),
      0.011
    );
    hair.position.y = 0.03;
    const bun = addToonMesh(headGroup, new THREE.SphereGeometry(0.125, 10, 10), makeToonMat(0xe2e8f0), 0.011);
    bun.position.set(0, headRadius + 0.06, -0.07);
    if (opts.accessoryId !== 'sunglasses') {
      [-1, 1].forEach((dir) => {
        const lens = addToonMesh(headGroup, new THREE.CylinderGeometry(0.08, 0.08, 0.03, 12), makeToonMat(0x9333ea), 0.008);
        lens.rotation.x = Math.PI / 2;
        lens.position.set(dir * 0.095, 0.02, headRadius * 0.95);
      });
    }
  }

  // Arms
  const armOffsetX = isBear ? 0.38 : 0.28;
  const armCol = isRobot || isBear || isCat || id === 'pomu' ? pri : skin;
  const makeArm = (dir: -1 | 1) => {
    const arm = new THREE.Group();
    arm.position.set(dir * armOffsetX, 0.13, 0);
    const sleeve = addToonMesh(arm, new THREE.CylinderGeometry(0.066, 0.085, 0.11, 10), makeToonMat(isCat ? sec : pri), 0.009);
    sleeve.position.set(dir * 0.01, -0.02, 0);
    sleeve.rotation.z = -dir * 0.18;
    const limb = addToonMesh(arm, new THREE.CapsuleGeometry(isBear ? 0.09 : 0.066, 0.15, 6, 8), makeToonMat(armCol), 0.011);
    limb.position.y = -0.12;
    bodyGroup.add(arm);
    return arm;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  const paddleMount = new THREE.Group();
  paddleMount.position.set(0, -0.22, 0.05);
  paddleMount.rotation.x = Math.PI / 2.2;
  paddleMount.add(buildEquipmentMesh(opts.paddleId, opts.sport));
  rightArm.add(paddleMount);

  // Legs + Sneakers
  const legSpread = isBear ? 0.14 : 0.115;
  const makeLeg = (dir: -1 | 1) => {
    const leg = new THREE.Group();
    leg.position.set(dir * legSpread, -0.26, 0);
    if (isRobot) {
      const foot = addToonMesh(leg, new THREE.CapsuleGeometry(0.064, 0.08, 6, 8), makeToonMat(0x334155), 0.01);
      foot.rotation.x = Math.PI / 2;
      foot.position.set(0, -0.2, 0.02);
    } else {
      const limb = addToonMesh(
        leg,
        new THREE.CapsuleGeometry(isBear ? 0.08 : 0.062, isBear ? 0.14 : 0.13, 6, 8),
        makeToonMat(isBear || isCat ? pri : skin),
        0.01
      );
      limb.position.y = -0.11;
      const shoe = isCat
        ? buildSneaker(0xffffff, 0xf9a8d4, 0xf472b6, 1.22, 1.18)
        : isBear
          ? buildSneaker(0xef4444, 0xffffff, 0xffffff, 1.12, 1.08)
          : buildSneaker(0xffffff, 0x3b82f6, 0xfde047, 1.0, 1.0);
      shoe.position.set(0, isBear ? -0.34 : -0.28, 0.01);
      leg.add(shoe);
    }
    bodyGroup.add(leg);
    return leg;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  buildAccessory(opts.accessoryId, headGroup, bodyGroup);

  return {
    root,
    bodyGroup,
    headGroup,
    leftArm,
    rightArm,
    paddleMount,
    leftLeg,
    rightLeg,
    tail,
    ledCtx,
    ledTex,
    baseBodyY,
    animState: 'idle',
    animTimer: 0,
    swingDuration: 0.28
  };
}

export function triggerCharacterAnim(rig: CharacterRig, state: AnimState, duration = 0.28): void {
  rig.animState = state;
  rig.animTimer = duration;
  rig.swingDuration = duration;
  if (rig.ledCtx && rig.ledTex) {
    const mood =
      state === 'smash' || state === 'victory'
        ? 'star'
        : state === 'forehand' || state === 'dink' || state === 'dive'
          ? 'focused'
          : 'happy';
    drawPipExpression(rig.ledCtx, rig.ledTex, mood);
  }
}

export function updateCharacterAnim(
  rig: CharacterRig,
  dt: number,
  moveSpeed: number,
  elapsedTime: number,
  extraHeightY = 0
): void {
  if (rig.animTimer > 0) {
    rig.animTimer = Math.max(0, rig.animTimer - dt);
    if (rig.animTimer === 0 && rig.animState !== 'victory') {
      rig.animState = moveSpeed > 0.35 ? 'run' : 'idle';
      if (rig.ledCtx && rig.ledTex) drawPipExpression(rig.ledCtx, rig.ledTex, 'happy');
    }
  } else if (rig.animState !== 'victory') {
    rig.animState = moveSpeed > 0.35 ? 'run' : 'idle';
  }

  let targetBodyY = rig.baseBodyY + extraHeightY;
  let targetBodyRotX = 0;
  let targetBodyRotY = 0;
  let targetRightArmX = -0.35;
  let targetRightArmZ = 0.22;
  let targetLeftArmX = 0.12;
  let targetLegCycle = 0;

  if (rig.animState === 'idle') {
    targetBodyY += Math.sin(elapsedTime * 3.8) * 0.032;
    targetRightArmX = -0.4 + Math.sin(elapsedTime * 3.8) * 0.08;
    targetLeftArmX = 0.15 + Math.cos(elapsedTime * 3.8) * 0.08;
  } else if (rig.animState === 'run') {
    const rp = elapsedTime * 14;
    targetBodyY += Math.abs(Math.sin(rp)) * 0.08;
    targetLegCycle = Math.sin(rp) * 0.65;
    targetLeftArmX = -targetLegCycle * 0.7;
    targetRightArmX = -0.4 + targetLegCycle * 0.35;
  } else if (rig.animState === 'jump') {
    targetRightArmX = -1.6;
    targetLeftArmX = -1.1;
  } else if (rig.animState === 'forehand' || rig.animState === 'dink') {
    const t = 1 - rig.animTimer / Math.max(0.01, rig.swingDuration);
    const swing = Math.sin(t * Math.PI);
    targetBodyRotY = -0.5 * swing;
    targetRightArmX = -1.35 * swing - 0.2;
    targetRightArmZ = 0.85 * swing;
  } else if (rig.animState === 'smash') {
    const t = 1 - rig.animTimer / Math.max(0.01, rig.swingDuration);
    targetRightArmX = -2.4 + t * 2.2;
    targetLeftArmX = -0.8;
  } else if (rig.animState === 'dive') {
    targetBodyRotX = 1.05;
    targetBodyY = 0.36;
    targetRightArmX = -2.2;
    targetLeftArmX = -1.6;
  } else if (rig.animState === 'victory') {
    targetBodyY += Math.abs(Math.sin(elapsedTime * 7)) * 0.32;
    targetRightArmX = -2.5;
    targetLeftArmX = -2.5;
    targetBodyRotY = Math.sin(elapsedTime * 3.5) * 0.35;
  } else if (rig.animState === 'wave') {
    targetBodyY += Math.abs(Math.sin(elapsedTime * 6)) * 0.1;
    targetLeftArmX = -2.4 + Math.sin(elapsedTime * 12) * 0.45;
  }

  const lerp = Math.min(1, dt * 18);
  rig.bodyGroup.position.y += (targetBodyY - rig.bodyGroup.position.y) * lerp;
  rig.bodyGroup.rotation.x += (targetBodyRotX - rig.bodyGroup.rotation.x) * lerp;
  rig.bodyGroup.rotation.y += (targetBodyRotY - rig.bodyGroup.rotation.y) * lerp;
  rig.rightArm.rotation.x += (targetRightArmX - rig.rightArm.rotation.x) * lerp;
  rig.rightArm.rotation.z += (targetRightArmZ - rig.rightArm.rotation.z) * lerp;
  rig.leftArm.rotation.x += (targetLeftArmX - rig.leftArm.rotation.x) * lerp;
  rig.leftLeg.rotation.x += (targetLegCycle - rig.leftLeg.rotation.x) * lerp;
  rig.rightLeg.rotation.x += (-targetLegCycle - rig.rightLeg.rotation.x) * lerp;

  if (rig.tail) {
    rig.tail.rotation.z = Math.sin(elapsedTime * 9) * 0.35;
  }
}

