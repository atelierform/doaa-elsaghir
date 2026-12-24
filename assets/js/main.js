/* Doaa Elsaghir — interactions */
(function () {
  'use strict';

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- reveal on scroll ---------- */
  var reveals = document.querySelectorAll('.reveal, .hero-h1');
  if (!reduce && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add('is-in');
          io.unobserve(e.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ---------- header + sticky cta + spine ---------- */
  var hdr = document.getElementById('hdr');
  var sticky = document.getElementById('stickyCta');
  var spine = document.querySelector('.line-fg');
  var hero = document.querySelector('.hero');
  var paraEls = [].slice.call(document.querySelectorAll('[data-parallax]'));
  var ticking = false;

  function onScroll() {
    var y = window.pageYOffset || document.documentElement.scrollTop;
    if (hdr) hdr.classList.toggle('is-scrolled', y > 12);
    if (sticky && hero) {
      var trigger = hero.offsetHeight * 0.75;
      sticky.classList.toggle('is-on', y > trigger);
    }
    if (spine) {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      var p = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
      spine.style.strokeDashoffset = String(1000 - p * 1000);
    }
    if (!reduce && paraEls.length) {
      var vh = window.innerHeight;
      var glOn = document.documentElement.classList.contains('gl-on');
      paraEls.forEach(function (el) {
        if (glOn && el.classList.contains('hero-frame')) { el.style.transform = 'none'; return; }
        var r = el.getBoundingClientRect();
        var f = parseFloat(el.getAttribute('data-parallax')) || 0;
        var off = (r.top + r.height / 2 - vh / 2) * f;
        el.style.transform = 'translate3d(0,' + off.toFixed(1) + 'px,0)';
      });
    }
    ticking = false;
  }
  function requestScroll() {
    if (!ticking) { ticking = true; window.requestAnimationFrame(onScroll); }
  }
  window.addEventListener('scroll', requestScroll, { passive: true });
  window.addEventListener('resize', requestScroll);
  onScroll();

  /* ---------- gallery lightbox ---------- */
  var works = [
    { img: 'assets/img/work-01-900.webp', cap: 'تابلوه بزهور بيضا وذهبي', url: 'https://www.tiktok.com/@doaaelsaghir/video/7673114613239598357' },
    { img: 'assets/img/work-02-720.webp', cap: 'زهور على بانل بيج طويل', url: 'https://www.tiktok.com/@doaaelsaghir/video/7665333915648937237' },
    { img: 'assets/img/work-03-900.webp', cap: 'بورتريه بتاج زهور', url: 'https://www.tiktok.com/@doaaelsaghir/video/7557817083313114376' },
    { img: 'assets/img/work-04-720.webp', cap: 'تجريد بالأسود والأبيض', url: 'https://www.tiktok.com/@doaaelsaghir/video/7639095864014703892' },
    { img: 'assets/img/work-05-900.webp', cap: 'تجريد بألوان التراب', url: 'https://www.tiktok.com/@doaaelsaghir/video/7706960000400248085' },
    { img: 'assets/img/work-06-720.webp', cap: 'موجة كريمي', url: 'https://www.tiktok.com/@doaaelsaghir/video/7677260282275695893' },
    { img: 'assets/img/work-07-720.webp', cap: 'وردة بالفحم', url: 'https://www.tiktok.com/@doaaelsaghir/video/7674992371750259989' },
    { img: 'assets/img/work-08-720.webp', cap: 'بورتريه بالرمادي', url: 'https://www.tiktok.com/@doaaelsaghir/video/7680199345186016532' },
    { img: 'assets/img/work-09-720.webp', cap: 'قطعة كبيرة في مكان', url: 'https://www.tiktok.com/@doaaelsaghir/video/7688455493567778068' }
  ];

  var lb = document.getElementById('lb');
  var lbImg = document.getElementById('lbImg');
  var lbCap = document.getElementById('lbCap');
  var lbLink = document.getElementById('lbLink');
  var cur = 0;

  function openLb(i) {
    cur = (i + works.length) % works.length;
    var w = works[cur];
    lbImg.src = w.img;
    lbImg.alt = w.cap;
    lbCap.textContent = w.cap;
    lbLink.href = w.url;
    if (typeof lb.showModal === 'function') { lb.showModal(); } else { lb.setAttribute('open', ''); }
    document.body.style.overflow = 'hidden';
  }
  function closeLb() {
    if (typeof lb.close === 'function') { lb.close(); } else { lb.removeAttribute('open'); }
    document.body.style.overflow = '';
  }

  document.querySelectorAll('.card').forEach(function (card) {
    card.addEventListener('click', function () { openLb(parseInt(card.getAttribute('data-i'), 10)); });
  });
  document.getElementById('lbClose').addEventListener('click', closeLb);
  document.getElementById('lbPrev').addEventListener('click', function () { openLb(cur - 1); });
  document.getElementById('lbNext').addEventListener('click', function () { openLb(cur + 1); });
  lb.addEventListener('click', function (e) { if (e.target === lb) closeLb(); });
  document.addEventListener('keydown', function (e) {
    if (!lb.open) return;
    if (e.key === 'Escape') closeLb();
    if (e.key === 'ArrowLeft') openLb(cur + 1);
    if (e.key === 'ArrowRight') openLb(cur - 1);
  });

  var touchX = null;
  lb.addEventListener('touchstart', function (e) { touchX = e.changedTouches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', function (e) {
    if (touchX === null) return;
    var dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 50) { openLb(dx > 0 ? cur + 1 : cur - 1); }
    touchX = null;
  }, { passive: true });

  /* ---------- composer ---------- */
  var WA = '201208663543';
  var sizes = {
    '100x70': { w: 100, h: 70, pw: 25, ph: 23.3 },
    '120x80': { w: 120, h: 80, pw: 30, ph: 26.7 },
    '200x100': { w: 200, h: 100, pw: 50, ph: 33.3 }
  };
  var walls = { sand: 'بيج', white: 'أوف وايت', stone: 'حجري' };
  var pals = {
    ivory: { name: 'زهور بيضا وذهبي', img: 'assets/img/work-01-900.webp' },
    ink: { name: 'تجريد أبيض وأسود', img: 'assets/img/work-04-720.webp' },
    clay: { name: 'زهور على بانل بيج', img: 'assets/img/work-02-720.webp' }
  };
  var state = { size: '120x80', wall: 'sand', pal: 'ivory', light: 0.45 };
  var WALL_HEX = { sand: 0xd8c8b0, white: 0xe9e4da, stone: 0xb5afa4 };

  var piece = document.getElementById('piece');
  var wallEl = document.getElementById('wall');
  var stageTag = document.getElementById('stageTag');
  var summary = document.getElementById('summary');
  var waSend = document.getElementById('waSend');

  /* push the current choice into the 3D studio when it is running */
  function apply3D() {
    if (!window.Site3D) return;
    var sz = sizes[state.size];
    window.Site3D.setSize(sz.w, sz.h);
    window.Site3D.setPalette(state.pal);
    window.Site3D.setWall(WALL_HEX[state.wall]);
    window.Site3D.setLight(state.light);
  }

  function chipGroup(attr, onPick) {
    document.querySelectorAll('.chip[' + attr + ']').forEach(function (btn) {
      btn.addEventListener('click', function () {
        document.querySelectorAll('.chip[' + attr + ']').forEach(function (b) {
          b.setAttribute('aria-checked', 'false');
        });
        btn.setAttribute('aria-checked', 'true');
        onPick(btn.getAttribute(attr));
      });
    });
  }

  function render() {
    var s = sizes[state.size];
    var p = pals[state.pal];
    piece.style.setProperty('--pw', s.pw + '%');
    piece.style.setProperty('--ph', s.ph + '%');
    /* the custom property is consumed in the stylesheet, so the URL resolves
       against assets/css/ — point it at ../img/ */
    piece.style.setProperty('--art', 'url("../img/' + p.img.split('/').pop() + '")');
    wallEl.setAttribute('data-wall', state.wall);
    var dims = '<bdi class="num">' + s.w + ' × ' + s.h + '</bdi>';
    stageTag.innerHTML = dims + ' سم';
    summary.innerHTML = 'مقاس ' + dims + ' سم · حيطة ' + walls[state.wall] + ' · العمل: ' + p.name;

    apply3D();

    var msg = 'أهلاً دعاء، شفت الموقع وحبيت أعمل تابلوه مقاس ' + s.w + 'x' + s.h +
      ' سم، زي عمل ' + p.name + '، والحيطة لونها ' + walls[state.wall] + '. ممكن نبدأ؟';
    waSend.href = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(msg);
  }

  var lightRange = document.getElementById('lightRange');
  if (lightRange) {
    lightRange.addEventListener('input', function () {
      state.light = Number(lightRange.value) / 100;
      if (window.Site3D) window.Site3D.setLight(state.light);
    });
  }

  if (piece) {
    chipGroup('data-size', function (v) { state.size = v; render(); });
    chipGroup('data-wall', function (v) { state.wall = v; render(); });
    chipGroup('data-pal', function (v) { state.pal = v; render(); });
    render();
    if (window.Site3D) window.Site3D.setLight(state.light);
  }

  /* ---------- magnetic cursor + frame tilt ---------- */
  var fine = window.matchMedia('(pointer:fine)').matches;
  var cur = document.getElementById('cursor');
  if (fine && cur && !reduce) {
    document.documentElement.classList.add('has-cursor');
    var cx = window.innerWidth / 2, cy = window.innerHeight / 2, tx = cx, ty = cy, cOn = false;
    window.addEventListener('pointermove', function (e) {
      tx = e.clientX; ty = e.clientY;
      if (!cOn) { cOn = true; cur.classList.add('is-on'); cx = tx; cy = ty; }
      var hot = e.target.closest('a, button, .card, .wcard, input[type=range], .chip');
      cur.classList.toggle('is-hot', !!hot);
    }, { passive: true });
    window.addEventListener('pointerleave', function () { cur.classList.remove('is-on'); cOn = false; });
    (function loop() {
      requestAnimationFrame(loop);
      cx += (tx - cx) * 0.18;
      cy += (ty - cy) * 0.18;
      cur.style.transform = 'translate3d(' + cx + 'px,' + cy + 'px,0)';
    })();
  }

  if (fine && !reduce) {
    document.querySelectorAll('.card, .wcard').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        el.style.transform = 'perspective(900px) rotateX(' + (-py * 7).toFixed(2) + 'deg) rotateY(' + (px * 9).toFixed(2) + 'deg) translateZ(0)';
      });
      el.addEventListener('pointerleave', function () {
        el.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg)';
      });
    });
  }

  /* ---------- 3D: fetched after the first paint, never blocking it ---------- */
  var started3D = false;
  function start3D() {
    if (started3D) return;
    started3D = true;
    var t = document.createElement('script');
    t.src = 'assets/js/vendor/three.min.js';
    t.async = false;
    t.onload = function () {
      var sc = document.createElement('script');
      sc.src = 'assets/js/scene3d.js';
      sc.async = false;
      sc.onload = function () { apply3D(); };
      sc.onerror = function () { document.documentElement.classList.add('no-gl'); };
      document.head.appendChild(sc);
    };
    t.onerror = function () { document.documentElement.classList.add('no-gl'); };
    document.head.appendChild(t);
  }
  function whenIdle() {
    if ('requestIdleCallback' in window) requestIdleCallback(start3D, { timeout: 1500 });
    else setTimeout(start3D, 300);
  }
  if (document.readyState === 'complete') whenIdle();
  else window.addEventListener('load', function () {
    requestAnimationFrame(function () { requestAnimationFrame(whenIdle); });
  });
})();
