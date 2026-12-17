import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export function buildHall(
  canvas: HTMLCanvasElement,
  count: number,
  start: number,
  pick: (n: number) => void,
) {
  const gl = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  gl.setPixelRatio(Math.min(window.devicePixelRatio, 1.7));
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 120);
  const cube = new T.BoxGeometry(),
    plane = new T.PlaneGeometry(),
    round = new RoundedBoxGeometry(1, 1, 1, 2, 0.095);
  const ring = new T.TorusGeometry(1, 0.13, 6, 20);
  const geometry = [cube, plane, round, ring];
  const materials = new Map<string, T.Material>();
  const textures: T.Texture[] = [];
  const caches = new Map<
    string,
    {
      group: T.Group;
      mat: T.Material;
      geo: T.BufferGeometry;
      parts: T.Matrix4[];
    }
  >();
  const root = new T.Group(),
    wall = new T.Group(),
    side = new T.Group();
  scene.add(root, wall, side);
  const light = new T.DirectionalLight(0xd8edff, 2.2);
  light.position.set(4, 10, 6);
  const edge = new T.DirectionalLight(0x8a96ff, 2.5);
  edge.position.set(-5, 4, -6);
  scene.add(light, edge, new T.HemisphereLight(0xcde7ff, 0x475385, 1.6));
  const cols = Math.min(5, count),
    rows = Math.ceil(count / cols);
  const width = cols * 2.02 + 2.5,
    depth = rows * 2.72 + 1.64;
  const a = width / 2,
    b = depth / 2;
  function paint(c: string) {
    if (!materials.has(c))
      materials.set(
        c,
        c.startsWith("!")
          ? new T.MeshBasicMaterial({ color: c.slice(1) })
          : new T.MeshStandardMaterial({
              color: c,
              roughness: 0.61,
              metalness: 0.18,
            }),
      );
    return materials.get(c)!;
  }
  const obj = new T.Object3D();
  function part(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: string | T.Material,
    geo: T.BufferGeometry = cube,
    g = root,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    const mat = typeof c === "string" ? paint(c) : c;
    const id = [g.id, mat.id, geo.id].join("/");
    if (!caches.has(id)) caches.set(id, { mat, geo, group: g, parts: [] });
    obj.position.set(x, y, z);
    obj.rotation.set(rx, ry, rz);
    obj.scale.set(w, h, d);
    obj.updateMatrix();
    caches.get(id)!.parts.push(obj.matrix.clone());
  }
  function graphic(
    id: string,
    w: number,
    h: number,
    draw: (c: CanvasRenderingContext2D) => void,
    glow = false,
  ) {
    const el = document.createElement("canvas");
    el.width = w;
    el.height = h;
    draw(el.getContext("2d")!);
    const tex = new T.CanvasTexture(el);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 4;
    textures.push(tex);
    const mat = new T.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
      blending: glow ? T.AdditiveBlending : T.NormalBlending,
    });
    materials.set(id, mat);
    return mat;
  }
  const halo = graphic(
    "halo",
    128,
    128,
    (c) => {
      const grad = c.createRadialGradient(64, 64, 0, 64, 64, 64);
      grad.addColorStop(0, "#51ddffbc");
      grad.addColorStop(1, "#149aff00");
      c.fillStyle = grad;
      c.fillRect(0, 0, 128, 128);
    },
    true,
  );
  const shadow = graphic("shade", 128, 128, (c) => {
    const grad = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, "#000617fe");
    grad.addColorStop(1, "#02061800");
    c.fillStyle = grad;
    c.fillRect(0, 0, 128, 128);
  });
  const logo = graphic("sign", 1024, 170, (c) => {
    c.fillStyle = "#d8fbff";
    c.font = "italic 900 138px Arial";
    c.textAlign = "center";
    c.shadowColor = "#59cdff";
    c.shadowBlur = 20;
    c.fillText("CYBERSEAT", 512, 137);
  });
  const screen = graphic("screen", 256, 128, (c) => {
    const grad = c.createLinearGradient(0, 128, 256, 0);
    grad.addColorStop(0, "#095787");
    grad.addColorStop(0.48, "#0f1a44");
    grad.addColorStop(1, "#249ae4");
    c.fillStyle = grad;
    c.fillRect(0, 0, 256, 128);
    c.fillStyle = "#93f6ff";
    c.translate(77, 24);
    c.scale(2, 2);
    c.fill(
      new Path2D(
        "M46 3H18L2 20l9 16h24l8-9H17l-4-7 8-9h17z M24 15h13l-7 8H17z",
      ),
    );
  });
  const trim = "!#75eaff",
    hull = "#111d34",
    base = "#172942",
    metal = "#465976",
    black = "#080e1a";
  const flat = -Math.PI / 2;
  part(0, -0.28, 0, width, 0.45, depth, hull);
  part(0, -0.31, 0, width + 0.02, 0.05, depth + 0.02, "!#3e94cb");
  part(0, -0.08, 0, width + 0.05, 0.14, depth + 0.05, base);
  const nx = Math.ceil(width),
    nz = Math.ceil(depth);
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++)
      part(
        ((i + 0.5) * width) / nx - a,
        0,
        ((j + 0.5) * depth) / nz - b,
        width / nx - 0.017,
        0.06,
        depth / nz - 0.017,
        (i + j) % 2 ? "#24344e" : "#23314a",
      );
  for (const dir of [1, -1]) {
    part(0, 0.035, dir * (b - 0.13), width - 0.27, 0.012, 0.025, "!#5298c4");
    part(dir * (a - 0.13), 0.035, 0, 0.025, 0.012, depth - 0.27, "!#5298c4");
  }
  // Slatted walls fade out of the way when the viewpoint crosses behind them.
  part(0, 1.38, -b, width + 0.14, 2.8, 0.16, hull, cube, wall);
  part(-a, 1.12, 0, 0.16, 2.26, depth, hull, cube, side);
  part(0, 2.8, -b, width + 0.2, 0.06, 0.2, trim, cube, wall);
  part(-a, 2.25, 0, 0.18, 0.045, depth, "!#9986ff", cube, side);
  for (let x = -a + 0.24; x < a - 0.05; x += 0.26)
    part(x, 1.37, -b + 0.095, 0.072, 2.7, 0.09, base, cube, wall);
  for (let z = -b + 0.3; z < b; z += 0.48)
    part(-a + 0.09, 1.11, z, 0.095, 2.18, 0.15, base, cube, side);
  for (let z = -b + 0.48; z < b - 0.18; z += 1.44)
    part(-a + 0.15, 1.13, z, 0.05, 1.73, 0.048, "!#ac93ff", cube, side);
  part(
    0,
    1.85,
    -b + 0.19,
    Math.min(6, width * 0.75),
    1.32,
    0.13,
    black,
    cube,
    wall,
  );
  part(
    0,
    1.88,
    -b + 0.269,
    Math.min(5.6, width * 0.72),
    0.91,
    1,
    logo,
    plane,
    wall,
  );
  part(0, 1.71, -b + 0.27, width * 0.93, 2.7, 1, halo, plane, wall);
  for (const dir of [1, -1])
    for (let i = 0; i < 3; i++)
      part(
        dir * (a - 0.43 - i * 0.25),
        1.55,
        -b + 0.21,
        0.08,
        1.6,
        0.045,
        trim,
        cube,
        wall,
        0,
        0,
        -0.32,
      );
  for (const z of [-b + 0.59, b - 0.62]) {
    const x = a - 0.6;
    part(x, 0.34, z, 0.54, 0.62, 0.54, "#364566", round);
    for (let i = 0; i < 12; i++) {
      const t = i * 2.4;
      part(
        x + 0.12 * Math.sin(t),
        0.89 + (i % 4) * 0.08,
        z + 0.12 * Math.cos(t),
        0.13,
        0.72,
        0.15,
        i % 2 ? "#199888" : "#1c6266",
        round,
        root,
        0.58,
        t,
      );
    }
  }
  const keys: T.Mesh[] = [],
    hits: T.Mesh[] = [];
  const targetMaterial = new T.MeshBasicMaterial({ visible: false });
  materials.set("target", targetMaterial);
  const markerMat = new T.MeshBasicMaterial({
    color: 0x72ffce,
    transparent: true,
    opacity: 0.62,
  });
  materials.set("selected", markerMat);
  const markers: T.Mesh[] = [];
  for (let i = 0; i < count; i++) {
    const col = i % cols,
      row = Math.floor(i / cols),
      x = (col - (cols - 1) / 2) * 2.02,
      z = (row - (rows - 1) / 2) * 2.72 - 0.5;
    const table = (
      u: number,
      y: number,
      v: number,
      w: number,
      h: number,
      d: number,
      c: string,
      geo: T.BufferGeometry = cube,
    ) => part(x + u, y, z + v, w, h, d, c, geo);
    part(x, 0.04, z + 0.44, 3.1, 3.6, 1, shadow, plane, root, flat);
    table(0, 0.81, 0, 1.96, 0.105, 0.95, base, round);
    table(0, 0.8, 0.477, 1.91, 0.025, 0.016, trim);
    for (const dir of [-1, 1])
      table(0.87 * dir, 0.41, 0, 0.084, 0.76, 0.81, hull);
    // Display, stand, peripherals and a tower with two illuminated fans.
    table(-0.19, 1.1, -0.21, 0.08, 0.48, 0.07, metal);
    table(-0.19, 0.88, -0.21, 0.52, 0.04, 0.26, black);
    table(-0.19, 1.34, -0.215, 1.29, 0.72, 0.085, black, round);
    part(x - 0.19, 1.35, z - 0.169, 1.215, 0.625, 1, screen, plane);
    table(-0.19, 1.34, -0.263, 0.55, 0.028, 0.025, trim);
    table(-0.08, 0.875, 0.196, 1.22, 0.022, 0.43, black, round);
    table(-0.22, 0.898, 0.21, 0.76, 0.03, 0.25, metal);
    for (let r = 0; r < 3; r++)
      table(-0.22, 0.919, 0.14 + r * 0.068, 0.715, 0.01, 0.018, trim);
    table(0.314, 0.913, 0.19, 0.13, 0.06, 0.2, "#869ac0", round);
    table(0.715, 1.206, -0.098, 0.38, 0.695, 0.615, black, round);
    table(0.714, 1.204, 0.216, 0.315, 0.591, 0.014, hull);
    for (let k = 0; k < 2; k++)
      table(0.714, 1.06 + k * 0.29, 0.234, 0.103, 0.103, 0.09, trim, ring);
    part(x, 0.867, z - 0.02, 1.92, 0.96, 1, halo, plane, root, flat);
    // Racing chair, shoulder wings, armrests and five castors.
    table(-0.12, 0.29, 0.99, 0.095, 0.48, 0.095, metal);
    for (let k = 0; k < 5; k++) {
      const t = k * Math.PI * 0.4;
      part(
        x - 0.12 + 0.17 * Math.sin(t),
        0.16,
        z + 0.99 + 0.17 * Math.cos(t),
        0.06,
        0.054,
        0.36,
        black,
        cube,
        root,
        0,
        t,
      );
      table(
        -0.12 + 0.34 * Math.sin(t),
        0.105,
        0.99 + 0.34 * Math.cos(t),
        0.1,
        0.12,
        0.1,
        hull,
        round,
      );
    }
    table(-0.12, 0.54, 0.99, 0.695, 0.17, 0.67, black, round);
    part(x - 0.12, 1, z + 1.284, 0.58, 1.08, 0.178, hull, round, root, 0.135);
    table(-0.12, 1.32, 1.223, 0.44, 0.165, 0.125, black, round);
    for (const dir of [-1, 1]) {
      table(-0.12 + dir * 0.341, 0.686, 0.99, 0.05, 0.27, 0.065, hull);
      table(-0.12 + dir * 0.341, 0.81, 0.96, 0.092, 0.07, 0.39, black, round);
      part(
        x - 0.12 + dir * 0.283,
        1.04,
        z + 1.254,
        0.084,
        0.84,
        0.202,
        "#335b8c",
        round,
        root,
        0.13,
      );
    }
    table(-0.12, 1.399, 1.439, 0.29, 0.04, 0.012, trim);
    const marker = new T.Mesh(cube, markerMat);
    marker.scale.set(1.91, 0.026, 2.4);
    marker.position.set(x, 0.057, z + 0.47);
    scene.add(marker);
    markers.push(marker);
    const hit = new T.Mesh(cube, targetMaterial);
    hit.position.set(x, 0.91, z + 0.43);
    hit.scale.set(1.95, 1.79, 2.04);
    hit.userData.index = i;
    scene.add(hit);
    hits.push(hit);
    const pad = new T.Mesh(round, paint(trim));
    pad.scale.set(1.87, 0.065, 0.05);
    pad.position.set(x, 0.83, z + 0.476);
    scene.add(pad);
    keys.push(pad);
  }
  for (const { group, mat, geo, parts } of caches.values()) {
    const mesh = new T.InstancedMesh(geo, mat, parts.length);
    parts.forEach((m, i) => mesh.setMatrixAt(i, m));
    group.add(mesh);
  }
  const ray = new T.Raycaster();
  let yaw = 0.47,
    tilt = 0.65,
    zoom = 1,
    hover = -1,
    selected: number[] = [],
    unavailable: number[] = [],
    frame = 0;
  function redraw() {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const w = canvas.clientWidth,
        h = canvas.clientHeight;
      if (!w || !h) return;
      if (
        canvas.width !== Math.floor(w * gl.getPixelRatio()) ||
        canvas.height !== Math.floor(h * gl.getPixelRatio())
      )
        gl.setSize(w, h, false);
      const sw =
          Math.abs(width * Math.cos(yaw)) + Math.abs(depth * Math.sin(yaw)),
        sh =
          (Math.abs(width * Math.sin(yaw)) + Math.abs(depth * Math.cos(yaw))) *
            Math.sin(tilt) +
          3.3 * Math.cos(tilt);
      const size = (Math.max((sw * h) / w, sh) * 0.545) / zoom;
      camera.left = (-size * w) / h;
      camera.right = -camera.left;
      camera.top = size;
      camera.bottom = -size;
      camera.position.set(
        32 * Math.sin(yaw) * Math.cos(tilt),
        1 + 32 * Math.sin(tilt),
        32 * Math.cos(yaw) * Math.cos(tilt),
      );
      camera.lookAt(0, 1, 0);
      camera.updateProjectionMatrix();
      wall.visible = Math.cos(yaw) > 0.05;
      side.visible = Math.sin(yaw) > -0.06;
      keys.forEach((m, i) => {
        const on = selected.includes(start + i + 1);
        if (unavailable.includes(start + i + 1)) {
          m.material = paint("!#fc9682");
          markers[i].visible = true;
          markers[i].material = paint("!#753747");
          return;
        }
        m.material = paint(on ? "!#65ffb0" : hover === i ? "!#ffffff" : trim);
        markers[i].visible = on || hover === i;
        markers[i].material = on ? markerMat : paint("!#4288a1");
      });
      gl.render(scene, camera);
      const pins = canvas.nextElementSibling?.children;
      if (pins)
        hits.forEach((hit, i) => {
          const pt = hit.position.clone();
          pt.y = 1.94;
          pt.z -= 0.54;
          pt.project(camera);
          const el = pins[i] as HTMLElement;
          if (el) {
            el.style.left = (1 + pt.x) * 50 + "%";
            el.style.top = (1 - pt.y) * 50 + "%";
            el.style.opacity = hover === i ? "1" : ".92";
          }
        });
    });
  }
  function hitAt(e: PointerEvent) {
    // A visible number takes priority over a cabinet in front of it at low camera angles.
    const tags = canvas.nextElementSibling?.children;
    if (tags)
      for (let i = tags.length - 1; i >= 0; i--) {
        const tag = tags[i].getBoundingClientRect();
        if (
          e.clientX >= tag.left &&
          e.clientX <= tag.right &&
          e.clientY >= tag.top &&
          e.clientY <= tag.bottom
        )
          return i;
      }
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(
      new T.Vector2(
        (2 * (e.clientX - r.left)) / r.width - 1,
        1 - (2 * (e.clientY - r.top)) / r.height,
      ),
      camera,
    );
    return ray.intersectObjects(hits, false)[0]?.object.userData.index ?? -1;
  }
  const fingers = new Map<number, PointerEvent>();
  let moved = false,
    down = [0, 0];
  const distance = () => {
    const [p, q] = Array.from(fingers.values());
    return Math.hypot(p.clientX - q.clientX, p.clientY - q.clientY);
  };
  function scale(by: number) {
    zoom = Math.max(0.7, Math.min(2.15, zoom * by));
    redraw();
  }
  canvas.onpointerdown = (e) => {
    if (e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId, e);
    moved = fingers.size > 1;
    down = [e.clientX, e.clientY];
  };
  canvas.onpointermove = (e) => {
    const prev = fingers.get(e.pointerId);
    if (!prev) {
      const i = hitAt(e);
      canvas.style.cursor = i < 0 ? "grab" : "pointer";
      if (hover !== i) {
        hover = i;
        redraw();
      }
      return;
    }
    if (fingers.size === 2) {
      const before = distance();
      fingers.set(e.pointerId, e);
      scale(distance() / Math.max(1, before));
      return;
    }
    if (Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) moved = true;
    if (moved) {
      yaw -= (e.clientX - prev.clientX) * 0.009;
      tilt = Math.min(
        1.43,
        Math.max(0.3, tilt + (e.clientY - prev.clientY) * 0.007),
      );
      hover = -1;
      redraw();
    }
    fingers.set(e.pointerId, e);
  };
  canvas.onpointerup = (e) => {
    if (!moved && fingers.has(e.pointerId)) {
      const n = hitAt(e);
      if (n >= 0) pick(start + n + 1);
    }
    fingers.delete(e.pointerId);
  };
  canvas.onpointercancel = (e) => {
    fingers.delete(e.pointerId);
    moved = true;
  };
  canvas.onpointerleave = () => {
    hover = -1;
    redraw();
  };
  const wheel = (e: WheelEvent) => {
    if (e.ctrlKey) {
      e.preventDefault();
      scale(e.deltaY < 0 ? 1.12 : 1 / 1.12);
    }
  };
  canvas.addEventListener("wheel", wheel, { passive: false });
  const observer = new ResizeObserver(redraw);
  observer.observe(canvas);
  redraw();
  return {
    select(nums: number[], busy: number[] = []) {
      unavailable = busy;
      selected = nums;
      redraw();
    },
    scale,
    turn(step: number) {
      yaw += step;
      redraw();
    },
    reset() {
      zoom = 1;
      yaw = 0.47;
      tilt = 0.65;
      redraw();
    },
    dispose() {
      observer.disconnect();
      cancelAnimationFrame(frame);
      canvas.removeEventListener("wheel", wheel);
      canvas.onpointerdown =
        canvas.onpointermove =
        canvas.onpointerup =
        canvas.onpointercancel =
        canvas.onpointerleave =
          null;
      scene.traverse((o) => {
        if (o instanceof T.InstancedMesh) o.dispose();
      });
      materials.forEach((m) => m.dispose());
      geometry.forEach((g) => g.dispose());
      textures.forEach((t) => t.dispose());
      gl.dispose();
    },
  };
}
