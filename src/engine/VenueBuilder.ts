import * as THREE from 'three';
import { SPORT_CONFIGS, type MatchMode, type SportType } from '../core/GameConfig';
import { getVenueById, type VenueId } from '../data/venues';

export interface BuiltVenue {
  group: THREE.Group;
  update: (elapsed: number, celebrating: boolean) => void;
}

function createParquetTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#efc084';
  ctx.fillRect(0, 0, 512, 512);

  const plankH = 32;
  const plankW = 128;
  const shades = ['#eebc7f', '#f4c78d', '#e8b475', '#f7cf97'];
  for (let row = 0; row < 16; row++) {
    const offset = (row % 2) * 64;
    for (let col = -1; col < 5; col++) {
      ctx.fillStyle = shades[(row * 3 + col + 4) % shades.length];
      ctx.fillRect(col * plankW + offset, row * plankH, plankW - 2, plankH - 2);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createNetTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 64, 64);
  ctx.strokeStyle = 'rgba(255,255,255,0.72)';
  ctx.lineWidth = 4;
  for (let i = 0; i <= 64; i += 16) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 64);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(64, i);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(22, 4);
  return tex;
}

function createBannerTexture(text: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#2b2042';
  ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px Fredoka, Nunito, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 32);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSakuraTree(leafColor: number, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18 * scale, 0.25 * scale, 1.5 * scale, 8),
    new THREE.MeshToonMaterial({ color: 0x8d5524 })
  );
  trunk.position.y = 0.75 * scale;
  trunk.castShadow = true;
  g.add(trunk);

  const puffs: [number, number, number, number][] = [
    [0, 1.9, 0, 0.9],
    [-0.65, 1.7, 0.2, 0.65],
    [0.65, 1.75, -0.1, 0.68],
    [0, 1.75, 0.55, 0.62],
    [0, 2.3, -0.15, 0.64]
  ];
  const mat = new THREE.MeshToonMaterial({ color: leafColor });
  puffs.forEach(([x, y, z, r]) => {
    const s = new THREE.Mesh(new THREE.SphereGeometry(r * scale, 12, 10), mat);
    s.position.set(x * scale, y * scale, z * scale);
    s.castShadow = true;
    g.add(s);
  });
  return g;
}

function createSpectatorBlob(color: number): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.24, 0.28, 6, 10),
    new THREE.MeshToonMaterial({ color })
  );
  body.position.y = 0.32;
  body.castShadow = true;
  g.add(body);

  // Cute ears
  [-1, 1].forEach((d) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), new THREE.MeshToonMaterial({ color }));
    ear.position.set(d * 0.14, 0.64, 0);
    g.add(ear);
  });

  // Eyes facing the court
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1e293b });
  [-1, 1].forEach((d) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 6), eyeMat);
    eye.position.set(d * 0.08, 0.45, 0.22);
    g.add(eye);
  });
  return g;
}

export function buildVenue(venueId: VenueId, sport: SportType, mode: MatchMode): BuiltVenue {
  const def = getVenueById(venueId);
  const rules = SPORT_CONFIGS[sport];
  const group = new THREE.Group();
  const animFns: ((t: number, celebrating: boolean) => void)[] = [];

  // Lighting
  const hemi = new THREE.HemisphereLight(0xffffff, def.surroundColor, 1.05);
  group.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff9eb, 1.15);
  sun.position.set(7, 15, 9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 38;
  sun.shadow.camera.left = -11;
  sun.shadow.camera.right = 11;
  sun.shadow.camera.top = 12;
  sun.shadow.camera.bottom = -12;
  group.add(sun);

  // Floor surround
  const floorMat =
    venueId === 'blossom_gym'
      ? new THREE.MeshStandardMaterial({ map: createParquetTexture(), roughness: 0.6 })
      : new THREE.MeshStandardMaterial({ color: def.surroundColor, roughness: 0.85 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(54, 54), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.02;
  floor.receiveShadow = true;
  group.add(floor);

  // Playing court dimensions
  const activeHalfW = rules.halfW + (mode === '2v2' ? rules.doublesExtraW : 0);
  const fullW = activeHalfW * 2;
  const fullL = rules.courtLength;

  // Bordered green court pad
  const padMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(fullW + 1.4, fullL + 1.6),
    new THREE.MeshStandardMaterial({ color: def.kitchenColor, roughness: 0.65 })
  );
  padMesh.rotation.x = -Math.PI / 2;
  padMesh.position.y = 0.004;
  padMesh.receiveShadow = true;
  group.add(padMesh);

  const courtMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(fullW, fullL),
    new THREE.MeshStandardMaterial({ color: def.courtColor, roughness: 0.6 })
  );
  courtMesh.rotation.x = -Math.PI / 2;
  courtMesh.position.y = 0.008;
  courtMesh.receiveShadow = true;
  group.add(courtMesh);

  if (sport === 'pickleball') {
    const kitchen = new THREE.Mesh(
      new THREE.PlaneGeometry(fullW, rules.kitchenDepth * 2),
      new THREE.MeshStandardMaterial({ color: def.kitchenColor, roughness: 0.58 })
    );
    kitchen.rotation.x = -Math.PI / 2;
    kitchen.position.y = 0.011;
    kitchen.receiveShadow = true;
    group.add(kitchen);
  }

  // Crisp White Court Lines
  const lineMat = new THREE.MeshBasicMaterial({ color: def.lineColor });
  const lw = 0.065;
  const addLine = (w: number, l: number, x: number, z: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l), lineMat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.015, z);
    group.add(m);
  };

  addLine(lw, fullL + lw, -activeHalfW, 0);
  addLine(lw, fullL + lw, activeHalfW, 0);
  addLine(fullW + lw, lw, 0, -rules.halfL);
  addLine(fullW + lw, lw, 0, rules.halfL);
  addLine(fullW, lw, 0, -rules.kitchenDepth);
  addLine(fullW, lw, 0, rules.kitchenDepth);

  // Inner singles sidelines when in 2v2 doubles
  if (mode === '2v2') {
    addLine(lw * 0.75, fullL, -rules.halfW, 0);
    addLine(lw * 0.75, fullL, rules.halfW, 0);
  }

  const serviceLen = rules.halfL - rules.kitchenDepth;
  addLine(lw, serviceLen, 0, -(rules.kitchenDepth + serviceLen / 2));
  addLine(lw, serviceLen, 0, rules.kitchenDepth + serviceLen / 2);

  // Net & Posts
  const netH = rules.netHeight;
  const postMat = new THREE.MeshToonMaterial({ color: def.netPostColor });
  [-activeHalfW - 0.28, activeHalfW + 0.28].forEach((px) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, netH + 0.14, 10), postMat);
    post.position.set(px, (netH + 0.14) / 2, 0);
    post.castShadow = true;
    group.add(post);
  });

  const netMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(fullW + 0.56, netH - 0.15),
    new THREE.MeshBasicMaterial({ map: createNetTexture(), transparent: true, side: THREE.DoubleSide })
  );
  netMesh.position.set(0, netH / 2 + 0.04, 0);
  group.add(netMesh);

  const netTape = new THREE.Mesh(
    new THREE.BoxGeometry(fullW + 0.56, 0.075, 0.055),
    new THREE.MeshToonMaterial({ color: 0xffffff })
  );
  netTape.position.set(0, netH, 0);
  group.add(netTape);

  // Court-side cozy banners
  const bannerTexts = ['PicklePop!', 'Smash & Dink', 'Chơi ngay!'];
  const boardPositions: [number, number, number, string][] = [
    [-2.4, -8.8, 0, bannerTexts[0]],
    [0, -8.8, 0, bannerTexts[1]],
    [2.4, -8.8, 0, bannerTexts[2]],
    [-5.3, -1.6, Math.PI / 2.2, bannerTexts[0]],
    [5.3, -1.6, -Math.PI / 2.2, bannerTexts[1]]
  ];
  boardPositions.forEach(([bx, bz, ry, txt]) => {
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 0.6, 0.14),
      new THREE.MeshStandardMaterial({ map: createBannerTexture(txt), roughness: 0.5 })
    );
    board.position.set(bx, 0.34, bz);
    board.rotation.y = ry;
    board.castShadow = true;
    group.add(board);
  });

  // Venue-specific cozy environment
  if (venueId === 'blossom_gym') {
    // Cream back & side gym walls + pastel pink trim + windows
    const wallMat = new THREE.MeshToonMaterial({ color: 0xfdf2f0 });
    const trimMat = new THREE.MeshToonMaterial({ color: 0xf9a8d4 });
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(28, 7.5, 0.4), wallMat);
    backWall.position.set(0, 3.75, -12.5);
    const backTrim = new THREE.Mesh(new THREE.BoxGeometry(28, 1.3, 0.46), trimMat);
    backTrim.position.set(0, 0.65, -12.46);
    group.add(backWall, backTrim);

    // Bright frosted gym windows
    const winMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    for (let i = -3; i <= 3; i++) {
      if (i === 0) continue;
      const win = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.4), winMat);
      win.position.set(i * 3.1, 4.4, -12.26);
      group.add(win);
    }

    // Colorful hanging pennant bunting flags across back wall
    const buntingColors = [0xf472b6, 0xfacc15, 0x38bdf8, 0x4ade80, 0xc084fc];
    for (let i = -12; i <= 12; i++) {
      const flag = new THREE.Mesh(
        new THREE.ConeGeometry(0.24, 0.42, 3),
        new THREE.MeshToonMaterial({ color: buntingColors[Math.abs(i) % buntingColors.length] })
      );
      flag.rotation.z = Math.PI;
      flag.position.set(i * 0.9, 6.2 - Math.cos(i * 0.12) * 0.25, -12.1);
      group.add(flag);
    }

    // Fluffy Sakura Blossom Trees
    [-8.5, 8.5].forEach((tx) => {
      const tree = createSakuraTree(0xf9a8d4, 1.4);
      tree.position.set(tx, 0, -9.8);
      group.add(tree);
    });
    [-4.5, 4.5].forEach((bx) => {
      const bush = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), new THREE.MeshToonMaterial({ color: 0x6ee7b7 }));
      bush.position.set(bx, 0.38, -9.5);
      group.add(bush);
    });

    // Pink Tiered Bleachers & Bobbing Spectators on left and right!
    const spectators: { mesh: THREE.Group; baseY: number; phase: number }[] = [];
    const blobColors = [0xf9a8d4, 0xfde047, 0x7dd3fc, 0x6ee7b7, 0xd8b4fe, 0xfdba74];

    [-1, 1].forEach((side) => {
      for (let tier = 0; tier < 3; tier++) {
        const step = new THREE.Mesh(
          new THREE.BoxGeometry(1.1, 0.55 + tier * 0.55, 14.5),
          new THREE.MeshToonMaterial({ color: tier % 2 === 0 ? 0xf9a8d4 : 0xf472b6 })
        );
        step.position.set(side * (7.2 + tier * 1.1), (0.55 + tier * 0.55) / 2, -0.5);
        step.receiveShadow = true;
        group.add(step);

        for (let s = -2; s <= 2; s++) {
          const blob = createSpectatorBlob(blobColors[Math.abs(s + tier + (side > 0 ? 1 : 0)) % blobColors.length]);
          const baseY = 0.55 + tier * 0.55;
          blob.position.set(side * (7.2 + tier * 1.1), baseY, s * 2.3 + (tier % 2) * 0.7);
          blob.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
          group.add(blob);
          spectators.push({ mesh: blob, baseY, phase: s * 1.3 + tier });
        }
      }
    });

    animFns.push((t, celebrating) => {
      spectators.forEach((sp) => {
        const speed = celebrating ? 10 : 3.2;
        const amp = celebrating ? 0.24 : 0.05;
        sp.mesh.position.y = sp.baseY + Math.abs(Math.sin(t * speed + sp.phase)) * amp;
      });
    });
  } else if (venueId === 'meadow_park') {
    [
      [-7.2, -7.5, 1.3],
      [7.4, -7.8, 1.2],
      [-7.8, 2.2, 1.1],
      [7.6, 2.5, 1.25]
    ].forEach(([x, z, sc]) => {
      const t = createSakuraTree(0x4ade80, sc);
      t.position.set(x, 0, z);
      group.add(t);
    });
  } else if (venueId === 'coral_beach') {
    const ocean = new THREE.Mesh(
      new THREE.PlaneGeometry(54, 18),
      new THREE.MeshToonMaterial({ color: 0x0284c7 })
    );
    ocean.rotation.x = -Math.PI / 2;
    ocean.position.set(0, -0.01, -17);
    group.add(ocean);
    const foam = new THREE.Mesh(
      new THREE.PlaneGeometry(54, 1.1),
      new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.78 })
    );
    foam.rotation.x = -Math.PI / 2;
    foam.position.set(0, 0.01, -9.2);
    group.add(foam);
    animFns.push((t) => {
      foam.position.z = -9.2 + Math.sin(t * 1.6) * 0.45;
    });
  } else if (venueId === 'twilight_rooftop') {
    for (let i = -5; i <= 5; i++) {
      const h = 4 + ((i * 7 + 13) % 6);
      const b = new THREE.Mesh(
        new THREE.BoxGeometry(2.3, h, 2.3),
        new THREE.MeshStandardMaterial({
          color: 0x1e1b4b,
          emissive: i % 2 === 0 ? 0x6d28d9 : 0x0891b2,
          emissiveIntensity: 0.3
        })
      );
      b.position.set(i * 3.0, h / 2 - 2.5, -14.5 - (Math.abs(i) % 3) * 1.6);
      group.add(b);
    }
  } else if (venueId === 'frosty_peak') {
    const flakes: THREE.Mesh[] = [];
    const fm = new THREE.MeshBasicMaterial({ color: 0xffffff });
    for (let i = 0; i < 24; i++) {
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), fm);
      fl.position.set(((i * 7) % 16) - 8, 1 + (i % 7), ((i * 5) % 14) - 7);
      group.add(fl);
      flakes.push(fl);
    }
    animFns.push((t) => {
      flakes.forEach((f, idx) => {
        f.position.y = ((5 - (t * 0.9 + idx * 0.4) % 5) + 0.5);
        f.position.x += Math.sin(t + idx) * 0.005;
      });
    });
  }

  return {
    group,
    update: (elapsed, celebrating) => {
      for (const fn of animFns) fn(elapsed, celebrating);
    }
  };
}

