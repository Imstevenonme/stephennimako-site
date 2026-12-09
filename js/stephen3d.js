/* 3D Stephen — a real-time 3D guide who lives on the page and presents each section.
   Lazy-loaded after first paint. If WebGL or the module fails, the photo fallback
   stays visible and the speech-bubble guide still works. */
(function () {
  'use strict';
  var stage = document.getElementById('s3d');
  if (!stage) return;
  var bubble = document.getElementById('s3dBubble');
  var bubbleText = document.getElementById('s3dBubbleText');
  var fallback = document.getElementById('s3dFallback');
  var hit = document.getElementById('s3dHit');

  /* ---------- Speech lines, grounded in content.json ---------- */
  var LINES = {
    top: "Hey — I'm Stephen. Senior Desktop Support Engineer at Quest Software. Let me show you around.",
    about: "Ghana → Nashville → Austin. Here's the short version of how I got here.",
    experience: "7+ years keeping people working — right now I'm the escalation point at Quest.",
    skills: "Cloud, networking, endpoints — all of it hands-on, in production, not just in courses.",
    certifications: "Five active certifications. The AWS Solutions Architect Professional is the heavyweight.",
    education: "WGU — B.S. Cloud and Network Engineering, earned while working full-time.",
    dojo: "The Dojo is my training ground. One loop per project — the bar doesn't drop.",
    path: "The long game: every phase makes the next one harder to replace.",
    contact: "Let's talk infrastructure. My inbox is open."
  };
  var QUIPS = [
    "That's me. The real one is one click away — the résumé button.",
    "800+ cameras deployed in a single rollout at Amazon. It's in Experience.",
    "Yes, the headphones are kind of my thing.",
    "Keep scrolling — I saved the heavyweight cert for the Certifications section.",
    "Everything here is real. No buzzword stuffing — check the details."
  ];

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var currentSection = 'top';
  var quipUntil = 0;

  function setBubble(text) {
    if (!bubble || !bubbleText) return;
    if (bubbleText.textContent === text) return;
    bubbleText.textContent = text;
    bubble.classList.remove('pop');
    void bubble.offsetWidth;
    bubble.classList.add('pop');
  }
  function showSectionLine(id) {
    if (Date.now() < quipUntil) return;
    if (LINES[id]) setBubble(LINES[id]);
  }

  /* Section watcher — drives poses + lines even in fallback mode */
  var onSection = function (id) {
    currentSection = id;
    showSectionLine(id);
    if (window.__s3dSetPose) window.__s3dSetPose(id);
    stage.classList.toggle('s3d-hero', id === 'top');
  };
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) onSection(e.target.id === 'top' ? 'top' : e.target.id);
    });
  }, { rootMargin: '-38% 0px -45% 0px', threshold: 0 });
  ['top', 'about', 'experience', 'skills', 'certifications', 'education', 'dojo', 'path', 'contact'].forEach(function (id) {
    var elx = document.getElementById(id);
    if (elx) io.observe(elx);
  });
  var heroEl = document.querySelector('header, .hero, #heroInner');
  if (heroEl && !document.getElementById('top')) io.observe(heroEl);

  /* Reading-progress bar */
  var bar = document.getElementById('s3dProgress');
  var ticking = false;
  window.addEventListener('scroll', function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      if (!bar) return;
      var h = document.documentElement;
      var max = h.scrollHeight - h.clientHeight;
      bar.style.transform = 'scaleX(' + (max > 0 ? (h.scrollTop / max) : 0) + ')';
    });
  }, { passive: true });

  /* Bubble dismiss */
  if (bubble) bubble.addEventListener('click', function () { bubble.classList.add('s3d-hidden'); });
  new MutationObserver(function () {
    if (bubble) bubble.classList.remove('s3d-hidden');
  }).observe(stage, { attributes: true, attributeFilter: ['class'] });

  setBubble(LINES.top);
  stage.classList.add('s3d-hero');

  if (reduced) return; /* photo fallback + guide lines still work */

  /* ---------- Lazy 3D boot ---------- */
  var booted = false;
  function boot() {
    if (booted) return;
    booted = true;
    import('./three.module.min.js').then(function (THREE) {
      try { init(THREE); } catch (err) { /* fallback stays */ }
    }).catch(function () { /* fallback stays */ });
  }
  if ('requestIdleCallback' in window) requestIdleCallback(boot, { timeout: 1800 });
  window.addEventListener('load', function () { setTimeout(boot, 350); });
  setTimeout(boot, 2600); /* belt & braces */

  function init(THREE) {
    var wrap = document.getElementById('s3dCanvasWrap');
    var renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    wrap.appendChild(renderer.domElement);
    if (fallback) fallback.style.display = 'none';
    wrap.style.display = 'block';

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(31, 3 / 4, 0.1, 50);
    camera.position.set(0, 1.18, 4.35);
    camera.lookAt(0, 0.93, 0);

    /* Lights */
    scene.add(new THREE.HemisphereLight(0xfff4e0, 0x1a2030, 1.0));
    var key = new THREE.DirectionalLight(0xffffff, 1.9);
    key.position.set(2.4, 4.4, 3.2);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.left = -1.3; key.shadow.camera.right = 1.3;
    key.shadow.camera.top = 2.4; key.shadow.camera.bottom = -0.4;
    key.shadow.camera.far = 12; key.shadow.bias = -0.002;
    key.shadow.radius = 4;
    scene.add(key);
    var rim = new THREE.DirectionalLight(0xe8a33d, 1.1);
    rim.position.set(-2.6, 2.2, -2.2);
    scene.add(rim);
    var fill = new THREE.PointLight(0xffe2b0, 16, 9, 2);
    fill.position.set(-1.4, 1.4, 2.4);
    scene.add(fill);
    var front = new THREE.DirectionalLight(0xffffff, 0.35);
    front.position.set(0, 1.6, 5);
    scene.add(front);

    function relight() {
      var light = document.documentElement.getAttribute('data-theme') === 'light';
      key.intensity = light ? 1.55 : 1.9;
      rim.intensity = light ? 0.8 : 1.1;
    }
    relight();
    new MutationObserver(relight).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    /* Materials */
    function mat(color, rough, metal) {
      return new THREE.MeshStandardMaterial({ color: color, roughness: rough == null ? 0.7 : rough, metalness: metal || 0 });
    }
    var SKIN = mat(0x7a4e33, 0.55), SKIN_D = mat(0x6d452c, 0.6),
        HAIR = mat(0x131313, 0.9), BEARD = mat(0x17120f, 0.95),
        TEE = mat(0xece4d4, 0.85), PANTS = mat(0x232630, 0.85),
        SHOE = mat(0xf2f2ef, 0.5), SOLE = mat(0xbcbcbc, 0.7),
        DARK = mat(0x141519, 0.45, 0.25), GOLD = mat(0xe8a33d, 0.3, 0.85),
        EYE = mat(0x191008, 0.2), PHONE = mat(0x0e1013, 0.35, 0.4);

    function M(geo, material, x, y, z) {
      var m = new THREE.Mesh(geo, material);
      m.position.set(x || 0, y || 0, z || 0);
      m.castShadow = true;
      return m;
    }

    /* ---------- Build Stephen ---------- */
    var S = new THREE.Group();
    scene.add(S);

    /* Ground shadow + gold stage ring */
    var ground = new THREE.Mesh(new THREE.CircleGeometry(1.15, 40), new THREE.ShadowMaterial({ opacity: 0.22 }));
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
    var ring = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.008, 8, 64), GOLD);
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.004; scene.add(ring);
    var disc = new THREE.Mesh(new THREE.CircleGeometry(0.48, 40),
      new THREE.MeshBasicMaterial({ color: 0xe8a33d, transparent: true, opacity: 0.07 }));
    disc.rotation.x = -Math.PI / 2; disc.position.y = 0.002; scene.add(disc);

    /* Gold dust particles (matches the hero's network backdrop) */
    var pGeo = new THREE.BufferGeometry();
    var pCount = 70, pPos = new Float32Array(pCount * 3);
    for (var i = 0; i < pCount; i++) {
      var a = Math.random() * Math.PI * 2, r = 0.55 + Math.random() * 0.75;
      pPos[i * 3] = Math.cos(a) * r;
      pPos[i * 3 + 1] = Math.random() * 1.9;
      pPos[i * 3 + 2] = Math.sin(a) * r;
    }
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    var dust = new THREE.Points(pGeo, new THREE.PointsMaterial({
      color: 0xf0b64a, size: 0.02, transparent: true, opacity: 0.55,
      blending: THREE.AdditiveBlending, depthWrite: false
    }));
    scene.add(dust);

    /* Legs + shoes */
    function leg(side) {
      var g = new THREE.Group();
      g.position.set(0.098 * side, 0.9, 0);
      var legMesh = M(new THREE.CylinderGeometry(0.085, 0.066, 0.8, 14), PANTS, 0, -0.4, 0);
      g.add(legMesh);
      var shoe = new THREE.Group();
      shoe.position.set(0, -0.855, 0.02);
      shoe.add(M(new THREE.BoxGeometry(0.105, 0.062, 0.26), SHOE, 0, 0.012, 0.03));
      var toe = M(new THREE.SphereGeometry(0.052, 14, 10), SHOE, 0, 0.005, 0.155);
      toe.scale.set(1, 0.62, 1); shoe.add(toe);
      shoe.add(M(new THREE.BoxGeometry(0.11, 0.024, 0.275), SOLE, 0, -0.026, 0.028));
      var stripe = M(new THREE.BoxGeometry(0.108, 0.02, 0.05), DARK, 0, 0.02, -0.055);
      shoe.add(stripe);
      g.add(shoe);
      S.add(g);
      return g;
    }
    leg(-1); leg(1);

    /* Torso (cream tee) */
    var torso = M(new THREE.CapsuleGeometry(0.185, 0.36, 6, 18), TEE, 0, 1.15, 0);
    torso.scale.set(1.1, 1, 0.78);
    S.add(torso);
    var emblem = new THREE.Mesh(new THREE.CircleGeometry(0.024, 24), GOLD);
    emblem.position.set(0.07, 1.28, 0.149); emblem.rotation.x = -0.12;
    S.add(emblem);
    var neck = M(new THREE.CylinderGeometry(0.055, 0.062, 0.09, 12), SKIN_D, 0, 1.44, 0);
    S.add(neck);

    /* Arms — shoulder group > upper arm + sleeve; elbow group > forearm + hand */
    function arm(side) { /* side: -1 = his right (screen left), +1 = his left */
      var sh = new THREE.Group();
      sh.position.set(0.238 * side, 1.36, 0);
      var upper = M(new THREE.CylinderGeometry(0.047, 0.052, 0.3, 12), SKIN, 0, -0.15, 0);
      sh.add(upper);
      var sleeve = M(new THREE.CylinderGeometry(0.06, 0.056, 0.14, 12), TEE, 0, -0.062, 0);
      sh.add(sleeve);
      var el = new THREE.Group();
      el.position.set(0, -0.3, 0);
      var fore = M(new THREE.CapsuleGeometry(0.042, 0.17, 4, 12), SKIN, 0, -0.125, 0);
      el.add(fore);
      var hand = M(new THREE.SphereGeometry(0.05, 14, 12), SKIN, 0, -0.29, 0);
      hand.scale.set(0.88, 1.18, 0.92);
      el.add(hand);
      var thumb = M(new THREE.CapsuleGeometry(0.013, 0.035, 3, 8), SKIN, -0.032 * side, -0.235, 0.028);
      thumb.rotation.z = 0.5 * side;
      el.add(thumb);
      sh.add(el);
      S.add(sh);
      return { sh: sh, el: el };
    }
    var armR = arm(-1), armL = arm(1);

    /* Watch on his left wrist + phone in his left hand */
    var watch = M(new THREE.TorusGeometry(0.047, 0.013, 8, 20), DARK, 0, -0.245, 0);
    watch.rotation.x = Math.PI / 2;
    armL.el.add(watch);
    var phone = M(new THREE.BoxGeometry(0.075, 0.152, 0.011), PHONE, 0, -0.315, 0.045);
    phone.rotation.x = -0.35;
    armL.el.add(phone);
    var phoneDot = M(new THREE.CylinderGeometry(0.011, 0.011, 0.004, 10), GOLD, -0.02, -0.265, 0.052);
    phoneDot.rotation.x = Math.PI / 2 - 0.35;
    armL.el.add(phoneDot);

    /* Head */
    var head = new THREE.Group();
    head.position.set(0, 1.615, 0);
    S.add(head);
    var skull = M(new THREE.SphereGeometry(0.165, 28, 22), SKIN, 0, 0, 0);
    skull.scale.set(0.94, 1.04, 0.97);
    head.add(skull);
    var hair = M(new THREE.SphereGeometry(0.17, 28, 22), HAIR, 0, 0.058, -0.02);
    hair.scale.set(0.97, 0.84, 0.99);
    head.add(hair);
    var beard = M(new THREE.SphereGeometry(0.158, 24, 18), BEARD, 0, -0.088, 0.006);
    beard.scale.set(0.98, 0.72, 0.98);
    head.add(beard);
    var nose = M(new THREE.SphereGeometry(0.021, 12, 10), SKIN_D, 0, -0.012, 0.156);
    nose.scale.set(1, 0.85, 0.75);
    head.add(nose);
    var eyeGeo = new THREE.SphereGeometry(0.02, 12, 10);
    var eyeL = M(eyeGeo, EYE, -0.06, 0.02, 0.146);
    var eyeR = M(eyeGeo, EYE, 0.06, 0.02, 0.146);
    head.add(eyeL); head.add(eyeR);
    var glintGeo = new THREE.SphereGeometry(0.0055, 8, 6);
    var glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    var glintL = new THREE.Mesh(glintGeo, glintMat); glintL.position.set(-0.066, 0.027, 0.162);
    var glintR = new THREE.Mesh(glintGeo, glintMat); glintR.position.set(0.054, 0.027, 0.162);
    head.add(glintL); head.add(glintR);
    var browGeo = new THREE.BoxGeometry(0.058, 0.011, 0.012);
    var browL = M(browGeo, HAIR, -0.062, 0.064, 0.148); browL.rotation.z = 0.1;
    var browR = M(browGeo, HAIR, 0.062, 0.064, 0.148); browR.rotation.z = -0.1;
    head.add(browL); head.add(browR);
    var earGeo = new THREE.SphereGeometry(0.03, 10, 8);
    var earL = M(earGeo, SKIN, -0.152, -0.005, 0); earL.scale.set(0.5, 1, 0.8);
    var earR = M(earGeo, SKIN, 0.152, -0.005, 0); earR.scale.set(0.5, 1, 0.8);
    head.add(earL); head.add(earR);
    /* Mouth — a short relaxed smile line on the skin above the beard */
    var mouth = M(new THREE.CapsuleGeometry(0.006, 0.03, 3, 8), mat(0x2a1a12, 0.7), 0, -0.042, 0.16);
    mouth.rotation.z = Math.PI / 2;
    head.add(mouth);
    /* Headphones — his signature */
    var band = new THREE.Mesh(new THREE.TorusGeometry(0.182, 0.021, 10, 32, Math.PI), DARK);
    band.position.set(0, 0.03, 0);
    band.castShadow = true;
    head.add(band);
    [-1, 1].forEach(function (s) {
      var cup = M(new THREE.CylinderGeometry(0.064, 0.064, 0.042, 20), DARK, 0.176 * s, -0.002, 0);
      cup.rotation.z = Math.PI / 2;
      head.add(cup);
      var ringM = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.005, 8, 28), GOLD);
      ringM.position.set(0.2 * s, -0.002, 0);
      ringM.rotation.y = Math.PI / 2;
      head.add(ringM);
    });

    /* ---------- Poses ---------- */
    /* keys: shRx shRy shRz elRx | shLx shLy shLz elLx | headX headY | bodyY rotY */
    var POSES = {
      top:            { shRz: -2.0, shRx: 0, elRx: -0.15, shLz: 0.1, elLx: -0.15, wave: 1 },
      about:          { shRz: -1.32, shRx: -0.1, elRx: -0.06, shLz: 0.12, elLx: -0.2, rotY: 0.14 },
      experience:     { shRz: -0.68, elRx: -0.3, shLz: 0.68, elLx: -0.3 },
      skills:         { shRz: -0.68, elRx: -0.3, shLz: 0.68, elLx: -0.3, rotY: -0.1 },
      certifications: { shRz: -0.85, elRx: -1.95, shLz: 0.14, elLx: -0.2 },
      education:      { shRz: -1.12, elRx: -0.18, shLz: 1.12, elLx: -0.18 },
      dojo:           { shRz: -2.62, elRx: -0.3, shLz: 0.16, elLx: -0.25, pump: 1 },
      path:           { shRz: -0.12, shRx: -1.32, elRx: -0.05, shLz: 0.12, elLx: -0.2, rotY: -0.08 },
      contact:        { shRz: -1.95, elRx: -0.2, shLz: 0.3, elLx: -2.3, headZ: 0.14, wave: 1 }
    };
    var DEFAULTS = { shRx: 0, shRy: 0, shRz: -0.08, elRx: -0.15, shLx: 0, shLy: 0, shLz: 0.08, elLx: -0.15, headX: 0, headY: 0, headZ: 0, rotY: 0 };
    var cur = Object.assign({}, DEFAULTS);
    var target = Object.assign({}, DEFAULTS, POSES.top);
    var waveOn = true, pumpOn = false;
    var hopT = -1, spinT = -1;

    window.__s3dSetPose = function (id) {
      var p = POSES[id] || POSES.top;
      target = Object.assign({}, DEFAULTS, p);
      waveOn = !!p.wave; pumpOn = !!p.pump;
      if (hopT < 0) hopT = 0; /* little hop when he moves to a new section */
    };

    /* Pointer tracking — his head follows your cursor */
    var lookX = 0, lookY = 0, lookTX = 0, lookTY = 0;
    window.addEventListener('pointermove', function (e) {
      lookTX = (e.clientX / window.innerWidth - 0.5) * 0.65;
      lookTY = (e.clientY / window.innerHeight - 0.5) * 0.38;
    }, { passive: true });

    /* Scroll lean */
    var lastScroll = window.scrollY, lean = 0;
    window.addEventListener('scroll', function () {
      var dy = window.scrollY - lastScroll;
      lastScroll = window.scrollY;
      lean += Math.max(-0.14, Math.min(0.14, dy * 0.0016));
    }, { passive: true });

    /* Click him → spin + quip */
    var quipIdx = 0;
    function poke() {
      if (spinT < 0) spinT = 0;
      quipUntil = Date.now() + 3400;
      setBubble(QUIPS[quipIdx % QUIPS.length]);
      quipIdx++;
      setTimeout(function () { showSectionLine(currentSection); }, 3450);
    }
    if (hit) hit.addEventListener('click', poke);

    /* Blink timer */
    var blinkT = 0, nextBlink = 1800 + Math.random() * 2200;

    function resize() {
      var w = wrap.clientWidth, h = wrap.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.position.z = camera.aspect < 0.8 ? 5.4 : 4.35;
      camera.updateProjectionMatrix();
    }
    new ResizeObserver(resize).observe(wrap);
    resize();

    var clock = new THREE.Clock();
    var visible = true;
    document.addEventListener('visibilitychange', function () { visible = !document.hidden; });

    function damp(c, t, lambda, dt) { return c + (t - c) * (1 - Math.exp(-lambda * dt)); }

    function animate() {
      requestAnimationFrame(animate);
      if (!visible) return;
      var dt = Math.min(clock.getDelta(), 0.05);
      var t = clock.elapsedTime;

      ['shRx', 'shRy', 'shRz', 'elRx', 'shLx', 'shLy', 'shLz', 'elLx', 'headX', 'headY', 'headZ', 'rotY'].forEach(function (k) {
        cur[k] = damp(cur[k], target[k] || 0, 7, dt);
      });

      /* Breathing + idle sway */
      var breath = Math.sin(t * 1.7) * 0.006;
      torso.scale.y = 1 + breath;
      var sway = Math.sin(t * 0.9) * 0.012;

      /* Hop on section change */
      var hopY = 0;
      if (hopT >= 0) {
        hopT += dt / 0.45;
        if (hopT >= 1) hopT = -1;
        else hopY = Math.sin(hopT * Math.PI) * 0.085;
      }

      /* Spin (click easter egg) */
      var spin = 0;
      if (spinT >= 0) {
        spinT += dt / 0.85;
        if (spinT >= 1) spinT = -1;
        else spin = Math.sin(spinT * Math.PI) * Math.PI * 2 * (1 - spinT * 0.25);
      }

      S.position.y = hopY + Math.sin(t * 1.7) * 0.006;
      S.rotation.y = cur.rotY + sway + spin;
      S.rotation.x = lean;
      lean = damp(lean, 0, 4, dt);

      /* Arms — waving sways the whole raised arm; the elbow keeps a soft bend */
      var waveSway = waveOn ? Math.sin(t * 6.2) * 0.13 : 0;
      armR.sh.rotation.set(cur.shRx, cur.shRy, cur.shRz + waveSway);
      armR.el.rotation.set(cur.elRx, 0, waveOn ? -0.28 : 0);
      armL.sh.rotation.set(cur.shLx, cur.shLy, cur.shLz);
      armL.el.rotation.set(cur.elLx, 0, 0);
      if (pumpOn) {
        var p = Math.abs(Math.sin(t * 3.4)) * 0.16;
        armR.sh.rotation.z = cur.shRz - p;
        S.position.y += p * 0.12;
      }

      /* Head: pose + cursor tracking + blink */
      lookX = damp(lookX, lookTX, 5, dt);
      lookY = damp(lookY, lookTY, 5, dt);
      head.rotation.y = cur.headY + lookX + sway * 1.6;
      head.rotation.x = cur.headX + lookY;
      head.rotation.z = cur.headZ + Math.sin(t * 0.7) * 0.008;
      blinkT += dt * 1000;
      var bl = 1;
      if (blinkT > nextBlink) {
        var ph = (blinkT - nextBlink) / 150;
        if (ph >= 1) { blinkT = 0; nextBlink = 2000 + Math.random() * 2600; }
        else bl = 1 - Math.sin(ph * Math.PI) * 0.92;
      }
      eyeL.scale.y = bl; eyeR.scale.y = bl;

      dust.rotation.y = t * 0.05;
      ring.rotation.z = t * 0.15;

      renderer.render(scene, camera);
    }
    animate();
    window.__s3dSetPose(currentSection);
  }
})();
