// เครื่องแสดงและจัดผังห้องปฏิบัติการ 3 มิติ (three.js) พอร์ตจากโมเดล "แล็บ 3D จัดผังได้" 25 ธ.ค. 2569
// เป็น JavaScript ที่คุม DOM เอง React วางแค่โครงใน lab-client.tsx แล้วไม่วาดซ้ำ ปุ่มและช่องต่าง ๆ หาจาก data-l
// ค่าสีในไฟล์นี้คือสีวัสดุของของจริงในฉาก สีของหน้าเว็บอยู่ใน tokens.css
// canEdit = false: ดูได้สามมุมมอง แตะหรือลากของไม่ได้ ด่านจริงของสิทธิ์อยู่ที่ actions.ts และกฎของตาราง lab_layouts
import {
  LAB,
  LAB_GROUPS,
  LAB_TYPES,
  MAX_LAB_NAME,
  TILE,
  cleanLab,
} from "@/lib/lab-format";

/**
 * @param {HTMLElement} root
 * @param {{ layouts: import("@/lib/lab-format").LabLayout[], canEdit: boolean, canSave: boolean, api: Record<string, (...args: any[]) => Promise<any>>, signal: AbortSignal }} opts
 * @returns {Promise<() => void>} ฟังก์ชันเก็บกวาดตอนออกจากหน้า
 */
export async function mountLab(root, opts) {
  const { signal } = opts;
  const THREE = await import("three");
  if (signal.aborted) return () => {};
  const $ = (n) => root.querySelector('[data-l="' + n + '"]'),
    rad = (a) => (a * Math.PI) / 180,
    r2 = (v) => Math.round(v * 100) / 100;
  const T = TILE,
    tx = (v) => (v + 8.3) * T,
    tz = (v) => (v + 7.1) * T,
    RW = LAB.w,
    RD = LAB.d,
    RH = LAB.h,
    TYPES = LAB_TYPES;
  const W = "#ffffff",
    STEEL = "#c9c5ae",
    CHROME = "#c8ccd2";
  const canEdit = opts.canEdit,
    on = (el, ev, f, o) => el.addEventListener(ev, f, { ...o, signal });
  /* พิกัดในกรอบของโมเดล (หน้าเว็บมีแถบเมนูรอบ ๆ จึงใช้พิกัดของหน้าต่างไม่ได้) */
  const vw = () => root.clientWidth || 1,
    vh = () => root.clientHeight || 1,
    at = (ev) => {
      const r = root.getBoundingClientRect();
      return [ev.clientX - r.left, ev.clientY - r.top];
    };
  /* ---------- สถานะ ---------- */
  let items = {},
    cur = { id: null, name: "ผังใหม่" },
    dirty = false,
    sel = new Set(),
    undo = [],
    redo = [],
    mode = "orbit",
    multi = false,
    cmpId;
  const clone = (o) => JSON.parse(JSON.stringify(o)),
    LS = {
      get(k) {
        try {
          return JSON.parse(localStorage.getItem("hwlab-" + k));
        } catch {
          return null;
        }
      },
      set(k, v) {
        try {
          localStorage.setItem("hwlab-" + k, JSON.stringify(v));
        } catch {
          /* เบราว์เซอร์ไม่ให้เก็บ */
        }
      },
    };
  const newId = () =>
    "n" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  let tt;
  const toast = (m, ms = 3200) => {
    $("toast").textContent = m;
    $("toast").hidden = false;
    clearTimeout(tt);
    tt = setTimeout(() => ($("toast").hidden = true), ms);
  };

  /* ---------- ฉาก ---------- */
  const canvas = document.createElement("canvas");
  canvas.className = "lab__view";
  canvas.tabIndex = 0;
  canvas.setAttribute("role", canEdit ? "application" : "img");
  canvas.setAttribute(
    "aria-label",
    canEdit
      ? "โมเดล 3 มิติของห้องปฏิบัติการ กด N เพื่อเลือกของชิ้นถัดไป ลูกศรเพื่อเลื่อน R เพื่อหมุน"
      : "โมเดล 3 มิติของห้องปฏิบัติการ ลากเพื่อหมุนดู",
  );
  let R;
  try {
    R = new THREE.WebGLRenderer({ canvas, antialias: true });
  } catch {
    $("loadmsg").textContent = "เครื่องนี้แสดงภาพ 3 มิติ (WebGL) ไม่ได้ ลองเบราว์เซอร์อื่น";
    return () => {};
  }
  root.prepend(canvas);
  R.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  R.shadowMap.enabled = true;
  R.shadowMap.type = THREE.PCFSoftShadowMap;
  R.shadowMap.autoUpdate = false;
  const S = new THREE.Scene(),
    C = new THREE.PerspectiveCamera(38, 1, 0.05, 400);
  S.add(new THREE.HemisphereLight("#ffffff", "#c3c8d2", 2.35));
  const sun = new THREE.DirectionalLight("#fffaf2", 1.35);
  sun.position.set(RW * 0.18, 15, -5);
  sun.target.position.set(RW / 2, 0, RD / 2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {
    left: -13,
    right: 13,
    top: 11,
    bottom: -11,
    near: 1,
    far: 45,
  });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.02;
  S.add(sun, sun.target);
  /* สีพื้นหลังมาจาก token ซึ่งเป็น oklch ที่ three อ่านไม่ได้ จึงให้ canvas แปลงเป็น rgb */
  {
    const g = document.createElement("canvas").getContext("2d");
    g.fillStyle = getComputedStyle(root).backgroundColor;
    g.fillRect(0, 0, 1, 1);
    const [a, b, c] = g.getImageData(0, 0, 1, 1).data;
    S.background = new THREE.Color(`rgb(${a},${b},${c})`);
  }
  let need = true;
  const dirtyR = () => {
    need = true;
  };
  const shadow = () => {
    R.shadowMap.needsUpdate = true;
    dirtyR();
  };

  /* ลายไม้ */
  const cv = (w, h, f) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    f(c.getContext("2d"), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  };
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const wood = cv(64, 256, (g, w, h) => {
    g.fillStyle = "#a98258";
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < h;) {
      const t = 2 + rnd() * 7;
      g.fillStyle = ["#7f5d3c", "#c6a176", "#94704a", "#6f5034", "#b8916a"][
        (rnd() * 5) | 0
      ];
      g.globalAlpha = 0.35 + rnd() * 0.5;
      g.fillRect(0, y, w, t);
      y += t + rnd() * 5;
    }
  });
  const mk = (em) => [
    new THREE.MeshLambertMaterial({
      vertexColors: true,
      emissive: em || 0,
      emissiveIntensity: 0.42,
    }),
    new THREE.MeshLambertMaterial({
      vertexColors: true,
      map: wood,
      emissive: em || 0,
      emissiveIntensity: 0.42,
    }),
  ];
  const MAT = mk(),
    MATS = mk("#c79a00");

  /* ตัวสร้างรูปทรง: รวมทุกชิ้นส่วนเป็นก้อนเดียวต่อของหนึ่งชิ้น */
  const geoCache = {};
  const build = (t, w, d) => {
    const key = t + "|" + w + "|" + d;
    if (geoCache[key]) return geoCache[key];
    const D = TYPES[t],
      h = D.h,
      plain = [],
      wd = [];
    const add = (g, c, x, y, z, o = {}) => {
      g = g.toNonIndexed();
      if (o.rx) g.rotateX(o.rx);
      if (o.ry) g.rotateY(o.ry);
      if (o.rz) g.rotateZ(o.rz);
      g.translate(x, y, z);
      (o.wood ? wd : plain).push([g, new THREE.Color(c)]);
    };
    const bx = (c, x, y, z, a, b, e, o) =>
        add(new THREE.BoxGeometry(a, b, e), c, x, y, z, o),
      cy = (c, x, y, z, r, l, o) =>
        add(new THREE.CylinderGeometry(r, r, l, 10), c, x, y, z, o);
    const cloth = (c, drop) => {
      bx(c, 0, h - 0.01, 0, w, 0.02, d);
      for (const s of [-1, 1]) {
        bx(c, 0, h - drop / 2, s * (d / 2 - 0.005), w, drop, 0.01);
        bx(c, s * (w / 2 - 0.005), h - drop / 2, 0, 0.01, drop, d);
      }
    };
    const legs = (c, s, i = 0.05, top = h) => {
      for (const a of [-1, 1])
        for (const b of [-1, 1])
          bx(c, a * (w / 2 - i), top / 2, b * (d / 2 - i), s, top, s);
    };
    if (t === "desk") {
      bx(W, 0, h - 0.015, 0, w - 0.004, 0.03, d - 0.004, { wood: 1 });
      for (const s of [-1, 1]) {
        bx(STEEL, s * (w / 2 - 0.09), h / 2, 0, 0.05, h - 0.03, d * 0.62);
        bx("#b7b299", s * (w / 2 - 0.09), 0.03, 0, 0.06, 0.06, d * 0.94);
      }
      bx(STEEL, 0, h - 0.2, -d * 0.18, w - 0.2, 0.3, 0.02);
    } else if (t === "deskred") {
      bx("#d9b08c", 0, h - 0.015, 0, w - 0.004, 0.03, d - 0.004, { wood: 1 });
      bx(D.k, 0, h / 2 - 0.02, -d / 2 + 0.01, w - 0.01, h - 0.05, 0.014);
      for (const s of [-1, 1]) {
        bx(D.k, s * (w / 2 - 0.01), h / 2 - 0.02, 0, 0.014, h - 0.05, d - 0.01);
      }
    } else if (t === "deskwhite") {
      bx(D.k, 0, h - 0.015, 0, w, 0.03, d);
      legs("#2f7fa8", 0.04);
    } else if (t === "fold") {
      bx(W, 0, h - 0.018, 0, w - 0.004, 0.036, d - 0.004, { wood: 1 });
      for (const s of [-1, 1])
        for (const b of [-1, 1])
          bx(
            "#aeb3ba",
            s * (w / 2 - 0.1),
            h / 2 - 0.02,
            b * (d / 2 - 0.06),
            0.03,
            h - 0.04,
            0.03,
          );
      for (const s of [-1, 1]) {
        bx("#aeb3ba", s * (w / 2 - 0.1), 0.12, 0, 0.025, 0.025, d - 0.12);
        bx("#aeb3ba", s * (w / 2 - 0.24), h - 0.17, 0, 0.38, 0.02, 0.02, {
          rz: s * 0.75,
        });
      }
    } else if (t === "game") {
      bx("#6b4128", 0, h - 0.02, 0, w, 0.04, d, { wood: 1 });
      bx("#3a2116", 0, h - 0.1, 0, w - 0.08, 0.12, d - 0.08);
      legs("#2b1a13", 0.1, 0.09, h - 0.06);
    } else if (D.c === "desk") {
      cloth(D.k, t === "blackt" ? 0.7 : 0.26);
      legs("#9aa0a8", 0.035, 0.05, h - 0.04);
    } else if (t === "steel") {
      bx(D.k, 0, 0.45, 0.02, w - 0.05, 0.06, 0.4);
      bx(D.k, 0, 0.72, -d / 2 + 0.05, w - 0.08, 0.34, 0.03, { rx: -0.12 });
      for (const s of [-1, 1]) {
        cy(CHROME, s * (w / 2 - 0.02), 0.44, -d / 2 + 0.06, 0.011, 0.88, {
          rx: -0.08,
        });
        cy(CHROME, s * (w / 2 - 0.02), 0.22, d / 2 - 0.05, 0.011, 0.45, {
          rx: -0.08,
        });
        bx(CHROME, s * (w / 2 - 0.02), 0.42, 0.01, 0.018, 0.018, d - 0.1);
      }
      bx(CHROME, 0, 0.89, -d / 2 + 0.03, w - 0.05, 0.018, 0.018);
    } else if (t === "tall" || t === "low" || t === "file" || t === "glass") {
      const c = D.k;
      bx(c, 0, h / 2, 0, w, h, d);
      const f = d / 2 + 0.004;
      if (t === "file")
        for (let i = 0; i < 4; i++) {
          bx("#83868d", 0, 0.17 + i * 0.32, f, w - 0.04, 0.29, 0.01);
          bx("#e0b05a", 0, 0.22 + i * 0.32, f + 0.006, 0.12, 0.04, 0.01);
        }
      else if (t === "glass")
        for (const s of [-1, 1]) {
          bx("#dedac5", (s * w) / 4, h / 2, f, w / 2 - 0.03, h - 0.08, 0.012);
          bx(
            "#39433f",
            (s * w) / 4,
            h / 2,
            f + 0.006,
            w / 2 - 0.12,
            h - 0.2,
            0.012,
          );
          for (const y of [0.35, 0.6])
            bx(
              "#8c8a78",
              (s * w) / 4,
              y,
              f + 0.012,
              w / 2 - 0.12,
              0.015,
              0.012,
            );
        }
      else
        for (const s of w > 0.7 ? [-1, 1] : [0]) {
          bx(
            t === "tall" ? "#9b988d" : "#d8d4be",
            (s * w) / 4,
            h / 2,
            f,
            (s ? w / 2 : w) - 0.03,
            h - 0.08,
            0.01,
          );
          bx(
            "#2a2c30",
            s ? s * 0.05 : w * 0.3,
            h * 0.52,
            f + 0.007,
            0.03,
            0.12,
            0.012,
          );
        }
    } else if (t === "shelf") {
      for (const s of [-1, 1])
        bx(D.k, s * (w / 2 - 0.01), h / 2, 0, 0.02, h, d);
      bx("#c9cdcd", 0, h / 2, -d / 2 + 0.006, w, h, 0.012);
      for (let i = 0; i < 5; i++)
        bx(D.k, 0, 0.05 + (i * (h - 0.07)) / 4, 0, w, 0.02, d);
    } else if (t === "rail") {
      for (const s of [-1, 1]) {
        bx(D.k, s * (w / 2 - 0.02), h / 2, 0, 0.03, h, 0.03);
        bx(D.k, s * (w / 2 - 0.02), 0.02, 0, 0.04, 0.04, d);
      }
      bx(D.k, 0, h - 0.02, 0, w, 0.03, 0.03);
      [
        ["#6a6e78", -0.25],
        ["#30364a", 0],
        ["#20263c", 0.22],
      ].forEach(([c, x]) => bx(c, x * w, h - 0.55, 0, 0.1, 0.95, 0.36));
    } else if (t === "fridge") {
      bx(D.k, 0, h / 2, 0, w, h, d);
      bx("#bfc3c8", 0, h * 0.33, d / 2 + 0.006, w - 0.02, h * 0.62, 0.016);
      bx("#bfc3c8", 0, h * 0.83, d / 2 + 0.006, w - 0.02, h * 0.31, 0.016);
      bx("#6d7278", -w / 2 + 0.05, h * 0.45, d / 2 + 0.03, 0.02, 0.35, 0.03);
      bx("#6d7278", -w / 2 + 0.05, h * 0.78, d / 2 + 0.03, 0.02, 0.2, 0.03);
    } else if (t === "cooler") {
      bx(D.k, 0, h / 2, 0, w, h, d);
      bx("#0d1f5c", 0, h * 0.46, d / 2 + 0.006, w - 0.06, h * 0.68, 0.014);
      bx("#9fb7cc", 0, h * 0.46, d / 2 + 0.012, w - 0.14, h * 0.62, 0.014);
      for (let i = 0; i < 4; i++)
        bx("#e7edf3", 0, 0.38 + i * 0.29, d / 2 + 0.018, w - 0.14, 0.02, 0.014);
      bx("#4f7be8", 0, h - 0.14, d / 2 + 0.006, w - 0.06, 0.2, 0.014);
    } else if (t === "ice") {
      bx(D.k, 0, h / 2 - 0.05, 0, w, h - 0.1, d);
      bx("#eef1f3", 0, h - 0.06, 0, w + 0.0, 0.1, d);
      bx("#8fb0c4", 0, h - 0.005, 0, w - 0.12, 0.012, d - 0.12);
      bx("#eef1f3", 0, h, 0, 0.03, 0.016, d - 0.12);
    } else if (t === "snack") {
      for (const a of [-1, 1])
        for (const b of [-1, 1])
          cy(D.k, a * (w / 2 - 0.02), h / 2, b * (d / 2 - 0.02), 0.014, h);
      for (let i = 0; i < 4; i++)
        bx("#ddd6bd", 0, 0.15 + i * 0.36, 0, w - 0.03, 0.05, d - 0.03);
      bx(D.k, 0, h - 0.02, 0, w, 0.03, 0.03);
    } else if (t === "air") {
      bx(D.k, 0, h / 2, 0, w, h, d);
      for (const y of [0.62, 1.22])
        bx("#c3c6c4", 0, y, d / 2 + 0.002, w, 0.012, 0.01);
      bx("#23262d", 0, 1.5, d / 2 + 0.004, 0.09, 0.09, 0.01);
    } else if (t === "copier") {
      bx(D.k, 0, 0.4, 0, w, 0.8, d);
      bx("#28345e", 0, 0.86, 0.02, w, 0.14, d - 0.05);
      bx(D.k, 0, 1.02, -0.03, w - 0.06, 0.14, d - 0.15);
      for (const y of [0.2, 0.42, 0.62])
        bx("#c4c2b8", 0, y, d / 2 + 0.003, w - 0.06, 0.015, 0.01);
    } else if (t === "post") {
      bx(D.k, 0, h / 2, 0, w, h, d);
      bx("#c8102e", 0, h - 0.12, d / 2 + 0.004, w - 0.06, 0.06, 0.01);
    } else {
      const b = h / 3;
      [
        [0, "#b98a55", 1],
        [1, "#a87945", 0.86],
        [2, "#c79a66", 0.72],
      ].forEach(([i, c, s]) => {
        bx(
          c,
          i % 2 ? 0.03 : -0.02,
          b * (i + 0.5),
          0,
          w * s,
          b - 0.008,
          d * (s * 0.5 + 0.5),
        );
        bx(
          "#dcc198",
          i % 2 ? 0.03 : -0.02,
          b * (i + 0.5),
          (d * (s * 0.5 + 0.5)) / 2 + 0.002,
          0.05,
          b - 0.01,
          0.004,
        );
      });
    }
    let n = 0;
    for (const [g] of plain.concat(wd)) n += g.attributes.position.count;
    const P = new Float32Array(n * 3),
      N = new Float32Array(n * 3),
      U = new Float32Array(n * 2),
      K = new Float32Array(n * 3);
    let o = 0;
    const G = new THREE.BufferGeometry();
    [plain, wd].forEach((L, mi) => {
      const s = o;
      for (const [g, c] of L) {
        const m = g.attributes.position.count;
        P.set(g.attributes.position.array, o * 3);
        N.set(g.attributes.normal.array, o * 3);
        U.set(g.attributes.uv.array, o * 2);
        for (let i = 0; i < m; i++) {
          K[(o + i) * 3] = c.r;
          K[(o + i) * 3 + 1] = c.g;
          K[(o + i) * 3 + 2] = c.b;
        }
        o += m;
      }
      if (o > s) G.addGroup(s, o - s, mi);
    });
    for (const [k, a, z] of [
      ["position", P, 3],
      ["normal", N, 3],
      ["uv", U, 2],
      ["color", K, 3],
    ])
      G.setAttribute(k, new THREE.BufferAttribute(a, z));
    return (geoCache[key] = G);
  };

  /* พื้น ผนัง ประตู หน้าต่าง */
  const px = 28,
    floorTex = cv(
      Math.round((RW / T) * px),
      Math.round((RD / T) * px),
      (g, w, h) => {
        const X = (v) => (v + 8.3) * px,
          Y = (v) => (v + 7.1) * px;
        g.fillStyle = "#e9e7da";
        g.fillRect(0, 0, w, h);
        for (let i = 0; i < 67; i++)
          for (let j = 0; j < 37; j++) {
            g.fillStyle = `rgba(${rnd() < 0.5 ? "255,255,255" : "120,115,95"},${rnd() * 0.09})`;
            g.fillRect(X(i - 9), Y(j - 8), px, px);
          }
        g.fillStyle = "#6f7680";
        g.fillRect(0, Y(-2), w, 2 * px);
        g.fillRect(0, Y(22), w, 2 * px);
        g.strokeStyle = "#00000024";
        g.lineWidth = 1.4;
        g.beginPath();
        for (let i = -8; i < 58; i++) {
          g.moveTo(X(i), 0);
          g.lineTo(X(i), h);
        }
        for (let j = -7; j < 29; j++) {
          g.moveTo(0, Y(j));
          g.lineTo(w, Y(j));
        }
        g.stroke();
      },
    );
  const L = (c, o) => new THREE.MeshLambertMaterial({ color: c, ...o });
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(RW, RD),
    new THREE.MeshLambertMaterial({ map: floorTex }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(RW / 2, 0, RD / 2);
  floor.receiveShadow = true;
  S.add(floor);
  const slab = new THREE.Mesh(
    new THREE.BoxGeometry(RW + 0.3, 0.2, RD + 0.3),
    L("#2b3a5e"),
  );
  slab.position.set(RW / 2, -0.106, RD / 2);
  S.add(slab);
  const walls = {};
  /* แต่ละผนังวาดในพิกัดของตัวเอง: u ไปตามแนวผนัง, y สูง, n ยื่นเข้าห้อง */
  const mkWall = (k, len, place) => {
    const g = new THREE.Group(),
      low = new THREE.Group();
    const o = {
      g,
      low,
      box(c, u0, u1, y0, y1, n0, n1, op) {
        const m = new THREE.Mesh(
          new THREE.BoxGeometry(u1 - u0, y1 - y0, Math.abs(n1 - n0)),
          L(c, op),
        );
        m.position.set((u0 + u1) / 2, (y0 + y1) / 2, (n0 + n1) / 2);
        g.add(m);
        m.receiveShadow = true;
        return m;
      },
    };
    o.box("#e4e2d8", -0.06, len + 0.06, 0, RH, -0.12, 0);
    const s = new THREE.Mesh(
      new THREE.BoxGeometry(len + 0.12, 0.1, 0.12),
      L("#dfe6f2"),
    );
    s.position.set(len / 2, 0.05, -0.06);
    low.add(s);
    o.pillar = (a, b, p) => {
      o.box("#eceae1", a, b, 0, RH, 0, p);
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(b - a, 0.4, p),
        L("#f4f3ec"),
      );
      m.position.set((a + b) / 2, 0.2, p / 2);
      low.add(m);
    };
    place(g);
    place(low);
    S.add(g, low);
    walls[k] = o;
    return o;
  };
  const n = mkWall("n", RW, () => {}),
    s = mkWall("s", RW, (g) => {
      g.position.set(RW, 0, RD);
      g.rotation.y = Math.PI;
    }),
    w = mkWall("w", RD, (g) => {
      g.position.set(0, 0, RD);
      g.rotation.y = Math.PI / 2;
    }),
    e = mkWall("e", RD, (g) => {
      g.position.set(RW, 0, 0);
      g.rotation.y = -Math.PI / 2;
    });
  const win = (o, a, b, k) => {
    o.box("#b9bcbd", a, b, 0.92, 2.68, 0, 0.03);
    for (let i = 0; i < k; i++) {
      const u = a + ((b - a) * i) / k + 0.04,
        v = a + ((b - a) * (i + 1)) / k - 0.04;
      o.box("#12151c", u, v, 0.98, 1.99, 0.02, 0.04);
      o.box("#dff0ff", u, v, 2.07, 2.63, 0.02, 0.04, {
        emissive: "#bfe0ff",
        emissiveIntensity: 0.5,
      });
    }
  };
  const curt = (o, a, b, y0) => {
    for (let u = a, i = 0; u < b - 0.05; u += 0.12, i++)
      o.box(
        i % 2 ? "#2f74c4" : "#3f86d6",
        u,
        u + 0.12,
        y0,
        2.45,
        0.03,
        i % 2 ? 0.1 : 0.13,
      );
  };
  win(n, tx(-7.8), tx(2.3), 3);
  curt(n, tx(-8), tx(-4.6), 0.8);
  curt(n, tx(-1.8), tx(2.4), 0.8);
  win(n, tx(13.5), tx(25.7), 4);
  win(n, tx(31.6), tx(36.8), 2);
  win(n, tx(43.2), tx(49.1), 2);
  win(n, tx(52.6), tx(57.3), 2);
  for (const [a, b] of [
    [7.9, 10.3],
    [29.2, 31.5],
    [49.2, 52.3],
  ])
    n.pillar(tx(a), tx(b), 0.25);
  const su = (v) => RW - tx(v);
  for (const [a, b, p] of [
    [9, 11.4, 0.3],
    [29.1, 31.5, 0.25],
    [48.5, 50.9, 0.65],
  ])
    s.pillar(su(b), su(a), p);
  s.box("#f4f5f5", su(23.2), su(16.7), 0, 2.12, 0, 0.05);
  for (const [a, b] of [
    [16.9, 19.85],
    [20.05, 23],
  ]) {
    s.box("#12151c", su(b) + 0.09, su(a) - 0.09, 0.12, 2, 0.04, 0.065);
  }
  s.box("#c8ccd2", su(20.35), su(20.2), 0.95, 1.2, 0.06, 0.11);
  s.box("#aebfc4", su(23.2), su(16.7), 2.2, 2.62, 0, 0.03);
  s.box("#8f9698", su(3.8), su(0.6), 0, 2.05, 0, 0.05);
  s.box("#23282d", su(3), su(1.4), 1.1, 1.85, 0.04, 0.06);
  s.box("#aebfc4", su(9), su(-8), 2.2, 2.62, 0, 0.02);
  curt(s, su(43.6), su(37), 0.35);
  s.box("#fbfcfd", su(36.7), su(33.7), 0.98, 2, 0, 0.03);
  w.box("#fbfcfd", RD - tz(17.8), RD - tz(9.9), 0.95, 2.1, 0, 0.03);
  w.box("#c8ccd2", RD - tz(17.8), RD - tz(9.9), 0.92, 0.95, 0, 0.07);
  e.box("#d98a98", tz(-6.9), tz(-3.6), 0, 2.08, 0, 0.05);
  e.box("#8f9698", tz(-6.6), tz(-3.9), 0.02, 2.04, 0.03, 0.065);
  e.box("#23282d", tz(-6), tz(-4.5), 1.05, 1.85, 0.05, 0.075);
  e.box("#b9bcbd", tz(2.9), tz(13.4), 0.88, 2.15, 0, 0.03);
  for (let y = 0.93; y < 2.08; y += 0.06)
    e.box("#e3dfae", tz(3.1), tz(13.2), y, y + 0.045, 0.02, 0.045);
  const ceil = new THREE.Group();
  {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(RW, RD),
      new THREE.MeshBasicMaterial({ color: "#cfd2d4" }),
    );
    m.rotation.x = Math.PI / 2;
    m.position.set(RW / 2, RH, RD / 2);
    ceil.add(m);
    for (let i = 0; i < 7; i++)
      for (let j = 0; j < 4; j++) {
        const q = new THREE.Mesh(
          new THREE.PlaneGeometry(1.2, 0.6),
          new THREE.MeshBasicMaterial({ color: "#ffffff" }),
        );
        q.rotation.x = Math.PI / 2;
        q.position.set(1.6 + i * 2.8, RH - 0.01, 1.5 + j * 2.6);
        ceil.add(q);
      }
  }
  S.add(ceil);
  /* ป้ายบอกทิศนอกห้อง */
  const label = (txt, x, z) => {
    const t = cv(1024, 128, (g) => {
      g.fillStyle = "#fff";
      g.font = "600 76px " + getComputedStyle(root).fontFamily;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(txt, 512, 64);
    });
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(6.4, 0.8),
      new THREE.MeshBasicMaterial({ map: t, transparent: true }),
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.0, z);
    S.add(m);
    return m;
  };
  let labs = [];
  const mkLabs = () => {
    labs.forEach((m) => S.remove(m));
    labs = [
      label("ประตูเข้าแล็บ", tx(20), RD + 0.85),
      label("ฝั่งหน้าต่าง", tx(19.6), -0.8),
    ];
    dirtyR();
  };
  mkLabs();
  document.fonts.ready.then(() => signal.aborted || mkLabs());

  /* ---------- ของในห้อง ---------- */
  const meshes = {},
    frames = new THREE.Group(),
    ghost = new THREE.Group(),
    gapG = new THREE.Group();
  S.add(frames, ghost, gapG);
  const sync = () => {
    for (const k in meshes)
      if (!items[k]) {
        S.remove(meshes[k]);
        delete meshes[k];
        sel.delete(k);
      }
    for (const k in items) {
      const v = items[k];
      let m = meshes[k];
      const g = build(v.t, v.w, v.d);
      if (!m) {
        m = meshes[k] = new THREE.Mesh(g, MAT);
        m.castShadow = m.receiveShadow = true;
        m.userData.id = k;
        S.add(m);
      }
      if (m.geometry !== g) m.geometry = g;
      m.position.set(v.x, 0, v.z);
      m.rotation.y = rad(v.r);
    }
    mark();
    shadow();
  };
  const corners = (v, g = 0) => {
    const a = rad(v.r),
      c = Math.cos(a),
      q = Math.sin(a),
      x = v.w / 2 + g,
      z = v.d / 2 + g;
    return [
      [-x, -z],
      [x, -z],
      [x, z],
      [-x, z],
    ].map(([i, j]) => [v.x + i * c + j * q, v.z - i * q + j * c]);
  };
  const aabb = (v) => {
    const p = corners(v),
      X = p.map((a) => a[0]),
      Z = p.map((a) => a[1]);
    return [Math.min(...X), Math.min(...Z), Math.max(...X), Math.max(...Z)];
  };
  const isC = (v) => TYPES[v.t].c === "chair";
  const hit = (a, b) => {
    const A = corners(a, -0.02),
      B2 = corners(b, -0.02);
    for (const P of [A, B2])
      for (let i = 0; i < 2; i++) {
        const nx = P[i + 1][1] - P[i][1],
          nz = P[i][0] - P[i + 1][0];
        const f = (Q) => {
          const r = Q.map((p) => p[0] * nx + p[1] * nz);
          return [Math.min(...r), Math.max(...r)];
        };
        const [a0, a1] = f(A),
          [b0, b1] = f(B2);
        if (a1 <= b0 || b1 <= a0) return false;
      }
    return true;
  };
  const clash = () => {
    const bad = new Set(),
      L2 = Object.entries(items);
    for (let i = 0; i < L2.length; i++)
      for (let j = i + 1; j < L2.length; j++) {
        const a = L2[i][1],
          b = L2[j][1];
        if (isC(a) !== isC(b) || Math.abs(a.x - b.x) + Math.abs(a.z - b.z) > 4)
          continue;
        if (hit(a, b)) {
          bad.add(L2[i][0]);
          bad.add(L2[j][0]);
        }
      }
    return bad;
  };
  const mY = new THREE.MeshBasicMaterial({
      color: "#ffd21f",
      depthTest: false,
      transparent: true,
    }),
    mR = new THREE.MeshBasicMaterial({
      color: "#ff3347",
      depthTest: false,
      transparent: true,
    }),
    mP = new THREE.MeshBasicMaterial({
      color: "#ff5bb0",
      depthTest: false,
      transparent: true,
    }),
    mW = new THREE.MeshBasicMaterial({
      color: "#14213d",
      depthTest: false,
      transparent: true,
    });
  const strip = (G, m, a, b, t = 0.035, y = 0.02) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l < 0.01) return;
    const q = new THREE.Mesh(new THREE.PlaneGeometry(l, t), m);
    q.rotation.set(-Math.PI / 2, 0, Math.atan2(-(b[1] - a[1]), b[0] - a[0]));
    q.position.set((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2);
    q.renderOrder = 5;
    G.add(q);
  };
  const wipe = (G) => {
    for (const c of [...G.children]) {
      c.geometry.dispose();
      G.remove(c);
    }
  };
  let bad = new Set();
  const mark = () => {
    bad = clash();
    wipe(frames);
    for (const k in meshes) meshes[k].material = sel.has(k) ? MATS : MAT;
    if (mode !== "walk")
      for (const k of new Set([...bad, ...sel])) {
        if (!items[k]) continue;
        const p = corners(items[k], 0.03);
        for (let i = 0; i < 4; i++)
          strip(frames, bad.has(k) ? mR : mY, p[i], p[(i + 1) % 4]);
      }
    gaps();
    panel();
    dirtyR();
  };
  /* ระยะว่างรอบชิ้นที่เลือก */
  let gapL = [];
  const gaps = () => {
    wipe(gapG);
    gapL = [];
    $("gaps").textContent = "";
    if (sel.size !== 1 || mode === "walk") return;
    const id = [...sel][0],
      v = items[id];
    if (!v || isC(v) || bad.has(id)) return;
    const a = aabb(v),
      O = Object.entries(items)
        .filter(([k, o]) => k !== id && !isC(o))
        .map(([, o]) => aabb(o));
    const cx = (a[0] + a[2]) / 2,
      cz = (a[1] + a[3]) / 2;
    let l = 0,
      r = RW,
      t = 0,
      b = RD;
    for (const o of O) {
      if (o[1] < a[3] - 0.05 && o[3] > a[1] + 0.05) {
        if (o[2] <= a[0] + 0.03) l = Math.max(l, o[2]);
        if (o[0] >= a[2] - 0.03) r = Math.min(r, o[0]);
      }
      if (o[0] < a[2] - 0.05 && o[2] > a[0] + 0.05) {
        if (o[3] <= a[1] + 0.03) t = Math.max(t, o[3]);
        if (o[1] >= a[3] - 0.03) b = Math.min(b, o[1]);
      }
    }
    for (const [p, q] of [
      [
        [l, cz],
        [a[0], cz],
      ],
      [
        [a[2], cz],
        [r, cz],
      ],
      [
        [cx, t],
        [cx, a[1]],
      ],
      [
        [cx, a[3]],
        [cx, b],
      ],
    ]) {
      const g = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (g < 0.12) continue;
      strip(gapG, mW, p, q, 0.025, 0.03);
      const d = document.createElement("div");
      d.className = "lab__gap";
      d.textContent =
        g < 1 ? Math.round(g * 100) + " ซม." : g.toFixed(2) + " ม.";
      $("gaps").append(d);
      gapL.push([
        d,
        new THREE.Vector3((p[0] + q[0]) / 2, 0.03, (p[1] + q[1]) / 2),
      ]);
    }
  };

  /* ---------- กล้อง ---------- */
  const O = { th: 0.42, ph: 0.86, r: 24, x: RW / 2, z: RD / 2 },
    P = { x: tx(20), z: tz(25), yaw: 0, pitch: -0.08 };
  const V = new THREE.Vector3();
  const fit = () => {
    const a = C.aspect,
      port = a < 0.8;
    if (mode === "top") {
      O.th = port ? Math.PI / 2 : 0;
      const t = Math.tan(rad(6)),
        W2 = (port ? RD : RW) + (port ? 2.6 : 1.4),
        H2 = (port ? RW : RD) + (port ? 0.8 : 2.8),
        free = Math.max(0.4, 1 - (74 + 128) / vh());
      O.r = Math.max(H2 / 2 / t / free, W2 / 2 / t / a);
      const off = ((128 - 74) / 2 / vh()) * 2 * t * O.r;
      O.x = RW / 2 + Math.sin(O.th) * off;
      O.z = RD / 2 + Math.cos(O.th) * off;
    } else {
      O.th = port ? 1.3 : 0.42;
      O.ph = port ? 0.62 : 0.86;
      O.x = RW / 2 + (port ? 1.3 : 0);
      O.z = RD / 2 + (port ? -0.7 : 0.9);
      const f = Math.tan(rad(19));
      O.r = port
        ? Math.max(24, (RD + 6) / 2 / f / a)
        : Math.max(22, (RW + 5) / 2 / f / a);
    }
  };
  const camera = () => {
    if (mode === "walk") {
      C.fov = 68;
      C.near = 0.05;
      C.position.set(P.x, 1.6, P.z);
      C.rotation.set(P.pitch, P.yaw, 0, "YXZ");
    } else {
      const top = mode === "top",
        ph = top ? 0.0005 : O.ph;
      C.fov = top ? 12 : 38;
      C.near = top ? 20 : 0.3;
      C.position.set(
        O.x + O.r * Math.sin(ph) * Math.sin(O.th),
        O.r * Math.cos(ph),
        O.z + O.r * Math.sin(ph) * Math.cos(O.th),
      );
      C.up.set(0, 1, 0);
      if (top) C.up.set(-Math.sin(O.th), 0, -Math.cos(O.th));
      C.lookAt(O.x, 0, O.z);
    }
    C.updateProjectionMatrix();
    C.updateMatrixWorld();
    const c = C.position,
      wk = mode === "walk",
      top = mode === "top";
    walls.n.g.visible = wk || (!top && c.z > 0.1);
    walls.s.g.visible = wk || (!top && c.z < RD - 0.1);
    walls.w.g.visible = wk || (!top && c.x > 0.1);
    walls.e.g.visible = wk || (!top && c.x < RW - 0.1);
    for (const k in walls) walls[k].low.visible = !walls[k].g.visible;
    ceil.visible = wk;
    labs.forEach((m) => (m.visible = !wk));
  };
  const size = () => {
    const W3 = vw(),
      H3 = vh();
    R.setSize(W3, H3, false);
    C.aspect = W3 / H3;
    dirtyR();
  };
  const draw = () => {
    camera();
    R.render(S, C);
    const hw = vw() / 2,
      hh = vh() / 2;
    for (const [d, p] of gapL) {
      V.copy(p).project(C);
      d.style.transform = `translate(${(V.x + 1) * hw}px,${(1 - V.y) * hh}px) translate(-50%,-50%)`;
    }
  };

  /* ---------- แก้ไข: ทุกการแก้เป็นชุด {id:[ก่อน,หลัง]} เพื่อเลิกทำและส่งให้คนอื่นเฉพาะชิ้นที่เปลี่ยน ---------- */
  const apply = (ch, side) => {
    for (const k in ch) {
      const v = ch[k][side];
      if (v) items[k] = clone(v);
      else delete items[k];
    }
    sync();
    store.push(ch, side);
    bar();
  };
  const commit = (ch) => {
    for (const k in ch)
      if (JSON.stringify(ch[k][0]) === JSON.stringify(ch[k][1])) delete ch[k];
    if (!Object.keys(ch).length) return;
    undo.push(ch);
    if (undo.length > 100) undo.shift();
    redo = [];
    apply(ch, 1);
  };
  const edit = (f) => {
    const ch = {};
    for (const k of sel) {
      const a = clone(items[k]),
        b = clone(a);
      f(b, k);
      ch[k] = [a, b];
    }
    keepAll(Object.values(ch).map((c) => c[1]));
    commit(ch);
  };
  const keep = (v) => {
    const a = aabb(v);
    v.x = r2(v.x + Math.max(0, -a[0]) - Math.max(0, a[2] - RW));
    v.z = r2(v.z + Math.max(0, -a[1]) - Math.max(0, a[3] - RD));
    return v;
  };
  const keepAll = (vs) => {
    let a = [1e9, 1e9, -1e9, -1e9];
    for (const v of vs) {
      const b = aabb(v);
      a = [
        Math.min(a[0], b[0]),
        Math.min(a[1], b[1]),
        Math.max(a[2], b[2]),
        Math.max(a[3], b[3]),
      ];
    }
    const x = Math.max(0, -a[0]) - Math.max(0, a[2] - RW),
      z = Math.max(0, -a[1]) - Math.max(0, a[3] - RD);
    for (const v of vs) {
      v.x = r2(v.x + x);
      v.z = r2(v.z + z);
    }
  };
  const centre = () => {
    let a = [1e9, 1e9, -1e9, -1e9];
    for (const k of sel) {
      const b = aabb(items[k]);
      a = [
        Math.min(a[0], b[0]),
        Math.min(a[1], b[1]),
        Math.max(a[2], b[2]),
        Math.max(a[3], b[3]),
      ];
    }
    return [(a[0] + a[2]) / 2, (a[1] + a[3]) / 2, a];
  };
  const turn = (deg) => {
    const [cx, cz] = centre(),
      a = rad(deg),
      c = Math.cos(a),
      q = Math.sin(a);
    edit((v) => {
      const x = v.x - cx,
        z = v.z - cz;
      v.x = cx + x * c + z * q;
      v.z = cz - x * q + z * c;
      v.r = (((v.r + deg) % 360) + 360) % 360;
    });
  };
  const dupe = () => {
    const a = centre()[2],
      ch = {},
      ns = [];
    const dx =
      a[2] + (a[2] - a[0]) < RW ? a[2] - a[0] + 0.02 : -(a[2] - a[0]) - 0.02;
    for (const k of sel) {
      const v = clone(items[k]);
      v.x += dx;
      const id = newId();
      ch[id] = [null, v];
      ns.push(id);
    }
    keepAll(ns.map((k) => ch[k][1]));
    sel = new Set(ns);
    commit(ch);
    sel = new Set(ns);
    mark();
    toast(ns.length > 1 ? `ทำซ้ำ ${ns.length} ชิ้นแล้ว` : "ทำซ้ำแล้ว ลากไปวางได้");
  };
  const remove = () => {
    const ch = {},
      c = sel.size;
    for (const k of sel) ch[k] = [clone(items[k]), null];
    sel.clear();
    commit(ch);
    toast(`ลบ ${c} ชิ้นแล้ว กดเลิกทำเพื่อนำกลับ`);
  };
  const addItem = (t) => {
    const D = TYPES[t],
      g = mode === "walk" ? [P.x, P.z] : [O.x, O.z],
      v = keep({
        t,
        x: Math.min(RW - 0.5, Math.max(0.5, g[0])),
        z: Math.min(RD - 0.5, Math.max(0.5, g[1])),
        r: 0,
        w: D.w,
        d: D.d,
      });
    /* หาที่ว่างใกล้กลางจอที่สุด */
    let best = null;
    for (let i = 0; i < 900 && !best; i++) {
      const a = i * 0.7,
        rr = 0.09 * Math.sqrt(i) * 2.2,
        u = keep({
          ...v,
          x: v.x + Math.cos(a) * rr,
          z: v.z + Math.sin(a) * rr,
        });
      if (
        !Object.values(items).some(
          (o) => Math.abs(o.x - u.x) + Math.abs(o.z - u.z) < 4 && hit(o, u),
        )
      )
        best = u;
    }
    const id = newId();
    sel = new Set([id]);
    commit({ [id]: [null, best || v] });
    sel = new Set([id]);
    mark();
    toast(`เพิ่ม${D.n}แล้ว ลากไปวางได้`);
  };

  /* ---------- เก็บผัง ---------- */
  /* live = บันทึกลงฐานข้อมูล (โหมดตัวอย่างแก้เล่นได้แต่ไม่บันทึก) gen เพิ่มทุกครั้งที่เครื่องนี้แก้ ใช้ทิ้งคำตอบเก่าที่มาช้ากว่าการแก้ */
  const store = {
    live: canEdit && opts.canSave,
    docs: {},
    pend: {},
    busy: {},
    gen: 0,
    load(list) {
      this.docs = Object.fromEntries(list.map((l) => [l.id, l]));
    },
    list() {
      return Object.values(this.docs);
    },
    draft() {
      if (this.live) LS.set("lab-draft", { items, name: cur.name });
    },
    push(ch, side) {
      if (!cur.id) {
        dirty = true;
        this.draft();
        return;
      }
      this.gen++;
      this.docs[cur.id].items = clone(items);
      if (!this.live) return;
      const p = this.pend[cur.id] || (this.pend[cur.id] = {});
      for (const k in ch) p[k] = ch[k][side];
      this.flush(cur.id);
    },
    async flush(id) {
      if (this.busy[id]) return;
      let tries = 0;
      while (this.pend[id]) {
        const p = this.pend[id];
        delete this.pend[id];
        this.busy[id] = p;
        bar();
        const r = await opts.api
          .patch(id, p)
          .catch(() => ({ error: "บันทึกไม่สำเร็จ ตรวจการเชื่อมต่อ", net: true }));
        delete this.busy[id];
        if (r.net && tries++ < 2) {
          this.pend[id] = { ...p, ...this.pend[id] };
          await wait(900 * tries);
          continue;
        }
        if (r.error) {
          delete this.pend[id];
          if (cur.id === id) {
            cur = { id: null, name: draftName() };
            dirty = true;
            this.draft();
          }
          toast(r.error + " งานล่าสุดเก็บเป็นร่างในเครื่องนี้", 6000);
          break;
        }
      }
      this.gen++;
      bar();
    },
    async settle(id) {
      while (this.busy[id] || this.pend[id]) await wait(80);
    },
    async create(name, its) {
      const r = this.live ? await opts.api.create(name, its) : { id: newId() };
      if (r.error) throw Error(r.error);
      this.gen++;
      this.docs[r.id] = { id: r.id, name, items: clone(its), current: false };
      return r.id;
    },
    async rename(id, name) {
      if (this.live) must(await opts.api.rename(id, name));
      this.gen++;
      this.docs[id].name = name;
    },
    async drop(id) {
      await this.settle(id);
      if (this.live) must(await opts.api.drop(id));
      this.gen++;
      delete this.docs[id];
    },
    async use(id) {
      await this.settle(id);
      if (this.live) must(await opts.api.use(id));
      this.gen++;
      for (const l of this.list()) l.current = l.id === id;
    },
    /* กรรมการคนอื่นแก้พร้อมกันได้ จึงดึงผังล่าสุดเป็นระยะ ข้ามรอบนั้นถ้าเครื่องนี้กำลังแก้หรือลากอยู่ */
    async pull() {
      const idle = () =>
        !drag &&
        !nud &&
        !Object.keys(this.busy).length &&
        !Object.keys(this.pend).length;
      if (document.hidden || !idle()) return;
      const g = this.gen,
        r = await opts.api.pull().catch(() => null);
      if (signal.aborted || !r || !r.layouts || g !== this.gen || !idle())
        return;
      this.load(r.layouts);
      refreshSheet();
      if (cur.id) {
        const d = this.docs[cur.id];
        if (!d) {
          toast("ผังนี้ถูกลบแล้ว งานที่เห็นอยู่เป็นร่างในเครื่องนี้", 6000);
          cur = { id: null, name: draftName() };
          dirty = true;
          undo = [];
          redo = [];
          this.draft();
        } else {
          cur.name = d.name;
          if (!same(d.items, items)) {
            items = clone(d.items);
            sync();
          }
        }
      }
      compare();
      bar();
    },
  };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms)),
    must = (r) => {
      if (r.error) throw Error(r.error);
    },
    draftName = () => cur.name.replace(/ \(ร่าง\)$/, "") + " (ร่าง)";
  /* ฐานข้อมูลเรียงคีย์ใหม่เอง จึงเทียบทีละค่า ไม่เทียบเป็นข้อความ */
  const differs = (a, b) =>
      !a || !b || ["t", "x", "z", "r", "w", "d"].some((k) => a[k] !== b[k]),
    same = (a, b) =>
      Object.keys(a).length === Object.keys(b).length &&
      Object.keys(a).every((k) => !differs(a[k], b[k]));
  const LAYS = () => store.list();
  const count = (its) => {
    let d = 0,
      c = 0,
      a = RW * RD;
    for (const k in its) {
      const v = its[k],
        t = TYPES[v.t].c;
      if (t === "desk") d++;
      if (t === "chair") c++;
      else a -= v.w * v.d;
    }
    return { d, c, a };
  };
  const openL = (id) => {
    const l = store.docs[id];
    items = l ? clone(l.items) : {};
    cur = l ? { id, name: l.name } : { id: null, name: "ผังใหม่" };
    dirty = false;
    if (store.live) LS.set("lab-draft", null);
    undo = [];
    redo = [];
    sel.clear();
    if (cmpId === id) cmpId = undefined;
    sync();
    compare();
    bar();
  };
  const compare = () => {
    wipe(ghost);
    const box = $("cmp");
    if (!canEdit) return;
    if (cmpId === undefined || mode === "walk") {
      box.hidden = true;
      dirtyR();
      return;
    }
    const o = LAYS().find((l) => l.id === cmpId);
    if (!o) {
      cmpId = undefined;
      box.hidden = true;
      return;
    }
    const df = (k) => differs(items[k], o.items[k]);
    for (const k in o.items) {
      if (!df(k)) continue;
      const p = corners(o.items[k]);
      for (let i = 0; i < 4; i++) {
        const a = p[i],
          b = p[(i + 1) % 4],
          l = Math.hypot(b[0] - a[0], b[1] - a[1]),
          n2 = Math.max(2, Math.round(l / 0.16));
        for (let j = 0; j < n2; j += 2)
          strip(
            ghost,
            mP,
            [a[0] + ((b[0] - a[0]) * j) / n2, a[1] + ((b[1] - a[1]) * j) / n2],
            [
              a[0] + ((b[0] - a[0]) * (j + 1)) / n2,
              a[1] + ((b[1] - a[1]) * (j + 1)) / n2,
            ],
            0.03,
            0.015,
          );
      }
    }
    let mv = 0,
      ad = 0,
      rm = 0;
    for (const k in items) {
      const a = items[k],
        b = o.items[k];
      if (!b) ad++;
      else if (differs(a, b)) mv++;
    }
    for (const k in o.items) if (!items[k]) rm++;
    const A = count(items),
      Z = count(o.items);
    box.hidden = false;
    box.innerHTML =
      '<header><span><i></i>เส้นประคือที่เดิมใน <b></b></span><button type="button" data-l="cmpx">เลิกเทียบ</button></header><table><tr><th></th><th>ผังนี้</th><th>ผังที่เทียบ</th></tr></table><div></div>';
    box.querySelector("b").textContent = o.name;
    const t = box.querySelector("table");
    for (const [n3, x, y] of [
      ["โต๊ะ", A.d, Z.d],
      ["เก้าอี้", A.c, Z.c],
      ["พื้นที่ว่าง (ตร.ม.)", A.a.toFixed(1), Z.a.toFixed(1)],
    ]) {
      const r = t.insertRow();
      for (const c of [n3, x, y]) r.insertCell().textContent = c;
    }
    box.lastChild.textContent =
      mv + ad + rm ? `ต่างกัน: ย้าย ${mv} เพิ่ม ${ad} ลบ ${rm} ชิ้น` : "สองผังนี้เหมือนกัน";
    $("cmpx").onclick = () => {
      cmpId = undefined;
      compare();
    };
    dirtyR();
  };

  /* ---------- แถบและแผง ---------- */
  const bar = () => {
    $("pname").textContent = cur.name;
    const now = cur.id && store.docs[cur.id]?.current,
      sv = cur.id && (store.busy[cur.id] || store.pend[cur.id]);
    $("pstate").textContent = !canEdit
      ? "ผังปัจจุบัน"
      : !cur.id
        ? dirty
          ? "แก้แล้ว ยังไม่บันทึก"
          : "ยังไม่มีของในผัง"
        : sv
          ? "กำลังบันทึก"
          : now
            ? "ผังปัจจุบัน สมาชิกทุกคนเห็น"
            : "เห็นเฉพาะกรรมการ";
    if (!canEdit) return;
    $("undo").disabled = !undo.length;
    $("redo").disabled = !redo.length;
    $("saveb").hidden = !!cur.id || !dirty;
    if (cmpId !== undefined) compare();
  };
  const panel = () => {
    if (!canEdit) return;
    const p = $("sel");
    p.hidden = !sel.size || mode === "walk";
    $("tools").hidden = mode === "walk" || (!!sel.size && vh() < 560);
    if (!sel.size) return;
    const one = sel.size === 1 ? items[[...sel][0]] : null;
    const b = [...sel].some((k) => bad.has(k));
    $("sname").textContent = one ? TYPES[one.t].n : `เลือก ${sel.size} ชิ้น`;
    $("sinfo").textContent = b
      ? "ซ้อนกับชิ้นอื่นอยู่ ขยับออกอีกนิด"
      : one
        ? `${Math.round(one.w * 100)} × ${Math.round(one.d * 100)} ซม. สูง ${Math.round(TYPES[one.t].h * 100)}`
        : "ลากหรือหมุนไปพร้อมกัน";
    $("sinfo").className = b ? "bad" : "";
    $("sizeb").hidden = !one || isC(one);
    if ($("sizeb").hidden) $("size").hidden = true;
    if (one && !$("size").contains(document.activeElement)) {
      $("sw").value = Math.round(one.w * 100);
      $("sd").value = Math.round(one.d * 100);
    }
  };
  let sheetFn = null;
  const dlg = $("dialog");
  const sheet = (title, f) => {
    sheetFn = () => {
      const e2 = $("sheet");
      e2.innerHTML =
        '<header><h2 data-l="sh" id="lab-sheet"></h2><button type="button" data-l="shx" class="lab__x" aria-label="ปิด"><svg class="icon" aria-hidden="true"><use href="#i-x"/></svg></button></header><div></div>';
      $("sh").textContent = title;
      $("shx").onclick = closeS;
      f(e2.lastChild);
    };
    sheetFn();
    if (!dlg.open) dlg.showModal();
    ($("sheet").querySelector("input") || $("shx")).focus();
  };
  const closeS = () => dlg.close();
  /* วาดใหม่เมื่อผังเปลี่ยนจากเครื่องอื่น เว้นตอนที่กำลังพิมพ์ชื่อ */
  const refreshSheet = () => {
    if (
      sheetFn &&
      $("sh")?.textContent === "ผังทั้งหมด" &&
      document.activeElement?.tagName !== "INPUT"
    )
      sheetFn();
  };
  const E = (t, p, txt) => {
    const x = document.createElement(t);
    if (txt != null) x.textContent = txt;
    if (t === "button") x.type = "button";
    for (const k in p)
      if (k.startsWith("on")) x[k] = p[k];
      else if (k === "submit") x.type = "submit";
      else x.setAttribute(k, p[k]);
    return x;
  };
  let more = null;
  const askDirty = (go) => {
    if (cur.id || !dirty) return go();
    sheet("ผังที่แก้ยังไม่ได้บันทึก", (b) => {
      b.append(E("p", {}, 'ถ้าเปิดผังอื่นตอนนี้ การแก้ใน "' + cur.name + '" จะหายไป'));
      const f = E("div", { class: "lab__foot" });
      f.append(
        E(
          "button",
          {
            class: "lab__del",
            onclick() {
              dirty = false;
              closeS();
              go();
            },
          },
          "ทิ้งการแก้",
        ),
        E(
          "button",
          { class: "lab__pri", onclick: () => saveSheet(go) },
          "บันทึกก่อน",
        ),
      );
      b.append(f);
    });
  };
  const layouts = () =>
    sheet("ผังทั้งหมด", (b) => {
      b.append(
        E(
          "p",
          {},
          store.live
            ? "สมาชิกเห็นเฉพาะผังปัจจุบัน ผังอื่นเห็นเฉพาะกรรมการและบัญชีของแล็บ"
            : "โหมดตัวอย่าง ลองแก้ได้แต่ไม่บันทึก",
        ),
      );
      for (const l of LAYS()) {
        const c = count(l.items),
          open = l.id === cur.id,
          r = E("div", { class: "lab__lay" }),
          o = E("button", {
            class: "lab__open",
            "aria-current": open,
            onclick() {
              closeS();
              if (!open) askDirty(() => openL(l.id));
            },
          }),
          sp = E("span");
        sp.append(E("b", {}, l.name), E("small", {}, `โต๊ะ ${c.d} เก้าอี้ ${c.c}`));
        o.append(sp);
        if (l.current) o.append(E("em", {}, "ผังปัจจุบัน"));
        r.append(o);
        const act = E("div", { class: "lab__more" });
        if (!l.current)
          act.append(
            E(
              "button",
              {
                "aria-label": "ตั้ง " + l.name + " เป็นผังปัจจุบัน",
                async onclick() {
                  this.disabled = true;
                  try {
                    await store.use(l.id);
                    toast('สมาชิกทุกคนเห็น "' + l.name + '" เป็นผังปัจจุบันแล้ว');
                  } catch (e) {
                    toast(e.message, 6000);
                  }
                  bar();
                  if (sheetFn) sheetFn();
                },
              },
              "ตั้งเป็นผังปัจจุบัน",
            ),
          );
        act.append(
          E(
            "button",
            {
              "aria-label": "เทียบกับ " + l.name,
              ...(open ? { disabled: "" } : {}),
              onclick() {
                cmpId = l.id;
                closeS();
                if (mode === "walk") setMode("top");
                compare();
              },
            },
            "เทียบ",
          ),
          E(
            "button",
            {
              "aria-label": "เปลี่ยนชื่อหรือลบ " + l.name,
              "aria-expanded": more === l.id,
              onclick() {
                more = more === l.id ? null : l.id;
                sheetFn();
              },
            },
            "แก้",
          ),
        );
        r.append(act);
        if (more === l.id) {
          const m = E("div", { class: "lab__more" }),
            i = E("input", {
              class: "lab__in",
              maxlength: MAX_LAB_NAME,
              "aria-label": "ชื่อผัง",
            });
          i.value = l.name;
          let sure = false;
          m.append(
            i,
            E(
              "button",
              {
                async onclick() {
                  const v = i.value.trim();
                  if (!v) return i.focus();
                  this.disabled = true;
                  try {
                    await store.rename(l.id, v);
                    if (cur.id === l.id) cur.name = v;
                    more = null;
                    bar();
                  } catch (e) {
                    toast(e.message, 6000);
                  }
                  if (sheetFn) sheetFn();
                },
              },
              "เปลี่ยนชื่อ",
            ),
          );
          m.append(
            l.current
              ? E("small", {}, "ลบไม่ได้ขณะเป็นผังปัจจุบัน")
              : E(
                  "button",
                  {
                    class: "lab__del",
                    async onclick() {
                      if (!sure) {
                        sure = true;
                        this.textContent = "ยืนยันการลบ";
                        return;
                      }
                      this.disabled = true;
                      try {
                        await store.drop(l.id);
                        more = null;
                        if (cur.id === l.id) openL(first());
                        toast("ลบผังแล้ว");
                      } catch (e) {
                        toast(e.message, 6000);
                      }
                      if (sheetFn) sheetFn();
                    },
                  },
                  "ลบ",
                ),
          );
          r.append(m);
        }
        b.append(r);
      }
      if (!LAYS().length)
        b.append(E("p", {}, "ยังไม่มีผังที่บันทึกไว้ เพิ่มของแล้วบันทึกเป็นแบบแรกได้"));
      const f = E("div", { class: "lab__foot" });
      f.append(
        E(
          "button",
          { class: "lab__pri", onclick: () => saveSheet() },
          "บันทึกที่เห็นอยู่เป็นผังใหม่",
        ),
      );
      b.append(f);
    });
  const first = () => (LAYS().find((l) => l.current) || LAYS()[0])?.id;
  const saveSheet = (then) =>
    sheet("บันทึกเป็นผังใหม่", (b) => {
      const f = E("form"),
        i = E("input", {
          class: "lab__in",
          maxlength: MAX_LAB_NAME,
          "aria-label": "ชื่อผัง",
        });
      i.value = "แบบที่ " + (store.list().length + 1);
      const g = E("button", { class: "lab__pri", submit: 1 }, "บันทึก"),
        w2 = E("div", { class: "lab__foot" });
      w2.append(g);
      f.append(
        E(
          "p",
          {},
          store.live
            ? "เห็นเฉพาะกรรมการจนกว่าจะตั้งเป็นผังปัจจุบัน การแก้หลังจากนี้บันทึกอัตโนมัติ"
            : "โหมดตัวอย่าง ไม่บันทึก",
        ),
        i,
        w2,
      );
      b.append(f);
      f.onsubmit = async (ev) => {
        ev.preventDefault();
        const v = i.value.trim();
        if (!v) {
          i.focus();
          return;
        }
        g.disabled = true;
        g.textContent = "กำลังบันทึก";
        try {
          const id = await store.create(v, items);
          if (store.live) LS.set("lab-draft", null);
          dirty = false;
          closeS();
          if (then) then();
          else {
            undo = [];
            redo = [];
            cur = { id, name: v };
            bar();
          }
          toast('บันทึก "' + v + '" แล้ว');
        } catch (er) {
          g.disabled = false;
          g.textContent = "บันทึก";
          toast(er.message, 6000);
        }
      };
      setTimeout(() => i.select(), 0);
    });
  const addSheet = () =>
    sheet("เพิ่มของ", (b) => {
      for (const [c, nm] of LAB_GROUPS) {
        b.append(E("h3", {}, nm));
        const g = E("div", { class: "lab__cat" });
        for (const t in TYPES)
          if (TYPES[t].c === c) {
            const D = TYPES[t],
              x = E("button", {
                onclick() {
                  closeS();
                  addItem(t);
                },
              }),
              i = E("i");
            i.style.background = D.k;
            const s2 = E("span", {}, D.n);
            s2.append(
              E(
                "small",
                {},
                `${Math.round(D.w * 100)} × ${Math.round(D.d * 100)} ซม.`,
              ),
            );
            x.append(i, s2);
            g.append(x);
          }
        b.append(g);
      }
    });
  const help = () =>
    sheet("วิธีใช้", (b) => {
      const ed = (l) => (canEdit ? l : []);
      const dl = (L3) => {
        const d = E("dl");
        for (const [a, c] of L3) d.append(E("dt", {}, a), E("dd", {}, c));
        return d;
      };
      b.append(
        E("h3", {}, "นิ้ว"),
        dl([
          ...ed([["แตะ", "เลือกของ แล้วลากชิ้นที่เลือกเพื่อย้าย"]]),
          [canEdit ? "ลากพื้นว่าง" : "ลาก", "หมุนดูรอบห้อง"],
          ["สองนิ้ว", "ซูมและเลื่อนภาพ"],
          ...ed([["เลือกหลายชิ้น", "แตะทีละชิ้น หรือลากกรอบครอบทั้งกลุ่ม"]]),
        ]),
        E("h3", {}, "เมาส์และคีย์บอร์ด"),
        dl([
          ...ed([
            ["ลากของ", "ย้าย"],
            ["Shift + คลิก", "เลือกเพิ่ม"],
          ]),
          ["ลูกกลิ้ง", "ซูม"],
          ["คลิกขวาลาก", "เลื่อนภาพ"],
          ...ed([
            ["R", "หมุน 90° (Shift+R หมุน 15°)"],
            ["ลูกศร", "เลื่อน 5 ซม. (Shift = 30 ซม.)"],
            ["Ctrl+D / Delete", "ทำซ้ำ / ลบ"],
            ["N / P", "เลือกชิ้นถัดไป / ก่อนหน้า"],
          ]),
          ["W A S D", "เดิน ในมุมมองเดินในห้อง"],
        ]),
        E("h3", {}, "ขนาดเชื่อได้แค่ไหน"),
        E(
          "p",
          {},
          `ห้องนี้วัดจากรูปถ่ายโดยนับกระเบื้องแผ่นละ 30 ซม. ได้ราว ${RW.toFixed(1)} × ${RD.toFixed(1)} ม. ตำแหน่งอาจคลาดเคลื่อน 10 ถึง 30 ซม. ก่อนย้ายของจริงให้วัดจุดสำคัญด้วยตลับเมตร`,
        ),
      );
    });

  const setMode = (m) => {
    mode = m;
    root
      .querySelectorAll("[data-m]")
      .forEach((x) => x.setAttribute("aria-pressed", x.dataset.m === m));
    if (m === "walk") {
      sel.clear();
      P.x = tx(18);
      P.z = tz(25);
      P.yaw = -0.06;
      P.pitch = -0.08;
      setMulti(false);
      const tch = matchMedia("(pointer:coarse)").matches;
      $("walktip").textContent = tch
        ? "ก้านซ้ายเพื่อเดิน ลากหน้าจอเพื่อหันมอง"
        : "กด W A S D เพื่อเดิน ลากเมาส์เพื่อหันมอง";
      canvas.focus({ preventScroll: true });
    } else fit();
    $("stick").hidden = m !== "walk" || !matchMedia("(pointer:coarse)").matches;
    $("walktip").hidden = m !== "walk";
    mark();
    $("tools").hidden = !canEdit || m === "walk";
    compare();
  };
  const setMulti = (v) => {
    multi = v;
    $("multi").setAttribute("aria-pressed", v);
    if (v) toast("แตะทีละชิ้น หรือลากกรอบครอบทั้งกลุ่ม");
  };

  /* ---------- เมาส์และนิ้ว ---------- */
  const ray = new THREE.Raycaster(),
    plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0),
    pt = new THREE.Vector2(),
    ptr = new Map();
  let drag = null;
  const aim = (x, y) => {
    pt.set((x / vw()) * 2 - 1, 1 - (y / vh()) * 2);
    camera();
    ray.setFromCamera(pt, C);
  };
  const pickAt = (x, y) => {
    aim(x, y);
    const h = ray.intersectObjects(Object.values(meshes), false)[0];
    return h || null;
  };
  const onPlane = (x, y, h) => {
    aim(x, y);
    plane.constant = -h;
    return ray.ray.intersectPlane(plane, new THREE.Vector3());
  };
  const pan = (dx, dy) => {
    const f = (2 * O.r * Math.tan(rad(C.fov / 2))) / vh(),
      c = Math.cos(O.th),
      q = Math.sin(O.th),
      v = mode === "top" ? 1 : 1 / Math.max(0.35, Math.cos(O.ph));
    O.x -= (dx * c + dy * v * q) * f;
    O.z -= (-dx * q + dy * v * c) * f;
    O.x = Math.min(RW, Math.max(0, O.x));
    O.z = Math.min(RD, Math.max(0, O.z));
    dirtyR();
  };
  const zoom = (k) => {
    const b = mode === "top" ? [25, 260] : [3, 70];
    O.r = Math.min(b[1], Math.max(b[0], O.r * k));
    dirtyR();
  };
  on(canvas, "contextmenu", (ev) => ev.preventDefault());
  on(canvas, "pointerdown", (ev) => {
    canvas.setPointerCapture(ev.pointerId);
    const [x, y] = at(ev);
    ptr.set(ev.pointerId, [x, y]);
    canvas.focus({ preventScroll: true });
    if (ptr.size === 2) {
      if (drag && drag.k === "move") cancelMove();
      $("mar").hidden = true;
      const [a, b] = [...ptr.values()];
      drag = {
        k: "pinch",
        d: Math.hypot(a[0] - b[0], a[1] - b[1]),
        m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
      };
      return;
    }
    if (ptr.size > 2) return;
    drag = {
      k: "tap",
      x,
      y,
      px: x,
      py: y,
      touch: ev.pointerType !== "mouse",
      btn: ev.button,
      add: canEdit && (ev.shiftKey || multi),
    };
    if (mode === "walk") {
      drag.k = "look";
      return;
    }
    if (ev.button || !canEdit) return;
    const h = pickAt(x, y);
    if (h) {
      drag.hit = h.object.userData.id;
      drag.h = h.point.y;
      drag.p = h.point.clone();
    }
  });
  const beginMove = () => {
    if (!sel.has(drag.hit)) {
      sel = new Set([drag.hit]);
    }
    drag.k = "move";
    drag.ids = [...sel];
    drag.from = {};
    for (const k of drag.ids) drag.from[k] = clone(items[k]);
    drag.box = centre()[2];
    drag.chairs = drag.ids.every((k) => isC(items[k]));
    drag.others = Object.entries(items)
      .filter(([k, o]) => !sel.has(k) && !isC(o))
      .map(([, o]) => aabb(o));
    mark();
  };
  const cancelMove = () => {
    for (const k of drag.ids) items[k] = drag.from[k];
    sync();
  };
  const snap = (dx, dz) => {
    const b = drag.box,
      near = 0.08;
    dx = Math.max(-b[0], Math.min(RW - b[2], dx));
    dz = Math.max(-b[1], Math.min(RD - b[3], dz));
    if (drag.chairs) return [dx, dz];
    let bx = near,
      bz = near,
      ox = 0,
      oz = 0;
    const a = [b[0] + dx, b[1] + dz, b[2] + dx, b[3] + dz];
    for (const o of drag.others.concat([[0, 0, RW, RD]])) {
      const wl = o[2] === RW && o[0] === 0,
        nz = o[1] < a[3] + 0.4 && o[3] > a[1] - 0.4,
        nx = o[0] < a[2] + 0.4 && o[2] > a[0] - 0.4;
      if (nz)
        for (const [p, q] of wl
          ? [
              [a[0], 0],
              [a[2], RW],
            ]
          : [
              [a[0], o[2]],
              [a[2], o[0]],
              [a[0], o[0]],
              [a[2], o[2]],
            ]) {
          const g = q - p;
          if (Math.abs(g) < bx) {
            bx = Math.abs(g);
            ox = g;
          }
        }
      if (nx)
        for (const [p, q] of wl
          ? [
              [a[1], 0],
              [a[3], RD],
            ]
          : [
              [a[1], o[3]],
              [a[3], o[1]],
              [a[1], o[1]],
              [a[3], o[3]],
            ]) {
          const g = q - p;
          if (Math.abs(g) < bz) {
            bz = Math.abs(g);
            oz = g;
          }
        }
    }
    return [dx + ox, dz + oz];
  };
  on(canvas, "pointermove", (ev) => {
    const [x, y] = at(ev);
    if (!ptr.has(ev.pointerId)) {
      if (canEdit && ev.pointerType === "mouse" && mode !== "walk")
        canvas.style.cursor = pickAt(x, y) ? "grab" : "default";
      return;
    }
    ptr.set(ev.pointerId, [x, y]);
    if (!drag) return;
    if (drag.k === "pinch") {
      if (ptr.size < 2) return;
      const [a, b] = [...ptr.values()],
        d = Math.hypot(a[0] - b[0], a[1] - b[1]),
        m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if (mode !== "walk") {
        zoom(drag.d / Math.max(d, 1));
        pan(m[0] - drag.m[0], m[1] - drag.m[1]);
      }
      drag.d = d;
      drag.m = m;
      return;
    }
    const dx = x - drag.px,
      dy = y - drag.py;
    if (drag.k === "tap") {
      if (Math.hypot(x - drag.x, y - drag.y) < (drag.touch ? 9 : 4)) return;
      if (drag.btn) drag.k = "pan";
      else if (drag.hit && (sel.has(drag.hit) || (!drag.touch && !drag.add)))
        beginMove();
      else if (drag.add) {
        drag.k = "mar";
        $("mar").hidden = false;
      } else drag.k = mode === "top" ? "pan" : "orbit";
    }
    drag.px = x;
    drag.py = y;
    if (drag.k === "orbit") {
      O.th -= dx * 0.006;
      O.ph = Math.min(1.42, Math.max(0.08, O.ph - dy * 0.005));
      dirtyR();
    } else if (drag.k === "pan") pan(dx, dy);
    else if (drag.k === "look") {
      P.yaw += dx * 0.0045;
      P.pitch = Math.min(1.1, Math.max(-1.1, P.pitch + dy * 0.004));
      dirtyR();
    } else if (drag.k === "mar") {
      const s2 = $("mar").style;
      s2.left = Math.min(x, drag.x) + "px";
      s2.top = Math.min(y, drag.y) + "px";
      s2.width = Math.abs(x - drag.x) + "px";
      s2.height = Math.abs(y - drag.y) + "px";
    } else if (drag.k === "move") {
      canvas.style.cursor = "grabbing";
      const p = onPlane(x, y, drag.h);
      if (!p) return;
      const [ax, az] = snap(p.x - drag.p.x, p.z - drag.p.z);
      for (const k of drag.ids) {
        if (!drag.from[k] || !items[k]) continue;
        items[k].x = r2(drag.from[k].x + ax);
        items[k].z = r2(drag.from[k].z + az);
        meshes[k].position.set(items[k].x, 0, items[k].z);
      }
      mark();
      shadow();
    }
  });
  const up = (ev) => {
    if (!ptr.delete(ev.pointerId)) return;
    const g = drag;
    if (!g) return;
    if (g.k === "pinch") {
      drag = ptr.size ? { k: "none" } : null;
      return;
    }
    drag = null;
    canvas.style.cursor = "default";
    if (ev.type === "pointercancel") {
      if (g.k === "move") {
        for (const k of g.ids) items[k] = g.from[k];
        sync();
      }
      $("mar").hidden = true;
      return;
    }
    if (g.k === "tap" && !g.btn && mode !== "walk") {
      if (g.hit) {
        if (g.add) {
          if (!sel.delete(g.hit)) sel.add(g.hit);
        } else sel = new Set([g.hit]);
      } else if (!g.add) sel.clear();
      mark();
    } else if (g.k === "mar") {
      $("mar").hidden = true;
      const a = [
        Math.min(g.x, g.px),
        Math.min(g.y, g.py),
        Math.max(g.x, g.px),
        Math.max(g.y, g.py),
      ];
      camera();
      for (const k in items) {
        V.set(items[k].x, 0.4, items[k].z).project(C);
        const x = ((V.x + 1) * vw()) / 2,
          y = ((1 - V.y) * vh()) / 2;
        if (x > a[0] && x < a[2] && y > a[1] && y < a[3]) sel.add(k);
      }
      mark();
    } else if (g.k === "move") {
      const ch = {};
      for (const k of g.ids) if (items[k]) ch[k] = [g.from[k], clone(items[k])];
      commit(ch);
    }
  };
  on(canvas, "pointerup", up);
  on(canvas, "pointercancel", up);
  on(
    canvas,
    "wheel",
    (ev) => {
      ev.preventDefault();
      if (mode !== "walk")
        zoom(Math.exp(ev.deltaY * (ev.ctrlKey ? 0.01 : 0.0012)));
    },
    { passive: false },
  );

  /* ---------- เดิน ---------- */
  const keys = {},
    joy = [0, 0];
  {
    const st = $("stick"),
      kn = st.firstElementChild;
    let pid = null;
    const mv = (ev) => {
      const r = st.getBoundingClientRect();
      let x = (ev.clientX - r.left - 60) / 44,
        y = (ev.clientY - r.top - 60) / 44;
      const l = Math.hypot(x, y);
      if (l > 1) {
        x /= l;
        y /= l;
      }
      joy[0] = x;
      joy[1] = y;
      kn.style.transform = `translate(${x * 34}px,${y * 34}px)`;
      dirtyR();
    };
    st.onpointerdown = (ev) => {
      pid = ev.pointerId;
      st.setPointerCapture(pid);
      mv(ev);
    };
    st.onpointermove = (ev) => {
      if (ev.pointerId === pid) mv(ev);
    };
    st.onpointerup = st.onpointercancel = () => {
      pid = null;
      joy[0] = joy[1] = 0;
      kn.style.transform = "";
    };
  }
  const blocked = (x, z) => {
    if (x < 0.25 || z < 0.25 || x > RW - 0.25 || z > RD - 0.25) return true;
    for (const k in items) {
      const v = items[k];
      if (Math.abs(v.x - x) + Math.abs(v.z - z) > 3 || isC(v)) continue;
      const a = rad(v.r),
        dx = x - v.x,
        dz = z - v.z,
        lx = dx * Math.cos(a) - dz * Math.sin(a),
        lz = dx * Math.sin(a) + dz * Math.cos(a);
      if (Math.abs(lx) < v.w / 2 + 0.16 && Math.abs(lz) < v.d / 2 + 0.16)
        return true;
    }
    return false;
  };
  let last = 0,
    raf = 0;
  const loop = (t) => {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (t - last) / 1000);
    last = t;
    if (mode === "walk") {
      let f =
          (keys.KeyW || keys.ArrowUp ? 1 : 0) -
          (keys.KeyS || keys.ArrowDown ? 1 : 0) -
          joy[1],
        r = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + joy[0];
      const tn = (keys.ArrowLeft ? 1 : 0) - (keys.ArrowRight ? 1 : 0);
      if (tn) {
        P.yaw += tn * 1.7 * dt;
        need = true;
      }
      if (f || r) {
        const l = Math.max(1, Math.hypot(f, r)),
          v = (2.1 * dt) / l,
          sx = (-Math.sin(P.yaw) * f + Math.cos(P.yaw) * r) * v,
          sz = (-Math.cos(P.yaw) * f - Math.sin(P.yaw) * r) * v,
          st = blocked(P.x, P.z);
        if (st || !blocked(P.x + sx, P.z))
          P.x = Math.min(RW - 0.25, Math.max(0.25, P.x + sx));
        if (st || !blocked(P.x, P.z + sz))
          P.z = Math.min(RD - 0.25, Math.max(0.25, P.z + sz));
        need = true;
      }
    }
    if (need) {
      need = false;
      draw();
    }
  };

  /* ---------- ปุ่ม ---------- */
  const doU = () => {
      const c = undo.pop();
      if (c) {
        redo.push(c);
        apply(c, 0);
      }
    },
    doR = () => {
      const c = redo.pop();
      if (c) {
        undo.push(c);
        apply(c, 1);
      }
    };
  $("undo").onclick = doU;
  $("redo").onclick = doR;
  $("helpb").onclick = help;
  if (canEdit) $("pick").onclick = layouts;
  $("addb").onclick = addSheet;
  $("saveb").onclick = () => saveSheet();
  $("multi").onclick = () => setMulti(!multi);
  $("r90").onclick = () => turn(-90);
  $("rm").onclick = () => turn(15);
  $("rp").onclick = () => turn(-15);
  $("dup").onclick = dupe;
  $("del").onclick = remove;
  $("sclose").onclick = () => {
    sel.clear();
    setMulti(false);
    mark();
  };
  $("sizeb").onclick = () => {
    const h = ($("size").hidden = !$("size").hidden);
    $("sizeb").setAttribute("aria-expanded", !h);
  };
  $("size").onsubmit = (ev) => {
    ev.preventDefault();
    const a = +$("sw").value / 100,
      b = +$("sd").value / 100;
    if (!(a >= 0.2 && a <= 4 && b >= 0.2 && b <= 4))
      return toast("ใส่ขนาดระหว่าง 20 ถึง 400 ซม.");
    document.activeElement.blur();
    edit((v) => {
      v.w = r2(a);
      v.d = r2(b);
    });
  };
  root
    .querySelectorAll("[data-m]")
    .forEach((b) => (b.onclick = () => setMode(b.dataset.m)));
  on(dlg, "pointerdown", (ev) => {
    if (ev.target === dlg) closeS();
  });
  on(dlg, "close", () => {
    sheetFn = null;
  });
  let nud = null,
    nt;
  const nudge = (x, z) => {
      if (!nud) {
        nud = {};
        for (const k of sel) nud[k] = clone(items[k]);
      }
      for (const k of sel) {
        items[k].x = r2(items[k].x + x);
        items[k].z = r2(items[k].z + z);
      }
      keepAll([...sel].map((k) => items[k]));
      sync();
      clearTimeout(nt);
      nt = setTimeout(endN, 450);
    },
    endN = () => {
      clearTimeout(nt);
      if (!nud) return;
      const ch = {};
      for (const k in nud) if (items[k]) ch[k] = [nud[k], clone(items[k])];
      nud = null;
      commit(ch);
    };
  /* ฟังทั้งหน้าเพื่อให้คีย์ลัดใช้ได้โดยไม่ต้องคลิกโมเดลก่อน แต่ไม่แย่งคีย์จากช่องกรอกหรือส่วนอื่นของเว็บ */
  on(document, "keydown", (ev) => {
    if (
      dlg.open ||
      ev.defaultPrevented ||
      /INPUT|TEXTAREA|SELECT/.test(ev.target.tagName) ||
      !(ev.target === document.body || root.contains(ev.target))
    )
      return;
    const c = ev.code,
      md = ev.ctrlKey || ev.metaKey;
    if (!canEdit && mode !== "walk") return;
    if (md && c === "KeyZ") {
      ev.preventDefault();
      endN();
      if (ev.shiftKey) doR();
      else doU();
      return;
    }
    if (md && c === "KeyY") {
      ev.preventDefault();
      doR();
      return;
    }
    if (mode === "walk") {
      if (md) return;
      keys[c] = 1;
      if (c.startsWith("Arrow")) ev.preventDefault();
      return;
    }
    if (md && c === "KeyD" && sel.size) {
      ev.preventDefault();
      endN();
      dupe();
      return;
    }
    if (md) return;
    if (c === "KeyN" || c === "KeyP") {
      if (!Object.keys(items).length) return;
      const L4 = Object.keys(items).sort(
          (a, b) => items[a].x - items[b].x || items[a].z - items[b].z,
        ),
        i = L4.indexOf([...sel][0]),
        k = L4[(i + (c === "KeyN" ? 1 : -1) + L4.length) % L4.length];
      endN();
      sel = new Set([k]);
      mark();
      toast(TYPES[items[k].t].n, 1500);
      return;
    }
    if (!sel.size) return;
    if (ev.key === "Escape") {
      endN();
      sel.clear();
      mark();
    } else if (c === "Delete" || c === "Backspace") {
      ev.preventDefault();
      endN();
      remove();
    } else if (c === "KeyR") {
      endN();
      turn(ev.shiftKey ? -15 : -90);
    } else if (c.startsWith("Arrow") && !/BUTTON/.test(ev.target.tagName)) {
      ev.preventDefault();
      const q = ev.shiftKey ? 0.3048 : 0.05,
        a = (Math.round(O.th / (Math.PI / 2)) * Math.PI) / 2,
        v = {
          ArrowLeft: [-1, 0],
          ArrowRight: [1, 0],
          ArrowUp: [0, -1],
          ArrowDown: [0, 1],
        }[c];
      nudge(
        (v[0] * Math.cos(a) + v[1] * Math.sin(a)) * q,
        (-v[0] * Math.sin(a) + v[1] * Math.cos(a)) * q,
      );
    }
  });
  on(document, "keyup", (ev) => {
    keys[ev.code] = 0;
  });
  on(window, "blur", () => {
    for (const k in keys) keys[k] = 0;
  });
  const ro = new ResizeObserver(() => {
    const p = C.aspect < 0.8;
    size();
    if (C.aspect < 0.8 !== p && mode !== "walk") fit();
    draw();
  });
  /* ---------- เริ่ม ---------- */
  size();
  store.load(opts.layouts);
  const dr = store.live && LS.get("lab-draft");
  if (dr && Object.keys(cleanLab(dr.items)).length) {
    items = cleanLab(dr.items);
    cur.name = String(dr.name || "ผังใหม่").slice(0, 60);
    dirty = true;
  } else openL(first());
  setMode("orbit");
  sync();
  bar();
  $("load").hidden = true;
  ro.observe(root);
  raf = requestAnimationFrame(loop);
  const poll = store.live ? setInterval(() => store.pull(), 8000) : 0;
  if (!LS.get("lab-seen")) {
    LS.set("lab-seen", 1);
    const t = matchMedia("(pointer:coarse)").matches;
    toast(
      !canEdit
        ? "ลากเพื่อหมุนดูรอบห้อง"
        : t
          ? "แตะโต๊ะหรือเก้าอี้เพื่อเลือก แล้วลากเพื่อย้าย"
          : "ลากโต๊ะหรือเก้าอี้เพื่อย้าย ลากพื้นว่างเพื่อหมุนดู",
      5000,
    );
  }
  return () => {
    cancelAnimationFrame(raf);
    clearInterval(poll);
    clearTimeout(tt);
    endN();
    ro.disconnect();
    if (dlg.open) dlg.close();
    S.traverse((o) => {
      o.geometry?.dispose();
      for (const m of [o.material].flat())
        if (m) {
          m.map?.dispose();
          m.dispose();
        }
    });
    for (const k in geoCache) geoCache[k].dispose();
    R.dispose();
    canvas.remove();
  };
}
