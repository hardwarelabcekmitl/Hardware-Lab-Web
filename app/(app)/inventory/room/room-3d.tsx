"use client";

import { useEffect, useImperativeHandle, useRef, type Ref } from "react";
import { ROOM, ROOM_TYPES, fitItem, type RoomItem } from "@/lib/room-format";

// ผังห้องแบบ 3 มิติ วาดด้วย three.js (ตัวเดียวกับเครื่องมือผังห้องเดิมของ Pentor) โหลดเฉพาะหน้านี้
// สีทุกสีอ่านจาก token ของเว็บ ป้ายรหัสเป็น HTML วางทับ จึงใช้ฟอนต์ของเว็บและกดได้
// ไม่มีภาพเคลื่อนไหวเอง วาดใหม่เฉพาะตอนหมุน ซูม ลากของ หรือข้อมูลเปลี่ยน
// โหมดแก้ผัง: ลากของบนพื้นเพื่อย้าย ลากที่ว่างเพื่อหมุนกล้อง
export type StageApi = {
  // จุดบนพื้นห้อง (ซม.) ที่ตรงกับตำแหน่งบนจอ ใช้ตอนลากของจากแถบมาวาง คืน null ถ้าอยู่นอกเวที
  pointAt: (
    clientX: number,
    clientY: number,
  ) => { x: number; y: number } | null;
};
type Live = {
  items: RoomItem[];
  selected: number | null;
  hot: number[];
  bad: number[];
  editing: boolean;
  onSelect: (id: number | null) => void;
  onDragStart: () => void;
  onMove: (id: number, next: Partial<RoomItem>) => void;
  onFail: () => void;
};
type Scene = StageApi & { sync: (l: Live) => void };
const WALL_H = 120;

export function Room3D({ ref, ...props }: Live & { ref?: Ref<StageApi> }) {
  const host = useRef<HTMLDivElement>(null);
  const scene = useRef<Scene | null>(null);
  const live = useRef<Live>(props);

  useImperativeHandle(ref, () => ({
    pointAt: (x, y) => scene.current?.pointAt(x, y) ?? null,
  }));

  const {
    items,
    selected,
    hot,
    bad,
    editing,
    onSelect,
    onDragStart,
    onMove,
    onFail,
  } = props;
  useEffect(() => {
    live.current = {
      items,
      selected,
      hot,
      bad,
      editing,
      onSelect,
      onDragStart,
      onMove,
      onFail,
    };
    scene.current?.sync(live.current);
  }, [
    items,
    selected,
    hot,
    bad,
    editing,
    onSelect,
    onDragStart,
    onMove,
    onFail,
  ]);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let dead = false;
    let dispose = () => {};
    void (async () => {
      const THREE = await import("three");
      const { OrbitControls } =
        await import("three/examples/jsm/controls/OrbitControls.js");
      if (dead) return;

      let renderer: import("three").WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      } catch {
        live.current.onFail();
        return;
      }
      renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
      const canvas = renderer.domElement;
      el.prepend(canvas);
      const labels = document.createElement("div");
      labels.className = "room3d__labels";
      el.append(labels);

      // token เป็น oklch ซึ่ง three.js อ่านไม่ได้ จึงให้ canvas แปลงเป็น rgb ให้
      const css = getComputedStyle(el);
      const probe = document.createElement("canvas");
      probe.width = probe.height = 1;
      const g = probe.getContext("2d", { willReadFrequently: true });
      const tone = (name: string) => {
        if (!g) return new THREE.Color(0x8899aa);
        g.clearRect(0, 0, 1, 1);
        g.fillStyle = css.getPropertyValue(name).trim() || "#8899aa";
        g.fillRect(0, 0, 1, 1);
        const d = g.getImageData(0, 0, 1, 1).data;
        return new THREE.Color().setRGB(
          d[0] / 255,
          d[1] / 255,
          d[2] / 255,
          THREE.SRGBColorSpace,
        );
      };
      const C = {
        floor: tone("--color-surface"),
        grid: tone("--color-rule"),
        wall: tone("--color-rule"),
        edge: tone("--color-rule-2"),
        plain: tone("--color-hover"),
        store: tone("--color-lv-0"),
        coded: tone("--color-lv-1"),
        warn: tone("--color-want-soft"),
        zone: tone("--color-pressed"),
        on: tone("--color-accent"),
        bad: tone("--color-error"),
      };

      const world = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(42, 1, 10, 10000);
      const controls = new OrbitControls(camera, canvas);
      controls.maxPolarAngle = Math.PI / 2.05;
      controls.minDistance = 250;
      controls.maxDistance = 3200;
      controls.target.set(0, 40, 0);
      world.add(new THREE.HemisphereLight(0xffffff, 0xb8bcc6, 2.2));
      const sun = new THREE.DirectionalLight(0xffffff, 1.1);
      sun.position.set(-400, 1200, 500);
      world.add(sun);

      const floor = new THREE.Mesh(
        new THREE.PlaneGeometry(ROOM.w, ROOM.h),
        new THREE.MeshLambertMaterial({ color: C.floor }),
      );
      floor.rotation.x = -Math.PI / 2;
      world.add(floor);
      const gp: number[] = [];
      for (let x = 0; x <= ROOM.w; x += 50)
        gp.push(
          x - ROOM.w / 2,
          0.5,
          -ROOM.h / 2,
          x - ROOM.w / 2,
          0.5,
          ROOM.h / 2,
        );
      for (let z = 0; z <= ROOM.h; z += 50)
        gp.push(
          -ROOM.w / 2,
          0.5,
          z - ROOM.h / 2,
          ROOM.w / 2,
          0.5,
          z - ROOM.h / 2,
        );
      const gridGeo = new THREE.BufferGeometry();
      gridGeo.setAttribute("position", new THREE.Float32BufferAttribute(gp, 3));
      world.add(
        new THREE.LineSegments(
          gridGeo,
          new THREE.LineBasicMaterial({ color: C.grid }),
        ),
      );
      const wallMat = new THREE.MeshLambertMaterial({
        color: C.wall,
        transparent: true,
        opacity: 0.45,
      });
      for (const [w, d, x, z] of [
        [ROOM.w, 8, 0, -ROOM.h / 2 - 4],
        [ROOM.w, 8, 0, ROOM.h / 2 + 4],
        [8, ROOM.h + 16, -ROOM.w / 2 - 4, 0],
        [8, ROOM.h + 16, ROOM.w / 2 + 4, 0],
      ]) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, WALL_H, d), wallMat);
        m.position.set(x, WALL_H / 2, z);
        world.add(m);
      }

      const group = new THREE.Group();
      world.add(group);
      const edgeMat = new THREE.LineBasicMaterial({ color: C.edge });
      type Piece = {
        item: RoomItem;
        mesh: import("three").Mesh;
        mat: import("three").MeshLambertMaterial;
        top: import("three").Vector3;
        label: HTMLButtonElement | null;
      };
      const pieces = new Map<number, Piece>();

      const baseTone = (it: RoomItem) => {
        const t = ROOM_TYPES[it.type];
        if (it.type === "zone") return C.zone;
        if (t.group === "plan") return C.warn;
        if (t.group === "room") return C.wall;
        if (it.code) return C.coded;
        return t.storage ? C.store : C.plain;
      };
      const drop = (p: Piece) => {
        group.remove(p.mesh);
        p.mesh.geometry.dispose();
        p.mat.dispose();
        p.label?.remove();
      };
      const place = (p: Piece, it: RoomItem) => {
        const t = ROOM_TYPES[it.type];
        p.item = it;
        p.mesh.position.set(
          it.x + it.w / 2 - ROOM.w / 2,
          t.base + t.tall / 2,
          it.y + it.h / 2 - ROOM.h / 2,
        );
        p.top.set(p.mesh.position.x, t.base + t.tall + 8, p.mesh.position.z);
      };
      // สร้างเฉพาะชิ้นที่ชนิดหรือขนาดเปลี่ยน ชิ้นที่แค่ย้ายตำแหน่งขยับของเดิม การลากจึงลื่น
      const build = (list: RoomItem[]) => {
        const keep = new Set(list.map((i) => i.id));
        for (const [id, p] of pieces)
          if (!keep.has(id)) {
            drop(p);
            pieces.delete(id);
          }
        for (const it of list) {
          const old = pieces.get(it.id);
          if (
            old &&
            old.item.type === it.type &&
            old.item.w === it.w &&
            old.item.h === it.h
          ) {
            place(old, it);
            continue;
          }
          if (old) drop(old);
          const t = ROOM_TYPES[it.type];
          const geo = new THREE.BoxGeometry(it.w, t.tall, it.h);
          const mat = new THREE.MeshLambertMaterial({ transparent: true });
          const mesh = new THREE.Mesh(geo, mat);
          mesh.userData.id = it.id;
          if (it.type !== "zone")
            mesh.add(
              new THREE.LineSegments(new THREE.EdgesGeometry(geo), edgeMat),
            );
          group.add(mesh);
          const piece: Piece = {
            item: it,
            mesh,
            mat,
            top: new THREE.Vector3(),
            label: null,
          };
          place(piece, it);
          pieces.set(it.id, piece);
        }
      };

      const paint = ({ selected, hot, bad }: Live) => {
        const dim = hot.length > 0;
        for (const p of pieces.values()) {
          const on = p.item.id === selected || hot.includes(p.item.id);
          const clash = bad.includes(p.item.id);
          p.mat.color.copy(on ? C.on : clash ? C.bad : baseTone(p.item));
          p.mat.opacity = on
            ? 1
            : dim
              ? 0.28
              : clash
                ? 0.75
                : ROOM_TYPES[p.item.type].group === "room"
                  ? 0.6
                  : 1;
          // ป้าย: ของที่มีรหัสตำแหน่งแสดงรหัส ของที่ถูกเลือกหรือค้นพบแสดงชื่อ
          const text = on ? p.item.name : p.item.code;
          if (!text) {
            p.label?.remove();
            p.label = null;
            continue;
          }
          if (!p.label) {
            const b = document.createElement("button");
            b.type = "button";
            const id = p.item.id;
            b.addEventListener("click", () => live.current.onSelect(id));
            labels.append(b);
            p.label = b;
          }
          p.label.textContent =
            on && p.item.code ? `${p.item.code} ${p.item.name}` : text;
          p.label.className = on ? "room3d__label is-on" : "room3d__label";
        }
      };

      const v = new THREE.Vector3();
      const render = () => {
        renderer.render(world, camera);
        const w = el.clientWidth;
        const h = el.clientHeight;
        for (const p of pieces.values()) {
          if (!p.label) continue;
          v.copy(p.top).project(camera);
          const hidden =
            v.z > 1 || Math.abs(v.x) > 1.05 || Math.abs(v.y) > 1.05;
          p.label.style.display = hidden ? "none" : "";
          p.label.style.transform = `translate(-50%, -100%) translate(${((v.x + 1) / 2) * w}px, ${((1 - v.y) / 2) * h}px)`;
        }
      };
      controls.addEventListener("change", render);

      // จอแคบถอยกล้องออก ให้เห็นทั้งห้อง
      const frame = () => {
        const w = el.clientWidth || 1;
        const h = el.clientHeight || 1;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      };
      frame();
      const k = Math.min(2.6, Math.max(1, 1.7 / camera.aspect));
      camera.position.set(-520 * k, 800 * k, 760 * k);
      controls.update();
      const ro = new ResizeObserver(() => {
        frame();
        render();
      });
      ro.observe(el);

      const ray = new THREE.Raycaster();
      const at = new THREE.Vector2();
      const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
      const hitPoint = new THREE.Vector3();
      const aim = (clientX: number, clientY: number) => {
        const r = canvas.getBoundingClientRect();
        if (
          clientX < r.left ||
          clientX > r.right ||
          clientY < r.top ||
          clientY > r.bottom
        )
          return false;
        at.set(
          ((clientX - r.left) / r.width) * 2 - 1,
          -((clientY - r.top) / r.height) * 2 + 1,
        );
        ray.setFromCamera(at, camera);
        return true;
      };
      // จุดที่รังสีจากจอตัดกับระนาบแนวนอนที่ความสูง y
      const onPlane = (y: number) => {
        plane.constant = -y;
        return ray.ray.intersectPlane(plane, hitPoint);
      };
      const pick = () =>
        ray.intersectObjects(
          [...pieces.values()].map((p) => p.mesh),
          false,
        )[0];

      // กด: ถ้าโดนของและอยู่ในโหมดแก้ผัง = เริ่มลากของ (ปิดการหมุนกล้องชั่วคราว) ไม่อย่างนั้นปล่อยให้หมุนกล้อง
      let down: [number, number] | null = null;
      let drag: {
        id: number;
        y: number;
        dx: number;
        dz: number;
        started: boolean;
      } | null = null;
      const onDown = (e: PointerEvent) => {
        down = [e.clientX, e.clientY];
        if (
          !live.current.editing ||
          e.button !== 0 ||
          !aim(e.clientX, e.clientY)
        )
          return;
        const hit = pick();
        if (!hit) return;
        const id = hit.object.userData.id as number;
        const p = pieces.get(id);
        if (!p || !onPlane(hit.point.y)) return;
        controls.enabled = false;
        canvas.setPointerCapture(e.pointerId);
        drag = {
          id,
          y: hit.point.y,
          dx: hitPoint.x + ROOM.w / 2 - p.item.x,
          dz: hitPoint.z + ROOM.h / 2 - p.item.y,
          started: false,
        };
        live.current.onSelect(id);
      };
      const onMoveEvent = (e: PointerEvent) => {
        if (!drag || !down) return;
        if (
          !drag.started &&
          Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 4
        )
          return;
        const p = pieces.get(drag.id);
        if (!p || !aim(e.clientX, e.clientY) || !onPlane(drag.y)) return;
        if (!drag.started) {
          drag.started = true;
          live.current.onDragStart();
        }
        const next = fitItem({
          ...p.item,
          x: hitPoint.x + ROOM.w / 2 - drag.dx,
          y: hitPoint.z + ROOM.h / 2 - drag.dz,
        });
        if (next.x !== p.item.x || next.y !== p.item.y)
          live.current.onMove(drag.id, { x: next.x, y: next.y });
      };
      const onUp = (e: PointerEvent) => {
        const wasDrag = drag;
        drag = null;
        controls.enabled = true;
        if (!down) return;
        const moved = Math.hypot(e.clientX - down[0], e.clientY - down[1]);
        down = null;
        if (wasDrag || moved > 5 || !aim(e.clientX, e.clientY)) return;
        const hit = pick();
        const type =
          hit && pieces.get(hit.object.userData.id as number)?.item.type;
        // โซนเป็นพื้นที่บนพื้น ในโหมดดูผังกดทะลุได้
        live.current.onSelect(
          hit && (live.current.editing || type !== "zone")
            ? (hit.object.userData.id as number)
            : null,
        );
      };
      canvas.addEventListener("pointerdown", onDown, { capture: true });
      canvas.addEventListener("pointermove", onMoveEvent);
      canvas.addEventListener("pointerup", onUp);
      canvas.addEventListener("pointercancel", onUp);

      scene.current = {
        sync(l) {
          build(l.items);
          paint(l);
          canvas.style.cursor = l.editing ? "move" : "";
          render();
        },
        pointAt(clientX, clientY) {
          if (!aim(clientX, clientY) || !onPlane(0)) return null;
          return { x: hitPoint.x + ROOM.w / 2, y: hitPoint.z + ROOM.h / 2 };
        },
      };
      scene.current.sync(live.current);

      dispose = () => {
        ro.disconnect();
        controls.dispose();
        for (const p of pieces.values()) drop(p);
        pieces.clear();
        gridGeo.dispose();
        renderer.dispose();
        canvas.remove();
        labels.remove();
      };
    })();
    return () => {
      dead = true;
      scene.current = null;
      dispose();
    };
  }, []);

  return (
    <div
      className="room3d"
      ref={host}
      role="img"
      aria-label="ผังห้อง 503 แบบ 3 มิติ ลากเพื่อหมุน รายการเดียวกันอยู่ในแผงด้านข้าง"
    />
  );
}
