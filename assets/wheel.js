/* ===== عجلة الأسماء والنقاط =====
   نفس مكوّن موقع ألعاب لغتي: العجلة + قائمة الطلاب + × جنب كل اسم + النقاط.
   الكود ده نسخة vanilla من المكوّن الأصلي (الموقع هناك React)، بنفس الشكل
   ونفس حسابات الدوران ونفس الألوان، والتنسيق كله من wheel.css المنقول حرفيًا. */
(function () {
  if (window.__nafisWheel) return;
  window.__nafisWheel = true;

  var KEY = 'nafis_students';
  var COLORS = ['#38bdf8', '#a78bfa', '#fde047', '#4ade80', '#fb923c', '#f472b6', '#60a5fa', '#2dd4bf'];
  var R = 150, RIM = 146;

  var W = { names: [], pts: [], sel: -1, rot: 0, spinning: false, winner: null, timer: null };
  window.__nafisWheelState = W;

  function loadStudents() {
    var list = [];
    try { list = JSON.parse(localStorage.getItem(KEY) || '[]') || []; } catch (e) { list = []; }
    if (!Array.isArray(list)) list = [];
    list = list.filter(function (s) { return s && typeof s.name === 'string'; })
               .map(function (s) { return { name: String(s.name), pts: typeof s.pts === 'number' ? s.pts : 0 }; });
    W.names = list.map(function (s) { return s.name; });
    W.pts = list.map(function (s) { return s.pts; });
  }
  function saveStudents() {
    var list = W.names.map(function (n, i) { return { name: n, pts: W.pts[i] || 0 }; });
    try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) {}
  }

  /* ---------- العجلة ---------- */
  function polar(deg, r) {
    var a = deg * Math.PI / 180;
    return [R + r * Math.sin(a), R - r * Math.cos(a)];
  }
  function wheelSvg() {
    var d = W.names.length, i, out = '';
    if (!d) {
      return '<svg viewBox="0 0 300 300" class="sg-wheel"><circle cx="150" cy="150" r="146" fill="#e6ecf7"></circle>' +
        '<circle cx="150" cy="150" r="26" fill="#fff" stroke="#0a2f8f" stroke-width="4"></circle></svg>';
    }
    if (d === 1) {
      out += '<circle cx="150" cy="150" r="146" fill="' + COLORS[0] + '"></circle>';
    } else {
      for (i = 0; i < d; i++) {
        var a0 = 360 * i / d, a1 = 360 * (i + 1) / d;
        var p0 = polar(a0, RIM), p1 = polar(a1, RIM);
        var large = (a1 - a0) > 180 ? 1 : 0;
        out += '<path d="M150 150 L' + p0[0].toFixed(2) + ' ' + p0[1].toFixed(2) +
          ' A146 146 0 ' + large + ' 1 ' + p1[0].toFixed(2) + ' ' + p1[1].toFixed(2) +
          ' Z" fill="' + COLORS[i % COLORS.length] + '" stroke="#fff" stroke-width="2"></path>';
      }
    }
    for (i = 0; i < d; i++) {
      var ang = 360 * (i + 0.5) / d;
      var rr = d > 20 ? 12 : d > 14 ? 14 : d > 8 ? 17 : 22;
      var fs = d > 14 ? 11 : d > 8 ? 13 : 16;
      var nm = W.names[i].length > 13 ? W.names[i].slice(0, 12) + '…' : W.names[i];
      out += '<g transform="rotate(' + (ang - 90) + ' 150 150)">' +
        '<circle cx="280" cy="150" r="' + rr + '" fill="#fff" stroke="#0a2f8f" stroke-width="2"></circle>' +
        '<text x="280" y="150" text-anchor="middle" dominant-baseline="central" font-size="' + (rr + 4) +
        '" font-weight="900" fill="#b45309" style="font-family:Tahoma,Arial,sans-serif;direction:ltr">' + (W.pts[i] || 0) + '</text>' +
        '<text x="' + (280 - rr - 6) + '" y="150" text-anchor="end" dominant-baseline="middle" font-size="' + fs +
        '" font-weight="800" fill="#0a1f55" style="font-family:Tahoma,Arial,sans-serif;direction:ltr">' + esc(nm) + '</text>' +
        '</g>';
    }
    out += '<circle cx="150" cy="150" r="26" fill="#fff" stroke="#0a2f8f" stroke-width="4"></circle>';
    return '<svg viewBox="0 0 300 300" class="sg-wheel" id="nbWheelSvg">' + out + '</svg>';
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  function paintWheel(rebuild) {
    var box = document.getElementById('nbWheelBox');
    if (!box) return;
    if (rebuild === undefined) rebuild = !W.spinning;
    if (rebuild) box.innerHTML = '<div class="sg-wheel-ptr"></div>' + wheelSvg() +
      '<button type="button" class="sg-wheel-go" id="nbWheelGo" aria-label="تدوير العجلة">' +
      (W.spinning ? '…' : 'دوّر') + '</button>';
    var svg = document.getElementById('nbWheelSvg');
    if (svg) {
      if (rebuild) {
        svg.style.transform = 'rotate(' + W.rot + 'deg)';
        svg.style.transition = 'none';
      }
      svg.style.cursor = 'pointer';
      svg.onclick = spin;
    }
    var go = document.getElementById('nbWheelGo');
    if (go) { go.disabled = W.spinning; go.onclick = spin; }
    var btn = document.getElementById('nbWheelSpin');
    if (btn) { btn.disabled = W.spinning; btn.textContent = '🎡 ' + (W.spinning ? 'تدور…' : 'اضغط لتدوير العجلة'); }
  }

  function spin() {
    if (W.spinning || !W.names.length) return;
    var d = W.names.length;
    var pick = Math.floor(Math.random() * d);
    var slice = 360 / d;
    var target = (pick + 0.5) * slice;
    var base = W.rot - (W.rot % 360);
    var jitter = (Math.random() - 0.5) * slice * 0.6;
    W.spinning = true;
    W.pending = pick;
    W.rot = base + 2160 + (360 - target) + jitter;
    var svg = document.getElementById('nbWheelSvg');
    if (svg) {
      svg.style.transition = 'transform 4.2s cubic-bezier(.12,.7,.15,1)';
      // إجبار المتصفح على تثبيت الزاوية الحالية قبل ما نطلق الحركة
      void svg.getBoundingClientRect();
      svg.style.transform = 'rotate(' + W.rot + 'deg)';
      svg.ontransitionend = finish;
    } else { finish(); }
    paintWheel(false);
    var res = document.getElementById('nbWheelRes');
    if (res) { res.innerHTML = ''; res.style.display = 'none'; }
    setTimeout(function () { if (W.spinning) finish(); }, 4300);
  }

  function finish() {
    if (!W.spinning) return;
    W.spinning = false;
    var idx = W.pending;
    if (idx == null || !W.names[idx]) { paintWheel(); return; }
    W.winner = idx;
    W.pts[idx] = (W.pts[idx] || 0) + 1;
    saveStudents();
    paintWheel(true);
    paintChips();
    var res = document.getElementById('nbWheelRes');
    if (res) { res.innerHTML = '🎉 وقع الاختيار على: <b>' + esc(W.names[idx]) + '</b>'; res.style.display = 'block'; }
    var turn = document.getElementById('nbWheelTurn');
    if (turn) turn.textContent = '🎯 دور الطالب: ' + W.names[idx];
    if (window.SFX) { try { SFX.good(); } catch (e) {} }
    else if (window.praise) { try { praise(); } catch (e) {} }
    showWin(idx);
  }

  function showWin(idx) {
    var w = document.getElementById('nbWheelWin');
    if (!w) return;
    var conf = '', i;
    for (i = 0; i < 30; i++) {
      conf += '<span class="sg-conf" style="left:' + (37 * i % 96 + 2) + '%;background:' +
        ['#ffd84d', '#ff8a1f', '#5bc0ff', '#ff5d8f', '#4ade80', '#a78bfa'][i % 6] +
        ';animation-delay:' + (-(i % 7) * 0.4) + 's;animation-duration:' + (2.2 + (i % 4) * 0.5) + 's"></span>';
    }
    ['🎉', '✨', '⭐', '🎊', '✨', '⭐'].forEach(function (e, k) {
      conf += '<span class="sg-spark" style="left:' + (8 + 16 * k) + '%;top:' + (k % 3 * 26 + 8) +
        '%;animation-delay:' + (-0.3 * k) + 's">' + e + '</span>';
    });
    w.innerHTML = '<div class="sg-win-fx" aria-hidden="true">' + conf + '</div>' +
      '<div class="sg-win-card"><div class="sg-win-label">🎉 وقع الاختيار على</div>' +
      '<div class="sg-win-name">' + esc(W.names[idx]) + '</div>' +
      '<div class="sg-turn" style="margin-top:6px">⭐ النقطة اتحسبت: ' + (W.pts[idx] || 0) + '</div></div>';
    w.style.display = 'block';
    clearTimeout(W.timer);
    W.timer = setTimeout(function () { w.style.display = 'none'; w.innerHTML = ''; }, 6500);
  }

  /* ---------- قائمة الطلاب ---------- */
  function paintChips() {
    var box = document.getElementById('nbWheelChips');
    if (!box) return;
    if (!W.names.length) { box.innerHTML = ''; return; }
    box.innerHTML = W.names.map(function (n, i) {
      return '<span class="sg-chip' + (W.sel === i ? ' sg-chip-on' : '') + '">' +
        '<button type="button" class="sg-chip-pick" data-pick="' + i + '" aria-pressed="' + (W.sel === i) + '">' +
        '<span class="sg-nm">' + esc(n) + '</span>' +
        '<b class="sg-pts"><span class="sg-pts-n">' + (W.pts[i] || 0) + '</span><span class="sg-pts-l">⭐ نقطة</span></b>' +
        '</button>' +
        '<button type="button" class="sg-chip-x" data-del="' + i + '" aria-label="حذف ' + esc(n) + '">✕</button>' +
        '</span>';
    }).join('');
    [].forEach.call(box.querySelectorAll('[data-pick]'), function (b) {
      b.onclick = function () {
        var i = +b.getAttribute('data-pick');
        W.sel = W.sel === i ? -1 : i;
        paintChips();
        var t = document.getElementById('nbWheelTurn');
        if (t) t.textContent = W.sel < 0 ? 'اضغط على اسم طالب ليجيب عن السؤال.' : '🎯 دور الطالب: ' + W.names[W.sel];
      };
    });
    [].forEach.call(box.querySelectorAll('[data-del]'), function (b) {
      b.onclick = function () {
        var i = +b.getAttribute('data-del');
        W.names.splice(i, 1); W.pts.splice(i, 1);
        if (W.sel === i) W.sel = -1; else if (W.sel > i) W.sel--;
        saveStudents(); paintChips(); paintWheel();
        var res = document.getElementById('nbWheelRes'); if (res) res.innerHTML = '';
        var t = document.getElementById('nbWheelTurn');
        if (t) t.textContent = W.names.length ? 'اضغط على اسم طالب ليجيب عن السؤال.' : 'أضف أسماء الطلاب الحاضرين ثم اختر طالبًا ليجيب.';
      };
    });
  }

  function addNames() {
    var inp = document.getElementById('nbWheelInput');
    if (!inp) return;
    var parts = inp.value.split(/[\n,،;]+/).map(function (s) { return s.trim(); }).filter(Boolean);
    if (!parts.length) return;
    parts.forEach(function (n) {
      if (W.names.indexOf(n) < 0) { W.names.push(n); W.pts.push(0); }
    });
    inp.value = '';
    saveStudents(); paintChips(); paintWheel();
    var t = document.getElementById('nbWheelTurn');
    if (t) t.textContent = 'اضغط على اسم طالب ليجيب عن السؤال.';
  }

  window.viewWheel = function () {
    return '<div class="sec"><img class="seckid" src="assets/img/teacher-2.webp" alt="">' +
      '<h2>العجلة</h2><span class="hint">اختيار الطالب والنقاط</span></div>' +
      '<div class="sg-name">إعداد أ/ شريف الدمرداش</div>' +
      '<div class="sg-class">' +
        '<div class="sg-class-title">👧👦 طلاب الحصة</div>' +
        '<div class="sg-add">' +
          '<textarea id="nbWheelInput" class="sg-input" rows="2" placeholder="اكتب اسمًا أو الصق قائمة الأسماء (كل اسم في سطر)" aria-label="اسم الطالب"></textarea>' +
          '<button type="button" class="sg-btn" id="nbWheelAdd">➕ إضافة</button>' +
        '</div>' +
        '<div class="sg-chips" id="nbWheelChips"></div>' +
        '<div class="sg-row" id="nbWheelTools" style="display:none">' +
          '<button type="button" class="sg-btn sg-btn-copy" id="nbWheelCopy">📋 نسخ الأسماء</button>' +
          '<button type="button" class="sg-btn sg-btn-clear" id="nbWheelClear">🗑️ مسح الكل</button>' +
        '</div>' +
        '<div class="sg-wheel-wrap">' +
          '<div class="sg-wheel-box" id="nbWheelBox"></div>' +
          '<button type="button" class="sg-btn sg-wheel-btn" id="nbWheelSpin">🎡 اضغط لتدوير العجلة</button>' +
          '<div class="sg-wheel-res" id="nbWheelRes" role="status" style="display:none"></div>' +
          '<div class="sg-win" id="nbWheelWin" style="display:none" role="status"></div>' +
        '</div>' +
        '<div class="sg-turn" id="nbWheelTurn" role="status">أضف أسماء الطلاب الحاضرين ثم اختر طالبًا ليجيب.</div>' +
      '</div>';
  };

  /* الاسم مختلف عن startWheel بتاعة لعبة «عجلة نافس» اللي في index.html:
     الملف ده بيتحمّل بعد الصفحة، فكان بيلغيها واللعبة تطلع شاشة فاضية. */
  window.startWheelView = function () {
    W.spinning = false; W.winner = null; W.sel = -1; W.rot = 0;
    loadStudents();
    paintWheel();
    paintChips();
    var tools = document.getElementById('nbWheelTools');
    if (tools) tools.style.display = W.names.length ? 'flex' : 'none';
    var add = document.getElementById('nbWheelAdd');
    if (add) add.onclick = addNames;
    var inp = document.getElementById('nbWheelInput');
    if (inp) inp.onkeydown = function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); addNames(); } };
    var sp = document.getElementById('nbWheelSpin');
    if (sp) sp.onclick = spin;
    var cp = document.getElementById('nbWheelCopy');
    if (cp) cp.onclick = function () {
      var txt = W.names.join('\n');
      try { navigator.clipboard.writeText(txt); } catch (e) {}
      cp.textContent = '✅ نُسخت القائمة';
      setTimeout(function () { cp.textContent = '📋 نسخ الأسماء'; }, 2000);
    };
    var cl = document.getElementById('nbWheelClear');
    if (cl) cl.onclick = function () {
      W.names = []; W.pts = []; W.sel = -1; saveStudents();
      paintChips(); paintWheel();
      if (tools) tools.style.display = 'none';
      var res = document.getElementById('nbWheelRes'); if (res) res.innerHTML = '';
    };
    var t = document.getElementById('nbWheelTurn');
    if (t) t.textContent = W.names.length ? 'اضغط على اسم طالب ليجيب عن السؤال.' : 'أضف أسماء الطلاب الحاضرين ثم اختر طالبًا ليجيب.';
  };
})();
