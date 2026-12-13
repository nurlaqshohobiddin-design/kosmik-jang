(function () {
  var cv = document.getElementById('c'), ctx = cv.getContext('2d');
  var W = 0, H = 0, DPR = 1;
  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    var r = cv.getBoundingClientRect(); W = r.width; H = r.height;
    cv.width = W * DPR; cv.height = H * DPR; ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  window.addEventListener('resize', resize); resize();

  var best = 0;
  try { best = parseInt(localStorage.getItem('kj_best') || '0', 10) || 0; } catch (e) { }

  var state = 'menu', ship, bullets, enemies, parts, items, stars = [], score, lives, level, power, shield, inv, fireT, spawnT, shake, t = 0;
  for (var i = 0; i < 70; i++)stars.push({ x: Math.random(), y: Math.random(), s: Math.random() * 1.8 + .4 });

  function reset() {
    ship = { x: W / 2, y: H * .8, r: 16 };
    bullets = []; enemies = []; parts = []; items = [];
    score = 0; lives = 3; level = 1; power = 1; shield = 0; inv = 0; fireT = 0; spawnT = 0; shake = 0;
  }
  reset();

  function boom(x, y, col, n) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * 6.283, v = 40 + Math.random() * 180;
      parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: .5 + Math.random() * .5, c: col });
    }
  }
  function spawn() {
    var r = Math.random(), e;
    var x = 30 + Math.random() * (W - 60);
    if (level > 2 && r < .18) e = { t: 2, hp: 4, r: 24, vy: 45 + level * 3, c: '#ff9f43', pts: 40 };
    else if (r < .4) e = { t: 1, hp: 1, r: 13, vy: 140 + level * 10, c: '#ff4d8d', pts: 20 };
    else e = { t: 0, hp: 2, r: 18, vy: 70 + level * 8, c: '#b36bff', pts: 10 };
    e.x = x; e.y = -30; e.ph = Math.random() * 6; e.max = e.hp;
    enemies.push(e);
  }
  function hurt() {
    if (inv > 0) return;
    if (shield > 0) { shield = 0; inv = .6; return; }
    lives--; inv = 1.6; shake = .4; power = Math.max(1, power - 1);
    boom(ship.x, ship.y, '#4df3ff', 24);
    if (lives <= 0) {
      state = 'over';
      if (score > best) { best = score; try { localStorage.setItem('kj_best', String(best)); } catch (e) { } }
    }
  }
  function fire() {
    var y = ship.y - ship.r;
    if (power === 1) bullets.push({ x: ship.x, y: y, vx: 0 });
    else if (power === 2) { bullets.push({ x: ship.x - 8, y: y, vx: 0 }); bullets.push({ x: ship.x + 8, y: y, vx: 0 }); }
    else { bullets.push({ x: ship.x, y: y, vx: 0 }); bullets.push({ x: ship.x - 10, y: y, vx: -70 }); bullets.push({ x: ship.x + 10, y: y, vx: 70 }); }
  }
  function hit(a, b, d) { var dx = a.x - b.x, dy = a.y - b.y; return dx * dx + dy * dy < d * d; }

  function update(dt) {
    t += dt;
    for (var i = 0; i < stars.length; i++) { var s = stars[i]; s.y += dt * s.s * .06 * (state === 'play' ? 1 + level * .1 : 1); if (s.y > 1) { s.y = 0; s.x = Math.random(); } }
    if (shake > 0) shake -= dt;
    for (i = parts.length - 1; i >= 0; i--) { var p = parts[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.l -= dt; if (p.l <= 0) parts.splice(i, 1); }
    if (state !== 'play') return;

    level = 1 + Math.floor(score / 300);
    if (inv > 0) inv -= dt;
    if (shield > 0) shield -= dt;
    fireT -= dt;
    if (fireT <= 0) { fire(); fireT = .17; }
    spawnT -= dt;
    if (spawnT <= 0) { spawn(); spawnT = Math.max(.28, .95 - level * .07); }

    for (i = bullets.length - 1; i >= 0; i--) {
      var b = bullets[i]; b.y -= 640 * dt; b.x += b.vx * dt;
      if (b.y < -10) bullets.splice(i, 1);
    }
    for (i = enemies.length - 1; i >= 0; i--) {
      var e = enemies[i];
      e.y += e.vy * dt;
      if (e.t === 1) e.x += Math.sin(t * 4 + e.ph) * 90 * dt;
      if (e.y > H + 40) { enemies.splice(i, 1); continue; }
      var dead = false;
      for (var j = bullets.length - 1; j >= 0; j--) {
        if (hit(e, bullets[j], e.r + 4)) { bullets.splice(j, 1); e.hp--; boom(e.x, e.y, e.c, 2); if (e.hp <= 0) { dead = true; break; } }
      }
      if (dead) {
        score += e.pts; boom(e.x, e.y, e.c, 18); shake = .12;
        if (Math.random() < .1) { var k = Math.random(); items.push({ x: e.x, y: e.y, k: k < .5 ? 'P' : k < .8 ? 'S' : 'H' }); }
        enemies.splice(i, 1); continue;
      }
      if (hit(e, ship, e.r + ship.r - 4)) { boom(e.x, e.y, e.c, 14); enemies.splice(i, 1); hurt(); }
    }
    for (i = items.length - 1; i >= 0; i--) {
      var it = items[i]; it.y += 90 * dt;
      if (it.y > H + 20) { items.splice(i, 1); continue; }
      if (hit(it, ship, ship.r + 14)) {
        if (it.k === 'P') power = Math.min(3, power + 1);
        else if (it.k === 'S') shield = 7;
        else lives = Math.min(5, lives + 1);
        score += 5; items.splice(i, 1);
      }
    }
  }

  function drawShip() {
    if (inv > 0 && Math.floor(t * 14) % 2 === 0 && state === 'play') return;
    ctx.save(); ctx.translate(ship.x, ship.y);
    ctx.shadowColor = '#4df3ff'; ctx.shadowBlur = 14;
    ctx.fillStyle = '#4df3ff';
    ctx.beginPath(); ctx.moveTo(0, -20); ctx.lineTo(15, 16); ctx.lineTo(0, 9); ctx.lineTo(-15, 16); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffb347'; ctx.shadowColor = '#ffb347';
    ctx.beginPath(); ctx.moveTo(-5, 12); ctx.lineTo(0, 14 + Math.random() * 10); ctx.lineTo(5, 12); ctx.fill();
    if (shield > 0) { ctx.strokeStyle = '#7dffb0'; ctx.shadowColor = '#7dffb0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 26, 0, 6.283); ctx.stroke(); }
    ctx.restore();
  }
  function txt(s, x, y, size, col, al, w) {
    ctx.fillStyle = col || '#e8f0ff'; ctx.font = (w || '700') + ' ' + size + 'px system-ui,sans-serif'; ctx.textAlign = al || 'center'; ctx.fillText(s, x, y);
  }
  function draw() {
    ctx.save();
    if (shake > 0) ctx.translate((Math.random() - .5) * 8, (Math.random() - .5) * 8);
    var g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#070b1a'); g.addColorStop(1, '#14123a');
    ctx.fillStyle = g; ctx.fillRect(-10, -10, W + 20, H + 20);
    ctx.fillStyle = '#fff';
    for (var i = 0; i < stars.length; i++) { var s = stars[i]; ctx.globalAlpha = .3 + s.s / 3; ctx.fillRect(s.x * W, s.y * H, s.s, s.s); }
    ctx.globalAlpha = 1;

    ctx.shadowBlur = 10;
    ctx.fillStyle = '#fff7a8'; ctx.shadowColor = '#ffe45e';
    for (i = 0; i < bullets.length; i++) { ctx.fillRect(bullets[i].x - 2, bullets[i].y - 9, 4, 14); }
    for (i = 0; i < enemies.length; i++) {
      var e = enemies[i]; ctx.fillStyle = e.c; ctx.shadowColor = e.c;
      ctx.beginPath();
      if (e.t === 1) { ctx.moveTo(e.x, e.y + e.r); ctx.lineTo(e.x + e.r, e.y - e.r); ctx.lineTo(e.x - e.r, e.y - e.r); }
      else if (e.t === 2) { for (var k = 0; k < 6; k++) { var a = k * 1.047; ctx.lineTo(e.x + Math.cos(a) * e.r, e.y + Math.sin(a) * e.r); } }
      else { ctx.arc(e.x, e.y, e.r, 0, 6.283); }
      ctx.closePath(); ctx.fill();
      if (e.max > 1) { ctx.shadowBlur = 0; ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(e.x - e.r, e.y - e.r - 9, e.r * 2, 3); ctx.fillStyle = '#fff'; ctx.fillRect(e.x - e.r, e.y - e.r - 9, e.r * 2 * e.hp / e.max, 3); ctx.shadowBlur = 10; }
    }
    for (i = 0; i < items.length; i++) {
      var it = items[i], c = it.k === 'P' ? '#ffd84d' : it.k === 'S' ? '#7dffb0' : '#ff6b6b';
      ctx.shadowColor = c; ctx.strokeStyle = c; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(it.x, it.y, 13, 0, 6.283); ctx.stroke();
      ctx.shadowBlur = 0; txt(it.k === 'H' ? '♥' : it.k, it.x, it.y + 5, 14, c); ctx.shadowBlur = 10;
    }
    for (i = 0; i < parts.length; i++) { var p = parts[i]; ctx.globalAlpha = Math.max(0, p.l * 1.6); ctx.fillStyle = p.c; ctx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3); }
    ctx.globalAlpha = 1;
    if (state !== 'menu') drawShip();
    ctx.restore();
    ctx.shadowBlur = 0;

    if (state === 'play') {
      txt('Ball: ' + score, 14, 28, 18, '#e8f0ff', 'left');
      txt('Daraja ' + level, W / 2, 28, 14, '#4df3ff', 'center');
      var h = ''; for (var j = 0; j < lives; j++)h += '♥ ';
      txt(h, W - 14, 28, 18, '#ff6b6b', 'right');
      if (power > 1) txt('Kuch x' + power, 14, 50, 12, '#ffd84d', 'left');
      if (shield > 0) txt('Qalqon ' + Math.ceil(shield) + 's', W - 14, 50, 12, '#7dffb0', 'right');
    } else {
      ctx.fillStyle = 'rgba(7,11,26,.6)'; ctx.fillRect(0, 0, W, H);
      var cy = H * .36;
      ctx.shadowColor = '#4df3ff'; ctx.shadowBlur = 22;
      txt(state === 'menu' ? 'KOSMIK JANG' : 'O‘YIN TUGADI', W / 2, cy, Math.min(44, W / 9), '#4df3ff');
      ctx.shadowBlur = 0;
      if (state === 'over') txt('Ball: ' + score, W / 2, cy + 44, 26);
      txt('Rekord: ' + best, W / 2, cy + (state === 'over' ? 78 : 44), 18, '#ffd84d');
      var pulse = .6 + .4 * Math.sin(t * 5);
      ctx.globalAlpha = pulse; txt(state === 'menu' ? 'Boshlash uchun bosing' : 'Qayta o‘ynash uchun bosing', W / 2, cy + 130, 20); ctx.globalAlpha = 1;
      if (state === 'menu') {
        txt('Barmoqni surib kemani boshqaring', W / 2, cy + 175, 14, '#9fb2d9', 'center', '500');
        txt('Kema o‘zi o‘q otadi. ♥ jon, S qalqon, P kuch', W / 2, cy + 198, 14, '#9fb2d9', 'center', '500');
      }
    }
  }

  var last = performance.now();
  function loop(now) {
    var dt = Math.min(.05, (now - last) / 1000); last = now;
    update(dt); draw(); requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  var dragging = false, lx = 0, ly = 0, lock = 0;
  cv.addEventListener('pointerdown', function (ev) {
    ev.preventDefault();
    if (state !== 'play') {
      if (performance.now() < lock) return;
      reset(); state = 'play';
    }
    dragging = true; lx = ev.clientX; ly = ev.clientY;
    try { cv.setPointerCapture(ev.pointerId); } catch (e) { }
  });
  cv.addEventListener('pointermove', function (ev) {
    if (!dragging || state !== 'play') return;
    ship.x = Math.max(18, Math.min(W - 18, ship.x + (ev.clientX - lx) * 1.25));
    ship.y = Math.max(60, Math.min(H - 24, ship.y + (ev.clientY - ly) * 1.25));
    lx = ev.clientX; ly = ev.clientY;
  });
  function up() { dragging = false; }
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  setInterval(function () { if (state === 'over' && !lock) lock = performance.now() + 600; if (state === 'play') lock = 0; }, 100);
  document.addEventListener('contextmenu', function (e) { e.preventDefault(); });
})();
