/* 3D scenes: the piece on a wall, lit, in a room.
   One renderer, two scenes drawn into their own on-page rectangles.
   Falls back to the flat layout if WebGL is missing. */
(function () {
  'use strict';
  var canvas = document.getElementById('gl');
  if (!canvas || !window.THREE) { document.documentElement.classList.add('no-gl'); return; }
  var THREE = window.THREE;

  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) {
    document.documentElement.classList.add('no-gl');
    return;
  }
  if (!renderer || !renderer.getContext()) { document.documentElement.classList.add('no-gl'); return; }

  var small = window.matchMedia('(max-width: 899px)').matches;
  var DPR = Math.min(window.devicePixelRatio || 1, small ? 1.6 : 1.8);
  renderer.setPixelRatio(DPR);
  renderer.autoClear = false;
  if ('outputEncoding' in renderer) renderer.outputEncoding = THREE.sRGBEncoding;
  if ('toneMapping' in renderer) {
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.92;
  }
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  /* ---------- procedural plaster ---------- */
  function plasterCanvas(w, h, base) {
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    var x = c.getContext('2d');
    x.fillStyle = base; x.fillRect(0, 0, w, h);
    // soft cloudy patches
    for (var i = 0; i < 140; i++) {
      var r = 8 + Math.random() * 46;
      var g = x.createRadialGradient(Math.random() * w, Math.random() * h, 0, Math.random() * w, Math.random() * h, r);
      var a = 0.03 + Math.random() * 0.05;
      var light = Math.random() > 0.5;
      g.addColorStop(0, light ? 'rgba(255,255,255,' + a + ')' : 'rgba(90,74,56,' + a + ')');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g;
      x.fillRect(0, 0, w, h);
    }
    // fine grain
    var img = x.getImageData(0, 0, w, h);
    var d = img.data;
    for (var p = 0; p < d.length; p += 4) {
      var n = (Math.random() - 0.5) * 16;
      d[p] += n; d[p + 1] += n; d[p + 2] += n;
    }
    x.putImageData(img, 0, 0);
    return c;
  }

  function plasterTexture(base) {
    var t = new THREE.CanvasTexture(plasterCanvas(512, 512, base));
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(3, 3);
    if ('encoding' in t) t.encoding = THREE.sRGBEncoding;
    return t;
  }

  function roughnessTexture() {
    var c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    var x = c.getContext('2d');
    x.fillStyle = '#8a8a8a'; x.fillRect(0, 0, 256, 256);
    for (var i = 0; i < 900; i++) {
      var v = 120 + Math.random() * 90;
      x.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',0.5)';
      x.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 5, 2 + Math.random() * 5);
    }
    var t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(6, 6);
    return t;
  }
  var roughTex = roughnessTexture();

  /* ---------- the piece artwork, drawn from the chosen palette ---------- */
  function pieceCanvas(pal) {
    var w = 640, h = 440;
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    var x = c.getContext('2d');
    x.fillStyle = pal[0]; x.fillRect(0, 0, w, h);
    // sweeping bands
    function ribbon(yTop, yBot, fill) {
      x.beginPath();
      x.moveTo(-20, yTop);
      x.bezierCurveTo(w * 0.30, yTop - 58, w * 0.62, yTop + 76, w + 20, yTop - 38);
      x.lineTo(w + 20, yBot - 38);
      x.bezierCurveTo(w * 0.62, yBot + 76, w * 0.30, yBot - 58, -20, yBot);
      x.closePath();
      x.fillStyle = fill; x.fill();
    }
    ribbon(h * 0.94, h * 0.60, pal[1]);
    ribbon(h * 0.62, h * 0.28, pal[2]);
    ribbon(h * 0.30, -h * 0.08, pal[0]);
    // a thin dark line following the top band
    x.beginPath();
    x.moveTo(-10, h * 0.40);
    x.bezierCurveTo(w * 0.26, h * 0.10, w * 0.56, -h * 0.10, w + 10, -h * 0.08);
    x.strokeStyle = pal[3]; x.globalAlpha = 0.4; x.lineWidth = 2.4; x.stroke();
    x.globalAlpha = 1;
    // impasto grain
    var img = x.getImageData(0, 0, w, h);
    var d = img.data;
    for (var p = 0; p < d.length; p += 4) {
      var n = (Math.random() - 0.5) * 13;
      d[p] += n; d[p + 1] += n; d[p + 2] += n;
    }
    x.putImageData(img, 0, 0);
    return c;
  }

  /* ---------- scene helpers ---------- */
  var texLoader = new THREE.TextureLoader();
  var heroReady = false;

  function makeRoom(wallColor) {
    var scene = new THREE.Scene();
    var wallMat = new THREE.MeshStandardMaterial({
      color: wallColor, roughness: 0.96, metalness: 0,
      map: plasterTexture('#ffffff'), roughnessMap: roughTex
    });
    wallMat.map.needsUpdate = true;
    var wall = new THREE.Mesh(new THREE.PlaneGeometry(9, 6), wallMat);
    wall.receiveShadow = true;
    scene.add(wall);

    var floor = new THREE.Mesh(
      new THREE.PlaneGeometry(9, 6),
      new THREE.MeshStandardMaterial({ color: 0x8d8172, roughness: 0.85, metalness: 0 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, -1.55, 1.6);
    floor.receiveShadow = true;
    scene.add(floor);

    scene.add(new THREE.HemisphereLight(0xfff2e0, 0x3a322a, 0.38));

    var key = new THREE.DirectionalLight(0xffeccc, 1.45);
    key.position.set(2.6, 3.2, 3.4);
    key.castShadow = true;
    key.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
    key.shadow.camera.left = -3; key.shadow.camera.right = 3;
    key.shadow.camera.top = 3; key.shadow.camera.bottom = -3;
    key.shadow.camera.near = 0.5; key.shadow.camera.far = 14;
    key.shadow.bias = -0.0009;
    key.shadow.radius = 3;
    scene.add(key);

    var sweep = new THREE.PointLight(0xffd9a0, 0.9, 9, 2);
    sweep.position.set(-3.4, 0.8, 2.4);
    scene.add(sweep);

    return { scene: scene, wall: wall, key: key, sweep: sweep, wallMat: wallMat };
  }

  /* ---------- hero room ---------- */
  var hero = makeRoom(0xdccdb6);
  var heroCam = new THREE.PerspectiveCamera(34, 1, 0.1, 60);
  heroCam.position.set(0, -0.05, 5.35);

  var heroPiece = new THREE.Group();
  var heroW = 1.18, heroH = 1.48;
  var heroCanvasMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(heroW, heroH),
    new THREE.MeshStandardMaterial({ color: 0xe2d3b6, roughness: 0.86, metalness: 0 })
  );
  heroCanvasMesh.position.z = 0.035;
  heroCanvasMesh.castShadow = true;
  var heroRim = new THREE.Mesh(
    new THREE.PlaneGeometry(heroW + 0.085, heroH + 0.085),
    new THREE.MeshStandardMaterial({ color: 0xb4863c, roughness: 0.42, metalness: 0.55 })
  );
  heroRim.position.z = 0.012;
  heroRim.castShadow = true;
  heroPiece.add(heroRim, heroCanvasMesh);
  heroPiece.position.set(0, 0.02, 0);
  hero.scene.add(heroPiece);

  texLoader.load('assets/img/hero-flower-900.webp', function (tex) {
    if ('encoding' in tex) tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    heroCanvasMesh.material.map = tex;
    heroCanvasMesh.material.color.set(0xffffff);
    heroCanvasMesh.material.needsUpdate = true;
    heroReady = true;
    document.documentElement.setAttribute('data-hero-tex', 'ok');
    measure(); onScroll();
  }, undefined, function (err) {
    /* the room still draws: primed canvas, frame, light, shadow */
    heroReady = true;
    document.documentElement.setAttribute('data-hero-tex', 'failed');
    if (window.console) console.warn('hero texture failed:', 'assets/img/hero-flower-900.webp', err && err.message);
    measure(); onScroll();
  });

  /* ---------- studio room ---------- */
  var studio = makeRoom(0xcdb99c);
  var studioCam = new THREE.PerspectiveCamera(34, 1, 0.1, 60);
  studioCam.position.set(0, 0, 3.45);

  var pieceGroup = new THREE.Group();
  var pieceMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, metalness: 0 })
  );
  pieceMesh.position.z = 0.03;
  pieceMesh.castShadow = true;
  var pieceRim = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshStandardMaterial({ color: 0xb4863c, roughness: 0.45, metalness: 0.5 })
  );
  pieceRim.position.z = 0.012;
  pieceRim.castShadow = true;
  var artMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78, metalness: 0, transparent: false })
  );
  artMesh.position.z = 0.034;
  pieceGroup.add(pieceRim, pieceMesh, artMesh);
  studio.scene.add(pieceGroup);

  /* her real pieces, shown on the 3D wall */
  var ART = {
    ivory: 'assets/img/work-01-900.webp',
    ink: 'assets/img/work-04-720.webp',
    clay: 'assets/img/work-02-720.webp'
  };
  var artCache = {};
  var curArt = 'ivory';

  function fitArt() {
    var m = artMesh.material.map;
    if (!m || !m.image) return;
    var iw = m.image.width || 1, ih = m.image.height || 1;
    var imgA = iw / ih;
    /* contain: whole work visible, centred, on a canvas margin */
    var sw = 1, sh = 1;
    if (imgA >= 1) { sw = 0.96; sh = 0.96 / imgA; } else { sh = 0.96; sw = 0.96 * imgA; }
    if (sw > 1) { sh *= 1 / sw; sw = 1; }
    if (sh > 1) { sw *= 1 / sh; sh = 1; }
    artMesh.scale.set(sw, sh, 1);
    m.repeat.set(1, 1); m.offset.set(0, 0);
    m.needsUpdate = true;
  }

  function setArt(name) {
    var url = ART[name] || ART.ivory;
    curArt = name;
    if (artCache[url]) {
      artMesh.material.map = artCache[url];
      artMesh.material.needsUpdate = true;
      fitArt();
      return;
    }
    texLoader.load(url, function (tex) {
      if ('encoding' in tex) tex.encoding = THREE.sRGBEncoding;
      tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
      tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
      artCache[url] = tex;
      if (curArt === name) { artMesh.material.map = tex; artMesh.material.needsUpdate = true; fitArt(); }
    }, undefined, function () {});
  }
  setArt('ivory');

  var studioState = { w: 1.2, h: 0.8, wall: 0xd8c8b0, light: 0.55 };

  function applyStudio() {
    pieceGroup.scale.set(studioState.w, studioState.h, 1);
    pieceRim.scale.set(1 + 0.075 / studioState.w, 1 + 0.075 / studioState.h, 1);
    fitArt();
    studio.wallMat.color.setHex(studioState.wall);
    // light: warm low sun on the left <-> soft overhead daylight
    var l = studioState.light;
    studio.key.position.set(2.9 - l * 4.6, 3.3 - l * 0.6, 3.2 + l * 0.6);
    studio.key.color.setHex(l < 0.5 ? 0xffd9a8 : 0xfff4e2);
    studio.key.intensity = 1.5 + (1 - l) * 1.1;
    studio.sweep.position.set(-3.2 + l * 5.0, 0.7 + l * 0.6, 2.6);
    studio.sweep.intensity = 0.4 + l * 1.1;
  }
  applyStudio();

  /* ---------- layout: rects on the page ---------- */
  var heroStage = document.getElementById('heroStage');
  var studioStage = document.getElementById('stage');
  var rects = { hero: null, studio: null };

  function measure() {
    var cr = canvas.getBoundingClientRect();
    var cw = Math.round(cr.width) || window.innerWidth;
    var ch = Math.round(cr.height) || window.innerHeight;
    function r(el) {
      if (!el) return null;
      var b = el.getBoundingClientRect();
      if (b.width < 2 || b.height < 2) return null;
      if (b.bottom < -200 || b.top > ch + 200) return null;
      /* coords relative to the canvas box, not the viewport */
      return { x: b.left - cr.left, y: b.top - cr.top, w: b.width, h: b.height };
    }
    rects.hero = r(heroStage);
    rects.studio = r(studioStage);
    if (canvas.width !== Math.round(cw * DPR) || canvas.height !== Math.round(ch * DPR)) {
      renderer.setSize(cw, ch, false);
    }
    rects.cw = cw; rects.ch = ch;
  }

  /* ---------- input ---------- */
  var mx = 0, my = 0, tmx = 0, tmy = 0;
  window.addEventListener('pointermove', function (e) {
    tmx = (e.clientX / window.innerWidth) * 2 - 1;
    tmy = (e.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });

  var scrollY = 0, heroP = 0;
  function onScroll() {
    scrollY = window.pageYOffset || document.documentElement.scrollTop;
    var hs = heroStage;
    if (hs) {
      var top = hs.getBoundingClientRect().top + scrollY;
      var h = window.innerHeight;
      heroP = Math.min(1, Math.max(0, (scrollY - top + h * 0.35) / (h * 0.95)));
    }
    measure();
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () { measure(); }, { passive: true });
  onScroll();

  /* ---------- draw ---------- */
  function viewportFor(rect, cam, scene) {
    var ch = rects.ch || window.innerHeight;
    var y = ch - (rect.y + rect.h);
    if (y + rect.h < 0 || y > ch) return;  /* stage fully off-screen */
    var x = rect.x;
    renderer.setViewport(x, y, rect.w, rect.h);
    renderer.setScissor(x, y, rect.w, rect.h);
    renderer.setScissorTest(true);
    cam.aspect = rect.w / rect.h;
    cam.updateProjectionMatrix();
    renderer.render(scene, cam);
  }

  var revealed = false, firstFrame = 0;
  var last = 0;
  function frame(t) {
    if (!firstFrame) firstFrame = t;
    if (!revealed && firstFrame && t - firstFrame > 6000) {
      heroReady = true;   /* watchdog: show the room as it is rather than wait forever */
    }
    requestAnimationFrame(frame);
    if (document.hidden) return;
    if (t - last < 15) return; // ~60fps cap
    last = t;
    if ((frame.n = (frame.n || 0) + 1) % 30 === 0) measure();

    mx += (tmx - mx) * 0.06;
    my += (tmy - my) * 0.06;

    // hero camera: dolly in with scroll, tilt with pointer
    heroCam.position.z = 5.35 - heroP * 1.45;
    heroCam.position.x = mx * 0.34;
    heroCam.position.y = -0.04 + my * -0.16 + heroP * 0.1;
    heroCam.lookAt(0, 0.02 + heroP * 0.04, 0);
    heroPiece.rotation.y = mx * 0.07;
    heroPiece.rotation.x = -my * 0.05;
    hero.sweep.position.x = -3.6 + heroP * 7.2;
    hero.sweep.position.y = 1.1 - heroP * 0.5;
    hero.sweep.intensity = 0.7 + heroP * 0.8;
    hero.key.intensity = 1.45 + Math.sin(t * 0.0002) * 0.1;

    // studio camera: gentle pointer parallax only
    studioCam.position.x = mx * 0.16;
    studioCam.position.y = my * -0.09;
    studioCam.lookAt(0, 0, 0);
    pieceGroup.rotation.y = mx * 0.04;
    pieceGroup.rotation.x = -my * 0.03;

    /* clear the whole canvas each frame so nothing ghosts after a stage scrolls away */
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, window.innerWidth, window.innerHeight);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();

    if (rects.hero) {
      viewportFor(rects.hero, heroCam, hero.scene);
      /* reveal only once the room can show the piece: the CSS poster holds the
         first screen until then, so there is never an empty frame */
      if (!revealed && heroReady) { revealed = true; document.documentElement.classList.add('gl-on'); }
    }
    if (rects.studio) {
      if (rects.hero && heroReady) renderer.setScissorTest(true);
      viewportFor(rects.studio, studioCam, studio.scene);
    }
    renderer.setScissorTest(false);
  }
  requestAnimationFrame(frame);

  canvas.addEventListener('webglcontextlost', function (e) {
    e.preventDefault();
    document.documentElement.classList.remove('gl-on');
    document.documentElement.classList.add('no-gl');
  }, false);

  /* ---------- public API for the configurator ---------- */
  window.Site3D = {
    setSize: function (w, h) { studioState.w = w / 100; studioState.h = h / 100; applyStudio(); },
    setWall: function (hex) { studioState.wall = hex; applyStudio(); },
    setPalette: function (name) { setArt(name); },
    setLight: function (v) { studioState.light = v; applyStudio(); }
  };
})();
