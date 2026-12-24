/* ==================================================================
   3D Voxel & "The Reflect" Interactive Pixel Scanner Engine
   Turns Alfan's pixel aesthetic into real-time 3D Voxel sculptures
   with translucent glass/metallic PBR materials, interactive spectrum
   switching, 4-angle camera presets, drag-to-orbit, voxel explode,
   and a live tethered Bayer-dither pixel scanner loupe.
   ================================================================== */
(() => {
  if (typeof window === 'undefined' || !window.THREE) return;
  const THREE = window.THREE;

  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lowPower = document.documentElement.classList.contains('low-power');

  /* ---------- Spectrum palettes (matching portfolio + video ref) ---------- */
  const SPECTRUMS = {
    lime: {
      name: 'LIME MATRIX',
      code: 'SPEC-01',
      frame: 0x1a2018,
      accent: 0xc8ff3c,
      lens: 0xd9ff70,
      warm: 0xff7a59,
      rim: 0xc8ff3c,
      key: 0xfff8e6,
      fill: 0x3b8f6a,
      ditherA: [200, 255, 60],
      ditherB: [10, 14, 10],
      glow: 'rgba(200, 255, 60, 0.28)',
    },
    reflect: {
      name: 'REFLECT VIOLET',
      code: 'SPEC-02',
      frame: 0x2a2468,
      accent: 0x8b7bff,
      lens: 0xe8cfa8,
      warm: 0xd8a878,
      rim: 0x6f5cff,
      key: 0xfff1dc,
      fill: 0x5c48e6,
      ditherA: [148, 134, 255],
      ditherB: [16, 14, 42],
      glow: 'rgba(139, 123, 255, 0.34)',
    },
    solar: {
      name: 'SOLAR CORAL',
      code: 'SPEC-03',
      frame: 0x261a18,
      accent: 0xff7a59,
      lens: 0x64f0d8,
      warm: 0xffc15e,
      rim: 0x4ae8cc,
      key: 0xfff0e0,
      fill: 0xff6b4a,
      ditherA: [255, 122, 89],
      ditherB: [22, 12, 18],
      glow: 'rgba(255, 122, 89, 0.30)',
    },
  };

  /* ---------- Camera presets (4-angle compass) ---------- */
  const ANGLES = {
    hero: { rx: 0.16, ry: -0.42, rz: 0.04, zoom: 1.0, label: '3/4 HERO' },
    top: { rx: 1.18, ry: 0.08, rz: 0.0, zoom: 0.96, label: 'TOP-DOWN' },
    side: { rx: 0.06, ry: 1.32, rz: 0.0, zoom: 1.02, label: 'SIDE PROFILE' },
    front: { rx: 0.02, ry: 0.0, rz: 0.0, zoom: 1.06, label: 'FRONT AXIS' },
  };

  /* ---------- Voxel model generators (pixel art -> 3D voxels) ---------- */
  // Each voxel: { x, y, z, role: 'frame'|'lens'|'accent'|'warm'|'dark', wave?: bool }

  function buildVisorVoxels() {
    // Futuristic Cyber-Voxel Eyewear directly inspired by "The Reflect"
    const v = [];
    const add = (x, y, z, role) => v.push({ x, y, z, role });

    // Front rim & lenses (symmetric x from -9 to +9)
    for (let x = -9; x <= 9; x++) {
      const ax = Math.abs(x);
      // Curved aerodynamic Z profile
      const zCurve = Math.round(-0.045 * ax * ax);

      for (let y = -3; y <= 3; y++) {
        // Nose bridge gap at bottom center
        if (ax <= 1 && y < 0) continue;
        // Bridge top bar
        if (ax <= 1 && y >= 0 && y <= 2) {
          add(x, y, zCurve + 1, y === 2 ? 'accent' : 'frame');
          add(x, y, zCurve, 'frame');
          continue;
        }
        if (ax <= 1) continue;

        // Sculpted sporty wraparound silhouette per lens (ax: 2..9)
        const lx = ax - 5.5;
        const ell = (lx * lx) / 13.5 + (y * y) / 9.2;
        if (ell > 1.08) continue;

        const isOuterRim = ell > 0.68 || ax === 9 || (ax === 2 && y <= 1);
        if (isOuterRim) {
          add(x, y, zCurve + 1, (y === 3 || ax === 9) ? 'accent' : 'frame');
          add(x, y, zCurve, 'frame');
          if (y === -2 || y === -3) add(x, y, zCurve + 1, 'warm');
        } else {
          // Translucent reflective lens interior
          add(x, y, zCurve, 'lens');
        }
      }
    }

    // Sculpted wraparound temples (arms) extending back along -Z
    for (const side of [-1, 1]) {
      for (let i = 0; i < 12; i++) {
        const z = -4 - i;
        const x = side * (9 + (i < 3 ? 0 : i < 8 ? 0 : -0.35 * (i - 7)));
        const yDrop = i > 7 ? -(i - 7) * 0.55 : (i < 3 ? 0.2 : 0);
        const thick = i < 4 ? 2 : 1;
        for (let dy = 0; dy < thick; dy++) {
          const role = (i === 2 || i === 3) && dy === 1 ? 'accent' : (i > 8 ? 'warm' : 'frame');
          add(Math.round(x), Math.round(yDrop + dy), z, role);
        }
      }
    }

    return { voxels: v, scale: 0.24, name: 'PIXEL VISOR' };
  }

  function buildTerminalVoxels() {
    // Alfan's px-code pixel sprite transformed into a 3D Voxel Retro Dev Computer
    const v = [];
    const add = (x, y, z, role) => v.push({ x, y, z, role });

    // Monitor casing (13 wide x 9 tall x 4 deep)
    for (let x = -6; x <= 6; x++) {
      for (let y = -3; y <= 5; y++) {
        const isBorder = Math.abs(x) === 6 || y === 5 || y === -3;
        if (isBorder) {
          for (let z = -2; z <= 2; z++) {
            const role = (z === 2 && (y === 5 || Math.abs(x) === 6)) ? 'accent' : 'frame';
            add(x, y, z, role);
          }
        } else {
          // Back casing + recessed screen glass
          add(x, y, -2, 'frame');
          add(x, y, -1, 'frame');
          add(x, y, 0, 'dark');
          add(x, y, 1, 'lens');
        }
      }
    }

    // Window dots & glowing 3D code bars popping out of screen (z = 2)
    add(-4, 4, 2, 'warm');
    add(-3, 4, 2, 'accent');
    add(-2, 4, 2, 'lens');
    // Code lines
    for (let x = -4; x <= -1; x++) add(x, 2, 2, 'accent');
    for (let x = -4; x <= 1; x++) add(x, 0, 2, x < -1 ? 'warm' : 'accent');
    for (let x = -2; x <= 3; x++) add(x, -1, 2, 'accent');
    add(4, -1, 2, 'warm'); // blinking-style cursor voxel

    // Monitor stand + mechanical pixel keyboard base
    for (let x = -2; x <= 2; x++) {
      add(x, -4, -1, 'frame');
      add(x, -4, 0, 'frame');
    }
    for (let x = -6; x <= 6; x++) {
      for (let z = 1; z <= 5; z++) {
        const isKey = z >= 2 && z <= 4 && Math.abs(x) <= 5 && ((x + z) % 2 === 0);
        add(x, -5, z, isKey ? (x > 2 ? 'warm' : 'accent') : 'frame');
      }
    }

    return { voxels: v, scale: 0.27, name: 'PIXEL TERMINAL' };
  }

  function buildGamepadVoxels() {
    // Alfan's px-bengkel pixel art transformed into a 3D Voxel Controller
    const v = [];
    const add = (x, y, z, role) => v.push({ x, y, z, role });

    // Main controller body
    for (let x = -7; x <= 7; x++) {
      for (let y = -2; y <= 3; y++) {
        if (Math.abs(x) === 7 && (y === 3 || y === -2)) continue;
        for (let z = -1; z <= 1; z++) {
          const isEdge = Math.abs(x) === 7 || y === 3;
          add(x, y, z, isEdge && z === 1 ? 'accent' : 'frame');
        }
      }
    }
    // Lower grips
    for (const side of [-1, 1]) {
      for (let dx = 4; dx <= 7; dx++) {
        for (let y = -5; y <= -3; y++) {
          if (y === -5 && dx === 4) continue;
          add(side * dx, y, 0, 'frame');
          add(side * dx, y, 1, y === -5 ? 'warm' : 'frame');
        }
      }
    }
    // Shoulder bumpers
    for (const side of [-1, 1]) {
      for (let dx = 3; dx <= 6; dx++) add(side * dx, 4, 0, 'lens');
    }
    // Sculpted 3D D-Pad (left)
    add(-4, 1, 2, 'accent');
    add(-4, -1, 2, 'accent');
    add(-5, 0, 2, 'accent');
    add(-3, 0, 2, 'accent');
    add(-4, 0, 2, 'accent');
    // Sculpted 3D Action buttons (right)
    add(4, 1, 2, 'warm');
    add(5, 0, 2, 'accent');
    add(4, -1, 2, 'lens');
    add(3, 0, 2, 'warm');
    // Center visor strip
    for (let x = -1; x <= 1; x++) add(x, 1, 2, 'lens');

    return { voxels: v, scale: 0.27, name: 'PIXEL GAMEPAD' };
  }

  function buildSeaVoxels() {
    // Alfan's intro.js pixel sunset sea transformed into a 3D Voxel Diorama
    const v = [];
    const add = (x, y, z, role, wave = false) => v.push({ x, y, z, role, wave });

    // Striped retro pixel sun rising at the back (z = -5)
    for (let x = -4; x <= 4; x++) {
      for (let y = 0; y <= 6; y++) {
        const d = Math.sqrt(x * x + (y - 1) * (y - 1));
        if (d <= 4.3) {
          if (y === 1 || y === 3) continue; // retro horizontal sun stripes
          add(x, y, -5, y > 3 ? 'warm' : 'accent');
        }
      }
    }
    // 3D layered voxel ocean waves (animated in render loop!)
    for (let x = -7; x <= 7; x++) {
      for (let z = -3; z <= 5; z++) {
        const h = Math.round(Math.sin(x * 0.55 + z * 0.6) * 0.9);
        const isCrest = h > 0 && (x + z) % 2 === 0;
        add(x, -2 + h, z, isCrest ? 'accent' : (z > 1 ? 'lens' : 'frame'), true);
        add(x, -3 + h, z, 'frame', true);
      }
    }
    // Tiny 3D voxel surfer riding the wave crest!
    add(0, 0, 2, 'warm', true);
    add(1, 0, 2, 'warm', true);
    add(-1, 0, 2, 'warm', true);
    add(0, 1, 2, 'accent', true);
    add(0, 2, 2, 'accent', true);
    add(0, 3, 2, 'lens', true);

    return { voxels: v, scale: 0.26, name: 'PIXEL SEA 3D' };
  }

  const MODELS = {
    visor: buildVisorVoxels,
    terminal: buildTerminalVoxels,
    gamepad: buildGamepadVoxels,
    sea: buildSeaVoxels,
  };

  /* ---------- Build a Three.js voxel group from model spec ---------- */
  function createVoxelGroup(modelKey, spectrumKey, wireframe) {
    const spec = (MODELS[modelKey] || MODELS.visor)();
    const pal = SPECTRUMS[spectrumKey] || SPECTRUMS.lime;
    const group = new THREE.Group();
    const s = spec.scale;

    const geo = new THREE.BoxGeometry(s * 0.92, s * 0.92, s * 0.92);
    const mats = {
      frame: new THREE.MeshPhysicalMaterial({
        color: pal.frame,
        roughness: 0.22,
        metalness: 0.55,
        clearcoat: 0.9,
        clearcoatRoughness: 0.14,
        wireframe,
      }),
      lens: new THREE.MeshPhysicalMaterial({
        color: pal.lens,
        roughness: 0.08,
        metalness: 0.12,
        transmission: 0.55,
        transparent: true,
        opacity: 0.84,
        clearcoat: 1.0,
        emissive: pal.rim,
        emissiveIntensity: 0.16,
        wireframe,
      }),
      accent: new THREE.MeshPhysicalMaterial({
        color: pal.accent,
        roughness: 0.2,
        metalness: 0.35,
        emissive: pal.accent,
        emissiveIntensity: 0.32,
        clearcoat: 0.7,
        wireframe,
      }),
      warm: new THREE.MeshPhysicalMaterial({
        color: pal.warm,
        roughness: 0.25,
        metalness: 0.3,
        emissive: pal.warm,
        emissiveIntensity: 0.22,
        clearcoat: 0.6,
        wireframe,
      }),
      dark: new THREE.MeshStandardMaterial({
        color: 0x0b0e0b,
        roughness: 0.4,
        metalness: 0.6,
        wireframe,
      }),
    };

    const meshes = [];
    spec.voxels.forEach((item, idx) => {
      const mesh = new THREE.Mesh(geo, mats[item.role] || mats.frame);
      const bx = item.x * s;
      const by = item.y * s;
      const bz = item.z * s;
      mesh.position.set(bx, by, bz);

      // Explosion vector pointing outward from center
      const len = Math.max(0.4, Math.hypot(bx, by, bz));
      mesh.userData = {
        bx, by, bz,
        ex: (bx / len) * (1.2 + (idx % 5) * 0.18),
        ey: (by / len) * (1.2 + (idx % 3) * 0.2),
        ez: (bz / len) * (1.2 + (idx % 4) * 0.18),
        wave: !!item.wave,
        phase: item.x * 0.45 + item.z * 0.55,
      };
      group.add(mesh);
      meshes.push(mesh);
    });

    // Subtle orbiting micro-voxel particles around the sculpture
    const dustCount = lowPower ? 14 : 26;
    const dustGeo = new THREE.BoxGeometry(s * 0.36, s * 0.36, s * 0.36);
    const dust = [];
    for (let i = 0; i < dustCount; i++) {
      const m = new THREE.Mesh(dustGeo, i % 3 === 0 ? mats.warm : mats.accent);
      const ang = (i / dustCount) * Math.PI * 2;
      const rad = 2.4 + (i % 4) * 0.45;
      const y = ((i % 7) - 3) * 0.36;
      m.position.set(Math.cos(ang) * rad, y, Math.sin(ang) * rad);
      m.userData = { ang, rad, y, speed: 0.25 + (i % 5) * 0.08 };
      group.add(m);
      dust.push(m);
    }

    return { group, meshes, dust, count: spec.voxels.length, name: spec.name, geo, dustGeo, mats };
  }

  function disposeVoxelGroup(obj) {
    if (!obj) return;
    obj.geo?.dispose();
    obj.dustGeo?.dispose();
    if (obj.mats) Object.values(obj.mats).forEach((m) => m.dispose());
  }

  /* ---------- Lighting rig helper ---------- */
  function createLights(scene, spectrumKey) {
    const pal = SPECTRUMS[spectrumKey] || SPECTRUMS.lime;
    const amb = new THREE.AmbientLight(0xffffff, 0.72);
    const key = new THREE.DirectionalLight(pal.key, 1.85);
    key.position.set(4.5, 6.0, 5.5);
    const rim = new THREE.DirectionalLight(pal.rim, 1.55);
    rim.position.set(-5.5, 2.5, -4.0);
    const fill = new THREE.PointLight(pal.fill, 1.6, 18);
    fill.position.set(0, -3.2, 4.2);
    scene.add(amb, key, rim, fill);
    return { amb, key, rim, fill };
  }

  function updateLights(lights, spectrumKey) {
    const pal = SPECTRUMS[spectrumKey] || SPECTRUMS.lime;
    lights.key.color.setHex(pal.key);
    lights.rim.color.setHex(pal.rim);
    lights.fill.color.setHex(pal.fill);
  }

  /* ==================================================================
     1. HERO FLOATING 3D VOXEL EMBLEM (inside .hero-stage)
     ================================================================== */
  function initHeroVoxel() {
    const canvas = document.getElementById('hero-voxel-canvas');
    if (!canvas) return;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: !lowPower, powerPreference: 'high-performance' });
    } catch {
      canvas.style.display = 'none';
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lowPower ? 1.25 : 2));

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 40);
    camera.position.set(0, 0.15, 7.6);

    const lights = createLights(scene, 'lime');
    const built = createVoxelGroup('visor', 'lime', false);
    scene.add(built.group);

    let inView = true;
    let pointerX = 0;
    let pointerY = 0;
    let curX = 0;
    let curY = 0;
    let raf = 0;
    const clock = new THREE.Clock();

    function resize() {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      renderer.setSize(rect.width, rect.height, false);
      camera.aspect = rect.width / rect.height;
      camera.updateProjectionMatrix();
    }
    resize();
    window.addEventListener('resize', resize, { passive: true });

    const heroStage = canvas.closest('.hero-stage');
    heroStage?.addEventListener('pointermove', (e) => {
      const r = heroStage.getBoundingClientRect();
      pointerX = ((e.clientX - r.left) / r.width - 0.5) * 2;
      pointerY = ((e.clientY - r.top) / r.height - 0.5) * 2;
    }, { passive: true });
    heroStage?.addEventListener('pointerleave', () => { pointerX = 0; pointerY = 0; }, { passive: true });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        inView = entries[0].isIntersecting;
        if (inView && !raf && !reduceMotion) loop();
      }, { threshold: 0.02 }).observe(canvas);
    }

    function renderFrame() {
      const t = clock.getElapsedTime();
      curX += (pointerX - curX) * 0.06;
      curY += (pointerY - curY) * 0.06;
      built.group.rotation.y = Math.sin(t * 0.65) * 0.38 + curX * 0.45;
      built.group.rotation.x = 0.14 + Math.cos(t * 0.5) * 0.08 + curY * 0.25;
      built.group.position.y = Math.sin(t * 1.4) * 0.12;
      built.dust.forEach((d) => {
        const a = d.userData.ang + t * d.userData.speed;
        d.position.x = Math.cos(a) * d.userData.rad;
        d.position.z = Math.sin(a) * d.userData.rad;
        d.rotation.x = t * 0.8;
        d.rotation.y = t * 1.1;
      });
      renderer.render(scene, camera);
    }

    function loop() {
      if (!inView || document.hidden) { raf = 0; return; }
      raf = requestAnimationFrame(loop);
      renderFrame();
    }

    renderFrame();
    if (!reduceMotion) loop();
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && inView && !raf && !reduceMotion) loop();
    });
    document.addEventListener('themechange', (e) => {
      lights.amb.intensity = e.detail?.light ? 1.05 : 0.72;
    });
  }

  /* ==================================================================
     2. MAIN "VOXEL LAB // THE REFLECT" INTERACTIVE 3D SHOWCASE
     ================================================================== */
  function initVoxelLab() {
    const section = document.getElementById('voxel-lab');
    const stageEl = document.getElementById('voxel-stage');
    const canvas = document.getElementById('voxel-canvas');
    const loupe = document.getElementById('voxel-loupe');
    const loupeCanvas = document.getElementById('voxel-loupe-canvas');
    const tetherSvg = document.getElementById('voxel-tethers');
    if (!section || !stageEl || !canvas) return;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: !lowPower,
        preserveDrawingBuffer: true, // needed so the Bayer dither loupe can sample pixels!
        powerPreference: 'high-performance',
      });
    } catch {
      stageEl.classList.add('is-fallback');
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lowPower ? 1.25 : 2));

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 50);
    camera.position.set(0, 0.2, 8.2);

    let state = {
      model: 'visor',
      spectrum: 'lime',
      angle: 'hero',
      wireframe: false,
      exploded: false,
      scannerOn: true,
    };

    const lights = createLights(scene, state.spectrum);
    let built = createVoxelGroup(state.model, state.spectrum, state.wireframe);
    scene.add(built.group);

    // Telemetry DOM refs
    const elModelName = document.getElementById('voxel-hud-model');
    const elVoxelCount = document.getElementById('voxel-hud-count');
    const elRotReadout = document.getElementById('voxel-hud-rot');
    const elSpecReadout = document.getElementById('voxel-hud-spec');
    const elBgWord = document.getElementById('voxel-bg-word');

    function updateTelemetryStatic() {
      const pal = SPECTRUMS[state.spectrum];
      if (elModelName) elModelName.textContent = built.name;
      if (elVoxelCount) elVoxelCount.textContent = `${built.count} VOXELS`;
      if (elSpecReadout) elSpecReadout.textContent = `${pal.code} // ${pal.name}`;
      if (elBgWord) elBgWord.textContent = built.name;
      section.dataset.spectrum = state.spectrum;
    }
    updateTelemetryStatic();

    function rebuildModel() {
      scene.remove(built.group);
      disposeVoxelGroup(built);
      built = createVoxelGroup(state.model, state.spectrum, state.wireframe);
      scene.add(built.group);
      updateLights(lights, state.spectrum);
      updateTelemetryStatic();
    }

    // Orbit drag + smooth angle interpolation
    let targetRx = ANGLES.hero.rx;
    let targetRy = ANGLES.hero.ry;
    let targetZoom = ANGLES.hero.zoom;
    let curRx = targetRx;
    let curRy = targetRy;
    let curZoom = targetZoom;
    let explodeFactor = 0;
    let isDragging = false;
    let dragX = 0;
    let dragY = 0;
    let userOrbited = false;

    stageEl.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button')) return;
      isDragging = true;
      userOrbited = true;
      dragX = e.clientX;
      dragY = e.clientY;
      stageEl.setPointerCapture?.(e.pointerId);
      stageEl.classList.add('is-dragging');
    });

    stageEl.addEventListener('pointermove', (e) => {
      const rect = stageEl.getBoundingClientRect();
      if (isDragging) {
        const dx = e.clientX - dragX;
        const dy = e.clientY - dragY;
        dragX = e.clientX;
        dragY = e.clientY;
        targetRy += dx * 0.011;
        targetRx = Math.max(-1.35, Math.min(1.35, targetRx + dy * 0.011));
      }
      // Update scanner loupe target
      loupeTarget.x = Math.max(0.08, Math.min(0.92, (e.clientX - rect.left) / rect.width));
      loupeTarget.y = Math.max(0.14, Math.min(0.86, (e.clientY - rect.top) / rect.height));
      loupeTarget.active = true;
    }, { passive: true });

    const endDrag = () => {
      isDragging = false;
      stageEl.classList.remove('is-dragging');
    };
    stageEl.addEventListener('pointerup', endDrag);
    stageEl.addEventListener('pointercancel', endDrag);
    stageEl.addEventListener('pointerleave', () => {
      endDrag();
      loupeTarget.active = false;
    });

    /* ---------- Wire up UI Controls ---------- */
    section.querySelectorAll('[data-voxel-model]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.model = btn.dataset.voxelModel;
        section.querySelectorAll('[data-voxel-model]').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
        rebuildModel();
      });
    });

    section.querySelectorAll('[data-voxel-spectrum]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.spectrum = btn.dataset.voxelSpectrum;
        section.querySelectorAll('[data-voxel-spectrum]').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
        rebuildModel();
      });
    });

    section.querySelectorAll('[data-voxel-angle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.voxelAngle;
        const preset = ANGLES[key] || ANGLES.hero;
        state.angle = key;
        targetRx = preset.rx;
        targetRy = preset.ry;
        targetZoom = preset.zoom;
        userOrbited = false;
        section.querySelectorAll('[data-voxel-angle]').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      });
    });

    const btnWire = document.getElementById('voxel-toggle-wire');
    btnWire?.addEventListener('click', () => {
      state.wireframe = !state.wireframe;
      btnWire.setAttribute('aria-pressed', String(state.wireframe));
      rebuildModel();
    });

    const btnExplode = document.getElementById('voxel-toggle-explode');
    btnExplode?.addEventListener('click', () => {
      state.exploded = !state.exploded;
      btnExplode.setAttribute('aria-pressed', String(state.exploded));
    });

    const btnScan = document.getElementById('voxel-toggle-scan');
    btnScan?.addEventListener('click', () => {
      state.scannerOn = !state.scannerOn;
      btnScan.setAttribute('aria-pressed', String(state.scannerOn));
      stageEl.classList.toggle('is-scan-off', !state.scannerOn);
    });

    /* ---------- Tethered Bayer-Dither Pixel Scanner Loupe ---------- */
    const loupeCtx = loupeCanvas?.getContext('2d', { willReadFrequently: true });
    const sampleCanvas = document.createElement('canvas');
    const LW = 76;
    const LH = 56;
    sampleCanvas.width = LW;
    sampleCanvas.height = LH;
    const sampleCtx = sampleCanvas.getContext('2d', { willReadFrequently: true });
    if (loupeCanvas) {
      loupeCanvas.width = LW;
      loupeCanvas.height = LH;
    }

    // 4x4 Ordered Bayer threshold matrix for crisp retro halftone/pixel dithering
    const BAYER = [
      [0, 8, 2, 10],
      [12, 4, 14, 6],
      [3, 11, 1, 9],
      [15, 7, 13, 5],
    ];

    const loupeTarget = { x: 0.42, y: 0.46, active: false };
    const loupePos = { x: 0.42, y: 0.46 };

    // Anchor points along top & left border of the stage (normalized 0..1)
    const ANCHORS = [
      [0.14, 0.0],
      [0.48, 0.0],
      [0.72, 0.0],
      [0.86, 0.0],
      [0.0, 0.24],
      [0.0, 0.56],
    ];

    function updateLoupeAndTethers(t) {
      if (!state.scannerOn || !loupe || !loupeCtx) return;

      const rect = stageEl.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      // Gentle auto-glide when pointer isn't over the stage
      if (!loupeTarget.active && !reduceMotion) {
        loupeTarget.x = 0.46 + Math.sin(t * 0.55) * 0.16;
        loupeTarget.y = 0.48 + Math.cos(t * 0.72) * 0.11;
      }
      loupePos.x += (loupeTarget.x - loupePos.x) * 0.1;
      loupePos.y += (loupeTarget.y - loupePos.y) * 0.1;

      const lw = loupe.offsetWidth || 210;
      const lh = loupe.offsetHeight || 168;
      const px = Math.max(12, Math.min(rect.width - lw - 12, loupePos.x * rect.width - lw * 0.5));
      const py = Math.max(24, Math.min(rect.height - lh - 12, loupePos.y * rect.height - lh * 0.5));
      loupe.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0)`;

      // Draw dynamic SVG tether lines from frame anchors to top-left pin of loupe
      if (tetherSvg) {
        const pinX = px + 10;
        const pinY = py + 11;
        let svgHtml = '';
        for (const [ax, ay] of ANCHORS) {
          const sx = ax * rect.width;
          const sy = ay * rect.height;
          svgHtml += `<line x1="${sx.toFixed(1)}" y1="${sy.toFixed(1)}" x2="${pinX.toFixed(1)}" y2="${pinY.toFixed(1)}" />`;
          svgHtml += `<circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="2.6" />`;
        }
        svgHtml += `<circle class="tether-pin" cx="${pinX.toFixed(1)}" cy="${pinY.toFixed(1)}" r="3.4" />`;
        tetherSvg.innerHTML = svgHtml;
      }

      // Sample the exact WebGL region beneath the loupe body and apply Bayer pixel dithering!
      const headerH = 22;
      const sx = (px / rect.width) * canvas.width;
      const sy = ((py + headerH) / rect.height) * canvas.height;
      const sw = (lw / rect.width) * canvas.width;
      const sh = ((lh - headerH) / rect.height) * canvas.height;

      sampleCtx.clearRect(0, 0, LW, LH);
      if (sw > 4 && sh > 4) {
        sampleCtx.drawImage(canvas, sx, sy, sw, sh, 0, 0, LW, LH);
      }

      const img = sampleCtx.getImageData(0, 0, LW, LH);
      const data = img.data;
      const pal = SPECTRUMS[state.spectrum] || SPECTRUMS.lime;
      const [rA, gA, bA] = pal.ditherA;
      const [rB, gB, bB] = pal.ditherB;

      for (let y = 0; y < LH; y++) {
        for (let x = 0; x < LW; x++) {
          const i = (y * LW + x) * 4;
          const a = data[i + 3];
          if (a < 22) {
            // Subtle pixel dot-grid background when scanning empty space
            const grid = (x % 4 === 0 && y % 4 === 0);
            data[i] = rA;
            data[i + 1] = gA;
            data[i + 2] = bA;
            data[i + 3] = grid ? 70 : 14;
            continue;
          }
          const lum = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255;
          const threshold = (BAYER[y & 3][x & 3] + 0.5) / 16;
          if (lum > threshold * 0.85) {
            data[i] = rA;
            data[i + 1] = gA;
            data[i + 2] = bA;
            data[i + 3] = 245;
          } else {
            data[i] = rB;
            data[i + 1] = gB;
            data[i + 2] = bB;
            data[i + 3] = 235;
          }
        }
      }
      loupeCtx.putImageData(img, 0, 0);
    }

    /* ---------- Resize & Render Loop ---------- */
    function resize() {
      const rect = stageEl.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      renderer.setSize(rect.width, rect.height, false);
      camera.aspect = rect.width / rect.height;
      camera.updateProjectionMatrix();
    }
    resize();
    window.addEventListener('resize', resize, { passive: true });

    let inView = false;
    let raf = 0;
    let frameCount = 0;
    const clock = new THREE.Clock();

    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        inView = entries[0].isIntersecting;
        if (inView) {
          resize();
          if (!raf && !reduceMotion) loop();
        }
      }, { threshold: 0.02 }).observe(section);
    } else {
      inView = true;
    }

    function renderFrame() {
      const t = clock.getElapsedTime();
      frameCount++;

      // Gentle auto-orbit unless user is actively dragging
      const idleSpin = (!userOrbited && !reduceMotion) ? Math.sin(t * 0.55) * 0.28 : 0;
      curRx += (targetRx - curRx) * 0.08;
      curRy += ((targetRy + idleSpin) - curRy) * 0.08;
      curZoom += (targetZoom - curZoom) * 0.08;

      built.group.rotation.x = curRx;
      built.group.rotation.y = curRy;
      built.group.position.y = reduceMotion ? 0 : Math.sin(t * 1.25) * 0.12;
      camera.position.z = 8.2 / curZoom;

      // Explode / Reassemble & Wave animation per voxel
      const targetExplode = state.exploded ? 1 : 0;
      explodeFactor += (targetExplode - explodeFactor) * 0.09;

      if (explodeFactor > 0.002 || state.model === 'sea') {
        built.meshes.forEach((m) => {
          const u = m.userData;
          const waveY = (u.wave && !reduceMotion) ? Math.sin(t * 2.2 + u.phase) * 0.14 : 0;
          m.position.set(
            u.bx + u.ex * explodeFactor,
            u.by + waveY + u.ey * explodeFactor,
            u.bz + u.ez * explodeFactor
          );
          if (explodeFactor > 0.002) {
            m.rotation.set(explodeFactor * 0.8, explodeFactor * 1.1, 0);
          } else {
            m.rotation.set(0, 0, 0);
          }
        });
      }

      // Orbiting pixel dust
      built.dust.forEach((d) => {
        const a = d.userData.ang + t * d.userData.speed;
        d.position.x = Math.cos(a) * d.userData.rad;
        d.position.z = Math.sin(a) * d.userData.rad;
        d.rotation.x = t * 0.7;
        d.rotation.y = t * 0.9;
      });

      renderer.render(scene, camera);

      // Update dither scanner every 2nd frame for smooth 30fps scan with low CPU
      if (frameCount % 2 === 0 || reduceMotion) {
        updateLoupeAndTethers(t);
      }
      if (elRotReadout && frameCount % 6 === 0) {
        const dx = Math.round((curRx * 180) / Math.PI);
        const dy = Math.round(((curRy * 180) / Math.PI) % 360);
        elRotReadout.textContent = `X ${dx >= 0 ? '+' : ''}${dx}° · Y ${dy >= 0 ? '+' : ''}${dy}°`;
      }
    }

    function loop() {
      if (!inView || document.hidden) { raf = 0; return; }
      raf = requestAnimationFrame(loop);
      renderFrame();
    }

    renderFrame();
    if (!reduceMotion && inView) loop();

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && inView && !raf && !reduceMotion) loop();
    });
    document.addEventListener('themechange', (e) => {
      lights.amb.intensity = e.detail?.light ? 1.05 : 0.72;
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      initHeroVoxel();
      initVoxelLab();
    });
  } else {
    initHeroVoxel();
    initVoxelLab();
  }
})();
