import * as T from "three";

// Procedural studio lights for reflections on the faceted gold bowl.
export function displayTrophy(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({
    alpha: true,
    antialias: true,
    canvas,
    powerPreference: "low-power",
  });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  const scene = new T.Scene(),
    cam = new T.OrthographicCamera(-3, 3, 3, -3, 0.1, 50),
    cup = new T.Group();
  scene.add(cup);
  cam.position.set(0, 1.5, 12);
  cam.lookAt(0, 0, 0);
  const env = document.createElement("canvas");
  env.width = 1024;
  env.height = 512;
  const ctx = env.getContext("2d")!;
  const bands = ctx.createLinearGradient(0, 0, 1024, 0);
  for (const [k, c] of [
    [0, "#273458"],
    [0.1, "#f6e4ad"],
    [0.18, "#261a16"],
    [0.28, "#fff5ca"],
    [0.34, "#0b1129"],
    [0.43, "#3c2418"],
    [0.52, "#ffffed"],
    [0.56, "#ffdf99"],
    [0.59, "#1b1320"],
    [0.71, "#21121b"],
    [0.79, "#ffffff"],
    [0.9, "#763e17"],
    [1, "#273458"],
  ] as const)
    bands.addColorStop(k, c);
  ctx.fillStyle = bands;
  ctx.fillRect(0, 0, 1024, 512);
  ctx.fillStyle = "#fffae9";
  ctx.fillRect(0, 50, 1024, 46);
  ctx.fillRect(0, 158, 1024, 24);
  ctx.fillStyle = "#120d17";
  ctx.fillRect(0, 357, 1024, 43);
  const tex = new T.CanvasTexture(env);
  tex.mapping = T.EquirectangularReflectionMapping;
  tex.colorSpace = T.SRGBColorSpace;
  const gold = new T.MeshStandardMaterial({
    color: 0xffb540,
    metalness: 0.86,
    roughness: 0.18,
    envMap: tex,
    envMapIntensity: 2.2,
    flatShading: true,
    side: T.DoubleSide,
  });
  const satin = gold.clone();
  satin.color.set(0xffda84);
  satin.flatShading = false;
  const black = gold.clone();
  black.color.set(0x181e32);
  black.metalness = 0.52;
  const mark = new T.MeshBasicMaterial({ color: 0xffde89, side: T.DoubleSide });
  const sun = new T.DirectionalLight(0xffedc2, 3);
  sun.position.set(-4, 7, 3);
  const right = new T.DirectionalLight(0xffac49, 2);
  right.position.set(6, 0, 1);
  scene.add(sun, right, new T.HemisphereLight(0xffefd5, 0x9d704f, 1.55));
  const geometries: T.BufferGeometry[] = [];
  function add(g: T.BufferGeometry, m: T.Material, y = 0, z = 0) {
    geometries.push(g);
    const o = new T.Mesh(g, m);
    o.position.set(0, y, z);
    cup.add(o);
    return o;
  }
  function cyl(rt: number, rb: number, h: number, y: number, m: T.Material) {
    return add(new T.CylinderGeometry(rt, rb, h, 16), m, y);
  }
  const profile = [
    [0, 0.04],
    [0.41, 0.04],
    [0.83, 0.38],
    [1.16, 0.88],
    [1.41, 1.98],
    [1.32, 1.98],
    [1.065, 0.94],
    [0.73, 0.5],
    [0, 0.25],
  ];
  add(
    new T.LatheGeometry(
      profile.map(([x, y]) => new T.Vector2(x, y)),
      16,
    ),
    gold,
  );
  cyl(1.48, 1.46, 0.14, 1.94, satin);
  cyl(1.38, 1.38, 0.04, 1.8, black);
  cyl(0.46, 0.31, 0.18, 0.015, satin);
  cyl(0.24, 0.32, 0.95, -0.51, gold);
  cyl(0.36, 0.36, 0.1, -0.35, satin);
  cyl(0.36, 0.82, 0.31, -1, gold);
  cyl(0.92, 1.14, 0.6, -1.46, black);
  cyl(1.08, 1.16, 0.1, -1.76, satin);
  cyl(1.15, 1.22, 0.14, -1.86, black);
  for (const d of [-1, 1]) {
    const points = [
      [1.32, 1.58],
      [1.88, 1.71],
      [1.98, 1.6],
      [1.73, 0.92],
      [1.09, 0.55],
    ];
    const curve = new T.CatmullRomCurve3(
      points.map(([x, y]) => new T.Vector3(d * x, y, 0)),
      false,
      "catmullrom",
      0.25,
    );
    add(new T.TubeGeometry(curve, 32, 0.105, 8, false), satin);
  }
  const medallion = add(
    new T.CylinderGeometry(0.61, 0.61, 0.1, 6),
    black,
    1.04,
    1.23,
  );
  medallion.rotation.x = Math.PI / 2 - 0.21;
  const outline = add(
    new T.TorusGeometry(0.61, 0.035, 8, 6),
    satin,
    1.04,
    1.28,
  );
  outline.rotation.set(-0.21, 0, Math.PI / 6);
  const symbol = new T.Shape();
  [
    [46, 3],
    [18, 3],
    [2, 20],
    [11, 36],
    [35, 36],
    [43, 27],
    [17, 27],
    [13, 20],
    [21, 11],
    [38, 11],
    [46, 3],
    [24, 15],
    [37, 15],
    [30, 23],
    [17, 23],
    [24, 15],
  ].forEach(([x, y], i) =>
    symbol[i === 0 || i === 11 ? "moveTo" : "lineTo"](
      (x - 24) * 0.018,
      (20 - y) * 0.018,
    ),
  );
  add(new T.ShapeGeometry(symbol), mark, 1.04, 1.32).rotation.x = -0.21;
  let yaw = -0.23,
    goal = yaw,
    frame = 0;
  const motion = matchMedia("(prefers-reduced-motion:no-preference)");
  function render() {
    cancelAnimationFrame(frame);
    yaw += motion.matches ? (goal - yaw) * 0.15 : goal - yaw;
    cup.rotation.set(0.02, yaw, -0.12);
    renderer.render(scene, cam);
    if (Math.abs(goal - yaw) > 0.002) frame = requestAnimationFrame(render);
  }
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!h || !w) return;
    const half = Math.max(2.31, (2.28 * h) / w);
    cam.top = half;
    cam.bottom = -half;
    cam.right = (half * w) / h;
    cam.left = -cam.right;
    cam.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    render();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  const hero = canvas.closest("header")!;
  function aim(e: PointerEvent) {
    if (!motion.matches || e.pointerType !== "mouse") return;
    const r = canvas.getBoundingClientRect();
    goal = Math.min(
      0.58,
      Math.max(-0.58, (e.clientX - r.left) / r.width - 0.5),
    );
    render();
  }
  function center() {
    goal = -0.23;
    render();
  }
  hero.addEventListener("pointermove", aim);
  hero.addEventListener("pointerleave", center);
  return () => {
    hero.removeEventListener("pointermove", aim);
    hero.removeEventListener("pointerleave", center);
    cancelAnimationFrame(frame);
    observer.disconnect();
    geometries.forEach((g) => g.dispose());
    [tex, gold, satin, black, mark].forEach((m) => m.dispose());
    renderer.dispose();
  };
}
