(function () {
  var back = document.getElementById("ax-back");
  var front = document.getElementById("ax-front");
  if (!back || !front) return;
  var bctx = back.getContext("2d");
  var fctx = front.getContext("2d");
  if (!bctx || !fctx) return;

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var pointer = { x: window.innerWidth * 0.62, y: window.innerHeight * 0.42, down: false };
  var hunter = { x: pointer.x - 80, y: pointer.y + 40, angle: 0, gait: 0, trail: [] };
  var crawler = { t: 0 };
  var drop = 0;
  var anchor = null;
  var orbs = [];
  var running = true;

  var hunterImg = new Image();
  var hangerImg = new Image();
  hunterImg.src = window.AX_HUNTER;
  hangerImg.src = window.AX_HANGER;

  function buildOrb(cx, cy, r, count) {
    var spokes = [];
    for (var i = 0; i < count; i++) {
      spokes.push({
        a: (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.22,
        len: r * (0.58 + Math.random() * 0.42),
        phase: Math.random() * Math.PI * 2,
      });
    }
    return { cx: cx, cy: cy, r: r, spokes: spokes };
  }

  function tipOf(orb, spoke, time) {
    var sway = Math.sin(time * 0.55 + spoke.phase) * Math.min(6, orb.r * 0.012);
    var x = orb.cx + Math.cos(spoke.a) * spoke.len;
    var y = orb.cy + Math.sin(spoke.a) * spoke.len;
    x += Math.cos(spoke.a + Math.PI / 2) * sway;
    y += Math.sin(spoke.a + Math.PI / 2) * sway * 0.45 + Math.max(0, Math.sin(spoke.a)) * 3;
    var dx = pointer.x - x;
    var dy = pointer.y - y;
    var dist = Math.hypot(dx, dy) || 1;
    var pull = Math.max(0, 1 - dist / 340) * (28 + Math.sin(time + spoke.phase) * 4);
    return { x: x + (dx / dist) * pull, y: y + (dy / dist) * pull };
  }

  function fit(canvas, ctx) {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function layout() {
    fit(back, bctx);
    fit(front, fctx);
    var w = window.innerWidth;
    var h = window.innerHeight;
    var span = Math.min(w, h);
    orbs = [
      buildOrb(w * -0.02, h * 0.08, span * 0.34, 16),
      buildOrb(w * 1.02, h * 0.06, span * 0.32, 15),
      buildOrb(w * -0.04, h * 0.98, span * 0.3, 14),
      buildOrb(w * 1.04, h * 0.94, span * 0.28, 14),
      buildOrb(w * 0.5, h * -0.06, span * 0.22, 12),
      buildOrb(w * 0.78, h * 1.05, span * 0.2, 12),
      buildOrb(w * -0.08, h * 0.5, span * 0.2, 12),
      buildOrb(w * 1.08, h * 0.48, span * 0.22, 12),
      buildOrb(w * 0.22, h * -0.04, span * 0.16, 11),
      buildOrb(w * 0.82, h * -0.02, span * 0.16, 11),
      buildOrb(w * 0.28, h * 1.04, span * 0.16, 11),
      buildOrb(w * 0.55, h * 1.06, span * 0.18, 12),
      buildOrb(w * 0.42, h * 0.38, span * 0.3, 14),
      buildOrb(w * 0.62, h * 0.58, span * 0.28, 13),
      buildOrb(w * 0.5, h * 0.78, span * 0.24, 12),
    ];
  }

  function drawOrb(ctx, orb, time) {
    var tips = orb.spokes.map(function (spoke) { return tipOf(orb, spoke, time); });
    var n = tips.length;
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (var i = 0; i < n; i++) {
      var tip = tips[i];
      var near = Math.hypot(pointer.x - tip.x, pointer.y - tip.y);
      ctx.beginPath();
      ctx.moveTo(orb.cx, orb.cy);
      ctx.quadraticCurveTo(
        (orb.cx + tip.x) / 2 + Math.sin(time + orb.spokes[i].phase) * 4,
        (orb.cy + tip.y) / 2 + 6,
        tip.x,
        tip.y
      );
      ctx.strokeStyle = near < 140 ? "rgba(255, 180, 180, 0.85)" : "rgba(255, 236, 228, 0.5)";
      ctx.lineWidth = near < 140 ? 1.15 : 0.65;
      ctx.stroke();
    }
    var rings = 8;
    for (var ring = 1; ring <= rings; ring++) {
      var f = 0.14 + Math.pow(ring / rings, 1.15) * 0.8;
      ctx.beginPath();
      for (var k = 0; k <= n; k++) {
        var a = tips[k % n];
        var b = tips[(k + 1) % n];
        var wobble = 1 + Math.sin(time * 0.7 + k * 0.4 + ring) * 0.035;
        var x = orb.cx + (a.x - orb.cx) * f * wobble;
        var y = orb.cy + (a.y - orb.cy) * f * wobble + f * 3;
        var x2 = orb.cx + (b.x - orb.cx) * f;
        var y2 = orb.cy + (b.y - orb.cy) * f + f * 3;
        if (k === 0) ctx.moveTo(x, y);
        else ctx.quadraticCurveTo((x + x2) / 2, (y + y2) / 2 + 3 * f, x2, y2);
      }
      ctx.strokeStyle = "rgba(255, 232, 224, " + (0.22 + f * 0.4) + ")";
      ctx.lineWidth = 0.55;
      ctx.stroke();
    }
    ctx.fillStyle = "rgba(255, 248, 242, 0.9)";
    for (var d = 0; d < n; d += 2) {
      var dew = tips[d];
      var ff = 0.28 + ((d * 2) % 5) * 0.12;
      ctx.beginPath();
      ctx.arc(orb.cx + (dew.x - orb.cx) * ff, orb.cy + (dew.y - orb.cy) * ff, ff > 0.6 ? 1.3 : 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawSpider(ctx, img, x, y, size, angle, gait, moving) {
    if (!img.complete || !img.naturalWidth) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    if (img !== hunterImg) {
      ctx.globalCompositeOperation = "screen";
      ctx.drawImage(img, -size / 2, -size / 2, size, size);
      ctx.restore();
      return;
    }
    var legs = [-162, -128, -52, -18, 30, 56, 124, 148];
    var swingBy = moving ? 0.28 : 0.05;
    for (var i = 0; i < legs.length; i++) {
      var base = (legs[i] * Math.PI) / 180;
      var cycle = gait + (i % 2) * Math.PI;
      var turn = ((cycle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      var unit = turn / (Math.PI * 2);
      var stride = unit < 0.45 ? unit / 0.45 : unit < 0.62 ? 1 : 1 - (unit - 0.62) / 0.38;
      var swing = (Math.max(0, Math.min(1, stride)) * 2 - 1) * swingBy;
      ctx.save();
      ctx.rotate(base + swing);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, size * 0.78, -0.17, 0.17);
      ctx.closePath();
      ctx.clip();
      ctx.rotate(-base);
      ctx.globalCompositeOperation = "screen";
      ctx.drawImage(img, -size / 2, -size / 2, size, size);
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.2, 0, Math.PI * 2);
    ctx.clip();
    ctx.globalCompositeOperation = "screen";
    ctx.drawImage(img, -size / 2, -size / 2, size, size);
    ctx.restore();
  }

  function frame(now) {
    if (!running) return;
    var time = reduced ? 0 : now / 1000;
    var w = window.innerWidth;
    var h = window.innerHeight;
    bctx.clearRect(0, 0, w, h);
    fctx.clearRect(0, 0, w, h);

    function bridge(a, b) {
      bctx.beginPath();
      bctx.moveTo(a.x, a.y);
      bctx.quadraticCurveTo((a.x + b.x) / 2, (a.y + b.y) / 2 + 36, b.x, b.y);
      bctx.strokeStyle = "rgba(255, 228, 228, 0.45)";
      bctx.lineWidth = 0.8;
      bctx.stroke();
    }
    function edge(from, to) {
      var ang = Math.atan2(to.cy - from.cy, to.cx - from.cx);
      return { x: from.cx + Math.cos(ang) * from.r * 0.82, y: from.cy + Math.sin(ang) * from.r * 0.82 };
    }
    var pairs = [[0, 4], [1, 4], [0, 6], [1, 7], [2, 6], [3, 7], [2, 5], [3, 5], [8, 4], [9, 4], [10, 5], [11, 5]];
    for (var p = 0; p < pairs.length; p++) {
      var a = orbs[pairs[p][0]];
      var b = orbs[pairs[p][1]];
      if (!a || !b) continue;
      bridge(edge(a, b), edge(b, a));
    }
    for (var o = 0; o < orbs.length; o++) drawOrb(bctx, orbs[o], time);

    if (!reduced) {
      var dx = pointer.x + 36 - hunter.x;
      var dy = pointer.y + 42 - hunter.y;
      var dist = Math.hypot(dx, dy) || 1;
      var speed = Math.min(dist * 0.16, pointer.down ? 18 : 8);
      hunter.x += (dx / dist) * speed;
      hunter.y += (dy / dist) * speed;
      var target = Math.atan2(dy, dx) + Math.PI / 2;
      var delta = target - hunter.angle;
      while (delta > Math.PI) delta -= Math.PI * 2;
      while (delta < -Math.PI) delta += Math.PI * 2;
      hunter.angle += delta * 0.18;
      var steppingNow = dist > 1.5;
      hunter.gait += steppingNow ? Math.max(0.22, Math.min(speed, 6) * 0.07) : 0.012;
      if (steppingNow) {
        hunter.trail.push({ x: hunter.x, y: hunter.y });
        if (hunter.trail.length > 28) hunter.trail.shift();
      }
    }

    fctx.strokeStyle = "rgba(236, 228, 214, 0.55)";
    fctx.lineWidth = 0.8;
    fctx.beginPath();
    hunter.trail.forEach(function (point, i) {
      if (i === 0) fctx.moveTo(point.x, point.y);
      else fctx.lineTo(point.x, point.y);
    });
    fctx.lineTo(hunter.x, hunter.y);
    fctx.stroke();

    if (anchor && anchor.life > 0) {
      fctx.strokeStyle = "rgba(255, 244, 236, 0.8)";
      fctx.beginPath();
      fctx.moveTo(hunter.x, hunter.y);
      fctx.lineTo(anchor.x, anchor.y);
      fctx.stroke();
      anchor.life -= 1;
    }

    var stepping = Math.hypot(pointer.x + 36 - hunter.x, pointer.y + 42 - hunter.y) > 1.5;
    var bob = reduced ? 0 : Math.sin(hunter.gait) * (stepping ? 2 : 0.6);
    drawSpider(fctx, hunterImg, hunter.x, hunter.y + bob, 132, hunter.angle, hunter.gait, stepping && !reduced);

    var hangX = w * 0.78;
    var near = Math.hypot(pointer.x - hangX, pointer.y - 160);
    var targetDrop = near < 160 ? 280 : 120 + Math.sin(time * 0.8) * 18;
    drop += (targetDrop - drop) * (reduced ? 1 : 0.04);
    var sway = reduced ? 0 : Math.sin(time * 1.3) * 16;
    fctx.strokeStyle = "rgba(244, 236, 224, 0.7)";
    fctx.lineWidth = 0.9;
    fctx.beginPath();
    fctx.moveTo(hangX, 0);
    fctx.quadraticCurveTo(hangX + sway * 0.4, drop * 0.45, hangX + sway, drop);
    fctx.stroke();
    drawSpider(fctx, hangerImg, hangX + sway, drop + 36, 112, sway * 0.012, time * 2.2, false);

    crawler.t += reduced ? 0 : 0.0035;
    var corner = orbs[0];
    if (corner) {
      var ang = crawler.t * Math.PI * 2;
      var rad = corner.r * (0.42 + Math.sin(crawler.t * Math.PI * 2) * 0.12);
      drawSpider(fctx, hunterImg, corner.cx + Math.cos(ang) * rad, corner.cy + Math.sin(ang) * rad * 0.72, 72, ang + Math.PI / 2, crawler.t * 48, !reduced);
    }
    requestAnimationFrame(frame);
  }

  function onMove(event) {
    pointer.x = event.clientX;
    pointer.y = event.clientY;
  }
  function onDown(event) {
    var target = event.target;
    if (target && target.closest && target.closest("a, button, input, textarea, select, [role='dialog']")) return;
    pointer.down = true;
    anchor = { x: event.clientX, y: event.clientY, life: 70 };
  }
  layout();
  window.addEventListener("resize", layout);
  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerdown", onDown);
  window.addEventListener("pointerup", function () { pointer.down = false; });
  requestAnimationFrame(frame);
})();
