/**
 * car3d.js — Three.js 3D Car with gesture-driven movement
 * Builds a detailed car from primitive geometry, fully animated.
 */

const Car3D = (() => {
  let scene, camera, renderer, car, clock;
  let direction = 'STOP';
  let carSpeed  = 0;
  let carAngle  = 0;
  let wheelRotSpeed = 0;
  let frameCount = 0, lastFPS = performance.now();
  let isLight = false;

  // References to animated meshes / materials
  let headlightMats = [], taillightMats = [];
  let leftTurnMats  = [], rightTurnMats  = [];
  let bodyMat;
  let groundMesh;
  let gridHelper;
  let turnBlinkTimer = 0;
  let turnBlinkOn    = false;

  function init() {
    const container = document.getElementById('carViewer');
    if (!container) return;

    /* ── Scene ── */
    scene  = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x020617, 0.045);

    /* ── Camera ── */
    camera = new THREE.PerspectiveCamera(45, container.clientWidth / container.clientHeight, 0.1, 200);
    camera.position.set(0, 4, 9);
    camera.lookAt(0, 0.5, 0);

    /* ── Renderer ── */
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputEncoding = THREE.sRGBEncoding;
    container.appendChild(renderer.domElement);

    /* ── Lighting ── */
    setupLighting();

    /* ── Ground ── */
    setupGround();

    /* ── Car ── */
    car = buildCar();
    scene.add(car);

    /* ── Clock & resize ── */
    clock = new THREE.Clock();
    window.addEventListener('resize', onResize);

    /* ── Start loop ── */
    animate();
  }

  /* ───────────────────────────── LIGHTING ───────────────────────────── */
  function setupLighting() {
    // Ambient
    const ambient = new THREE.AmbientLight(0x223366, 0.6);
    scene.add(ambient);

    // Key light (sun)
    const key = new THREE.DirectionalLight(0xffffff, 1.2);
    key.position.set(5, 10, 7);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.near = 0.1;
    key.shadow.camera.far  = 50;
    key.shadow.camera.left = key.shadow.camera.bottom = -10;
    key.shadow.camera.right = key.shadow.camera.top   = 10;
    scene.add(key);

    // Fill light
    const fill = new THREE.DirectionalLight(0x4488ff, 0.4);
    fill.position.set(-5, 3, -5);
    scene.add(fill);

    // Hemisphere sky / ground
    const hemi = new THREE.HemisphereLight(0x223366, 0x111122, 0.5);
    scene.add(hemi);
  }

  /* ───────────────────────────── GROUND ───────────────────────────── */
  function setupGround() {
    // Reflective ground plane
    const geo  = new THREE.PlaneGeometry(80, 80);
    const mat  = new THREE.MeshStandardMaterial({
      color: 0x050d1f,
      roughness: 0.3,
      metalness: 0.6,
    });
    groundMesh = new THREE.Mesh(geo, mat);
    groundMesh.rotation.x = -Math.PI / 2;
    groundMesh.receiveShadow = true;
    scene.add(groundMesh);

    // Grid on ground
    gridHelper = new THREE.GridHelper(80, 40, 0x0a1a3a, 0x061230);
    gridHelper.position.y = 0.01;
    scene.add(gridHelper);

    // Road stripe
    const roadGeo = new THREE.PlaneGeometry(4, 80);
    const roadMat = new THREE.MeshStandardMaterial({
      color: 0x0a0f1e, roughness: 0.8, metalness: 0.1
    });
    const road = new THREE.Mesh(roadGeo, roadMat);
    road.rotation.x = -Math.PI / 2;
    road.position.y = 0.005;
    scene.add(road);

    // Road centre dashes
    for (let i = -35; i < 35; i += 4) {
      const dGeo = new THREE.PlaneGeometry(0.15, 2);
      const dMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 1 });
      const dash  = new THREE.Mesh(dGeo, dMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(0, 0.015, i);
      scene.add(dash);
    }
  }

  /* ───────────────────────────── CAR BUILD ───────────────────────────── */
  function buildCar() {
    const group = new THREE.Group();

    /* Materials */
    bodyMat = new THREE.MeshPhongMaterial({
      color: 0x1565C0, shininess: 160, specular: 0x888888
    });
    const glassMat = new THREE.MeshPhongMaterial({
      color: 0x64B5F6, transparent: true, opacity: 0.55,
      shininess: 220, specular: 0xffffff
    });
    const wheelMat = new THREE.MeshPhongMaterial({ color: 0x1a1a1a, shininess: 30 });
    const rimMat   = new THREE.MeshPhongMaterial({ color: 0xCCCCCC, shininess: 250, specular: 0xffffff });
    const chromeMat= new THREE.MeshPhongMaterial({ color: 0xaaaaaa, shininess: 300, specular: 0xffffff });

    headlightMats = [
      new THREE.MeshPhongMaterial({ color: 0xffffff, emissive: 0xaaaaff, emissiveIntensity: 0.3, shininess: 200 }),
      new THREE.MeshPhongMaterial({ color: 0xffffff, emissive: 0xaaaaff, emissiveIntensity: 0.3, shininess: 200 }),
    ];
    taillightMats = [
      new THREE.MeshPhongMaterial({ color: 0xff2222, emissive: 0xff0000, emissiveIntensity: 0.2, shininess: 200 }),
      new THREE.MeshPhongMaterial({ color: 0xff2222, emissive: 0xff0000, emissiveIntensity: 0.2, shininess: 200 }),
    ];
    leftTurnMats = [
      new THREE.MeshPhongMaterial({ color: 0xff8800, emissive: 0xff6600, emissiveIntensity: 0 }),
    ];
    rightTurnMats = [
      new THREE.MeshPhongMaterial({ color: 0xff8800, emissive: 0xff6600, emissiveIntensity: 0 }),
    ];

    /* ── Body ── */
    add(group, new THREE.BoxGeometry(2.1, 0.55, 4.2), bodyMat, 0, 0.55, 0);

    /* ── Cabin ── */
    add(group, new THREE.BoxGeometry(1.75, 0.5, 2.3), bodyMat, 0, 1.1, -0.1);

    /* ── Hood slope (chamfer approximation) ── */
    const hoodGeo = new THREE.BoxGeometry(1.95, 0.1, 1.3);
    const hood = add(group, hoodGeo, bodyMat, 0, 0.85, 1.4);
    hood.rotation.x = -0.12;

    /* ── Trunk ── */
    const trunkGeo = new THREE.BoxGeometry(1.95, 0.1, 0.9);
    const trunk = add(group, trunkGeo, bodyMat, 0, 0.85, -1.7);
    trunk.rotation.x = 0.06;

    /* ── Windshields ── */
    const wfGeo = new THREE.BoxGeometry(1.68, 0.42, 0.06);
    const windF = add(group, wfGeo, glassMat, 0, 1.0, 1.06);
    windF.rotation.x = 0.35;

    const wrGeo = new THREE.BoxGeometry(1.68, 0.38, 0.06);
    const windR = add(group, wrGeo, glassMat, 0, 1.0, -1.1);
    windR.rotation.x = -0.35;

    /* ── Side windows ── */
    [-1.06, 1.06].forEach(x => {
      const sw = add(group, new THREE.BoxGeometry(0.06, 0.38, 1.55), glassMat, x, 1.08, -0.1);
    });

    /* ── Headlights ── */
    [-0.68, 0.68].forEach((x, i) => {
      const hl = add(group, new THREE.BoxGeometry(0.42, 0.14, 0.06), headlightMats[i], x, 0.65, 2.14);
      // lens cover
      add(group, new THREE.BoxGeometry(0.44, 0.16, 0.04), chromeMat, x, 0.65, 2.17);
    });

    /* ── Taillights ── */
    [-0.68, 0.68].forEach((x, i) => {
      add(group, new THREE.BoxGeometry(0.42, 0.14, 0.06), taillightMats[i], x, 0.65, -2.14);
      add(group, new THREE.BoxGeometry(0.44, 0.16, 0.04), chromeMat, x, 0.65, -2.17);
    });

    /* ── Turn signals ── */
    const tl = add(group, new THREE.BoxGeometry(0.22, 0.1, 0.06), leftTurnMats[0],  -0.88, 0.64, 2.14);
    const tr = add(group, new THREE.BoxGeometry(0.22, 0.1, 0.06), rightTurnMats[0],  0.88, 0.64, 2.14);

    /* ── Grille ── */
    add(group, new THREE.BoxGeometry(1.5, 0.25, 0.06), chromeMat, 0, 0.45, 2.13);
    add(group, new THREE.BoxGeometry(1.5, 0.02, 0.04), chromeMat, 0, 0.56, 2.14);
    add(group, new THREE.BoxGeometry(1.5, 0.02, 0.04), chromeMat, 0, 0.44, 2.14);

    /* ── Bumpers ── */
    add(group, new THREE.BoxGeometry(2.2, 0.2, 0.2),  chromeMat, 0, 0.3, 2.1);
    add(group, new THREE.BoxGeometry(2.2, 0.2, 0.2),  chromeMat, 0, 0.3, -2.1);

    /* ── Spoiler ── */
    add(group, new THREE.BoxGeometry(1.9, 0.08, 0.35), bodyMat,   0, 1.1, -1.93);
    add(group, new THREE.BoxGeometry(0.08, 0.25, 0.12), bodyMat, -0.88, 0.98, -1.93);
    add(group, new THREE.BoxGeometry(0.08, 0.25, 0.12), bodyMat,  0.88, 0.98, -1.93);

    /* ── Door trim ── */
    [-1.06, 1.06].forEach(x => {
      add(group, new THREE.BoxGeometry(0.04, 0.06, 3.5), chromeMat, x, 0.35, 0);
    });

    /* ── Wheels ── */
    group.wheels = [];
    const wPos = [
      { x: -1.1, z:  1.4 },
      { x:  1.1, z:  1.4 },
      { x: -1.1, z: -1.4 },
      { x:  1.1, z: -1.4 },
    ];

    wPos.forEach(p => {
      const wg = new THREE.Group();
      wg.position.set(p.x, 0.4, p.z);

      // Tire
      const tire = new THREE.Mesh(
        new THREE.CylinderGeometry(0.4, 0.4, 0.32, 20),
        wheelMat
      );
      tire.rotation.z = Math.PI / 2;
      tire.castShadow = true;
      wg.add(tire);

      // Rim spokes (6 spoke pattern)
      for (let s = 0; s < 6; s++) {
        const spoke = new THREE.Mesh(
          new THREE.BoxGeometry(0.06, 0.33, 0.06),
          rimMat
        );
        const angle = (s / 6) * Math.PI * 2;
        spoke.position.set(Math.cos(angle) * 0.18, 0, Math.sin(angle) * 0.18);
        spoke.rotation.x = angle;
        wg.add(spoke);
      }

      // Rim hub
      const hub = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.08, 0.34, 12),
        rimMat
      );
      hub.rotation.z = Math.PI / 2;
      wg.add(hub);

      group.add(wg);
      group.wheels.push(wg);
    });

    /* Exhaust pipes */
    [-0.4, -0.2].forEach(x => {
      const ex = new THREE.Mesh(
        new THREE.CylinderGeometry(0.04, 0.05, 0.2, 8),
        chromeMat
      );
      ex.rotation.x = Math.PI / 2;
      ex.position.set(x, 0.28, -2.18);
      group.add(ex);
    });

    group.castShadow = true;

    // Add point lights for headlights (dim by default)
    const hlLight1 = new THREE.PointLight(0xaaaaff, 0, 8);
    hlLight1.position.set(-0.7, 0.65, 2.5);
    group.add(hlLight1);
    const hlLight2 = new THREE.PointLight(0xaaaaff, 0, 8);
    hlLight2.position.set( 0.7, 0.65, 2.5);
    group.add(hlLight2);
    group.hlLights = [hlLight1, hlLight2];

    const tlLight1 = new THREE.PointLight(0xff0000, 0.2, 4);
    tlLight1.position.set(-0.7, 0.65, -2.5);
    group.add(tlLight1);
    const tlLight2 = new THREE.PointLight(0xff0000, 0.2, 4);
    tlLight2.position.set( 0.7, 0.65, -2.5);
    group.add(tlLight2);
    group.tlLights = [tlLight1, tlLight2];

    return group;
  }

  /* Helper to add a mesh to a group */
  function add(group, geo, mat, x, y, z) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    group.add(mesh);
    return mesh;
  }

  /* ───────────────────────────── DIRECTION CONTROL ───────────────────────────── */
  const SPEED_MAP = { FORWARD: 0.08, BACKWARD: -0.055, LEFT: 0.06, RIGHT: 0.06, STOP: 0 };

  function setDirection(dir) {
    direction = dir;
  }

  /* ───────────────────────────── ANIMATE ───────────────────────────── */
  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);

    updateCarPhysics(dt);
    updateLights();
    updateCamera();
    updateFPS();

    renderer.render(scene, camera);
  }

  function updateCarPhysics(dt) {
    const targetSpeed = SPEED_MAP[direction] || 0;
    carSpeed += (targetSpeed - carSpeed) * 0.08;

    // Turning
    if (direction === 'LEFT')  carAngle += 0.025;
    if (direction === 'RIGHT') carAngle -= 0.025;

    car.rotation.y = carAngle;

    // Move along car's forward vector
    const dx = Math.sin(carAngle) * carSpeed;
    const dz = Math.cos(carAngle) * carSpeed;
    car.position.x += dx;
    car.position.z += dz;

    // Constrain to road-ish area
    car.position.x = Math.max(-12, Math.min(12, car.position.x));
    car.position.z = Math.max(-30, Math.min(30, car.position.z));

    // Wheel rotation
    wheelRotSpeed = carSpeed * 6;
    if (car.wheels) {
      car.wheels.forEach(w => {
        w.rotation.x += wheelRotSpeed;
      });
    }

    // Gentle float bob
    car.position.y = Math.sin(Date.now() * 0.0008) * 0.02;
  }

  function updateLights() {
    // Headlights — bright when moving forward
    const hlIntensity = direction === 'FORWARD' ? 2.5 : 0.3;
    const hlEmissive  = direction === 'FORWARD' ? 0.8 : 0.2;
    headlightMats.forEach(m => {
      m.emissiveIntensity += (hlEmissive - m.emissiveIntensity) * 0.1;
    });
    if (car.hlLights) {
      car.hlLights.forEach(l => { l.intensity += (hlIntensity - l.intensity) * 0.1; });
    }

    // Taillights — bright on brake/backward
    const tlIntensity = (direction === 'BACKWARD' || direction === 'STOP') ? 1.0 : 0.15;
    taillightMats.forEach(m => {
      m.emissiveIntensity += (tlIntensity - m.emissiveIntensity) * 0.1;
    });
    if (car.tlLights) {
      const ti = direction === 'BACKWARD' ? 1.5 : 0.2;
      car.tlLights.forEach(l => { l.intensity += (ti - l.intensity) * 0.1; });
    }

    // Turn signal blink
    turnBlinkTimer += 0.04;
    if (turnBlinkTimer > 1) {
      turnBlinkTimer = 0;
      turnBlinkOn = !turnBlinkOn;
    }
    const leftOn  = (direction === 'LEFT')  && turnBlinkOn;
    const rightOn = (direction === 'RIGHT') && turnBlinkOn;
    leftTurnMats.forEach(m  => { m.emissiveIntensity  = leftOn  ? 1.5 : 0; });
    rightTurnMats.forEach(m => { m.emissiveIntensity = rightOn ? 1.5 : 0; });
  }

  function updateCamera() {
    // Smooth camera follow
    const targetX = car.position.x - Math.sin(carAngle) * 0;
    const targetZ = car.position.z;
    camera.position.x += (targetX - camera.position.x) * 0.04;
    camera.position.z += (targetZ + 9 - camera.position.z) * 0.04;
    camera.lookAt(car.position.x, car.position.y + 0.5, car.position.z);
  }

  function updateFPS() {
    frameCount++;
    const now = performance.now();
    if (now - lastFPS > 1000) {
      const fps = Math.round(frameCount * 1000 / (now - lastFPS));
      const el = document.getElementById('fpsBadge');
      if (el) el.textContent = `${fps} FPS`;
      frameCount = 0;
      lastFPS = now;
    }
  }

  /* ───────────────────────────── THEME / RESIZE ───────────────────────────── */
  function updateTheme(theme) {
    isLight = theme === 'light';
    if (scene) {
      scene.fog = isLight
        ? new THREE.FogExp2(0xdbeafe, 0.03)
        : new THREE.FogExp2(0x020617, 0.045);
      if (groundMesh) {
        groundMesh.material.color.set(isLight ? 0xbfdbfe : 0x050d1f);
      }
    }
    // Car body colour shift
    if (bodyMat) {
      bodyMat.color.set(isLight ? 0x1e40af : 0x1565C0);
    }
  }

  function onResize() {
    const container = document.getElementById('carViewer');
    if (!container || !renderer) return;
    camera.aspect = container.clientWidth / container.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(container.clientWidth, container.clientHeight);
  }

  return { init, setDirection, updateTheme };
})();
