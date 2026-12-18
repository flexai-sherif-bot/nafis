/* ===== لوحة الأرقام: الولد يختار رقمًا فيظهر له سؤال وثلاثة اختيارات =====
   نفس نظام صفحات دروس موقع ألعاب لغتي: أرقام الأسئلة في شبكة، والنقاط والتقدّم فوقها.
   الأسئلة بتتسحب من نفس بنك نافس الموجود، مفيش أي تغيير في البيانات. */
(function () {
  if (window.__nafisBoard) return;
  window.__nafisBoard = true;

  /* لا يوجد أي تخزين دائم: كل فتح للصفحة يبدأ اللوحة من جديد (مفيش سؤال يفضل معلَّم محلول). */
  var S = { gid: '', sid: '', i: -1, answered: {}, points: 0, perm: [] };

  /* ترتيب عشوائي جديد لكل زيارة: الرقم ثابت، والسؤال اللي تحته بيتغيّر. */
  function newPerm(n) {
    var a = [], i, j, k, t;
    for (i = 0; i < n; i++) a.push(i);
    for (j = a.length - 1; j > 0; j--) {
      k = Math.floor(Math.random() * (j + 1));
      t = a[j]; a[j] = a[k]; a[k] = t;
    }
    return a;
  }
  /* الرقم (display) -> السؤال الحقيقي في البنك */
  function qAt(d) {
    var bb = b();
    if (!bb || !S.perm || S.perm[d] == null) return null;
    return bb.qs[S.perm[d]] || null;
  }
  function b() { return bank(S.gid, S.sid); }
  function answeredCount() { return Object.keys(S.answered).length; }
  function correctCount() {
    var n = 0;
    for (var k in S.answered) if (S.answered[k] === 'ok') n++;
    return n;
  }

  /* ---------- الشاشة ---------- */
  window.viewBoard = function (gid, sid) {
    if (!bank(gid, sid)) { gid = 'g3'; sid = 'reading'; }
    var bb = bank(gid, sid);
    return '<div class="sec"><img class="seckid" src="assets/img/teacher-2.webp" alt="">' +
      '<h2>لوحة الأرقام</h2><span class="hint">' + esc(bankLabel(gid, sid)) + '</span>' +
      '<span class="spacer" style="flex:1"></span>' +
      '<a class="mini" href="#/games/' + gid + '/' + sid + '">الألعاب</a>' +
      '<a class="mini" href="#/bank/' + gid + '/' + sid + '">بنك الأسئلة</a></div>' +
      '<div class="panel" id="nbstage"></div>';
  };

  window.startBoard = function (gid, sid) {
    var bb = bank(gid, sid);
    S = { gid: gid, sid: sid, i: -1, answered: {}, points: 0, perm: newPerm(bb ? bb.qs.length : 0) };
    paint();
  };

  function paint() {
    var bb = b(), st = document.getElementById('nbstage');
    if (!st || !bb) return;
    var total = bb.qs.length, done = answeredCount();
    st.innerHTML =
      '<div class="nb-head"><span class="nb-title">' + esc(bb.name) + '</span>' +
        '<span class="nb-sub">' + arNum(total) + ' سؤالًا · اختر رقمًا ليظهر لك سؤاله</span></div>' +
      '<div class="nb-bar">' +
        '<input id="nbname" placeholder="اسم الطالب" value="' + esc((window.P && P.name) || '') + '">' +
        '<span class="nb-stat" id="nbprog">أجبت عن ' + arNum(done) + ' من ' + arNum(total) + '</span>' +
        '<span class="nb-stat gold" id="nbpts">⭐ النقاط: ' + arNum(S.points) + '</span>' +
        '<button class="nb-btn ghost" id="nbreset" style="padding:9px 13px;font-size:13px">ابدأ من جديد</button>' +
      '</div>' +
      '<div class="prog"><i style="width:' + (total ? done / total * 100 : 0) + '%"></i></div>' +
      '<div class="nb-grid" id="nbg"></div>' +
      '<div class="nb-legend"><span><i class="l-new"></i>لم يُجب</span><span><i class="l-ok"></i>إجابة صحيحة</span><span><i class="l-bad"></i>إجابة خاطئة</span></div>';
    paintNums();
    var nm = document.getElementById('nbname');
    if (nm) nm.onchange = function () { if (window.P) { P.name = nm.value.trim(); savePlayers(); } };
    var rs = document.getElementById('nbreset');
    if (rs) rs.onclick = function () {
      S.answered = {}; S.points = 0; S.perm = newPerm(b().qs.length); paint();
      toast('لوحة جديدة — كل الأرقام مفتوحة من الأول', 'info');
    };
  }

  function paintNums() {
    var g = document.getElementById('nbg'), bb = b();
    if (!g || !bb) return;
    var html = '';
    for (var i = 0; i < bb.qs.length; i++) {
      var stt = S.answered[i];
      html += '<button class="nb' + (stt === 'ok' ? ' ok' : stt === 'bad' ? ' bad' : '') + (S.i === i ? ' now' : '') + '" ' +
        'data-i="' + i + '" aria-label="السؤال ' + arNum(i + 1) + '، ' + esc((qAt(i) || {}).c || '') + '">' + arNum(i + 1) + '</button>';
    }
    g.innerHTML = html;
    var btns = g.getElementsByTagName('button');
    for (var k = 0; k < btns.length; k++) {
      btns[k].onclick = function () { openQ(+this.getAttribute('data-i')); };
    }
  }

  function refreshBar() {
    var bb = b(), done = answeredCount();
    var p = document.getElementById('nbprog'), pt = document.getElementById('nbpts');
    if (p) p.textContent = 'أجبت عن ' + arNum(done) + ' من ' + arNum(bb.qs.length);
    if (pt) pt.textContent = '⭐ النقاط: ' + arNum(S.points);
    var bar = document.querySelector('#nbstage .prog i');
    if (bar) bar.style.width = (bb.qs.length ? done / bb.qs.length * 100 : 0) + '%';
  }

  /* ---------- السؤال ---------- */
  function openQ(i) {
    var bb = b(), q = qAt(i);
    if (!q) return;
    S.i = i;
    var st = document.getElementById('nbstage');
    var opts = optsOf(q);
    var letters = ['أ', 'ب', 'ج', 'د', 'هـ'];
    var html = '<div class="nb-qwrap">' +
      '<div class="nb-qtop"><button class="nb-btn ghost" id="nbb" style="padding:8px 13px;font-size:13px">← رجوع للوحة</button>' +
        '<span class="nb-count">السؤال ' + arNum(i + 1) + ' من ' + arNum(bb.qs.length) + '</span>' +
        '<span class="spacer" style="flex:1"></span>' +
        '<span class="nb-stat gold" id="nbpts2">⭐ ' + arNum(S.points) + '</span></div>' +
      '<div class="nb-qbox"><span class="nb-cat">' + esc(q.c) + '</span><div>' + esc(q.q) + '</div></div>' +
      '<div class="opts" id="nbopts">' + opts.map(function (o, k) {
        return '<button class="opt" data-k="' + k + '"><span class="k">' + letters[k] + '</span><span>' + esc(o.t) + '</span></button>';
      }).join('') + '</div>' +
      '<button class="nb-rev" id="nbrev" type="button">إظهار الحل</button>' +
      '<div id="nbwhy"></div>' +
      '<div class="nb-acts" id="nbacts"></div>' +
      '</div>';
    st.innerHTML = html;
    document.getElementById('nbb').onclick = back;
    var box = document.getElementById('nbopts');
    var btns = box.getElementsByTagName('button');
    for (var k = 0; k < btns.length; k++) {
      btns[k].onclick = function () { answer(+this.getAttribute('data-k'), opts, btns); };
    }
    var rev = document.getElementById('nbrev');
    if (rev) rev.onclick = function () { revealQ(i, q, opts, btns, rev); };
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function answer(k, opts, btns) {
    var bb = b(), q = qAt(S.i), picked = opts[k];
    for (var j = 0; j < btns.length; j++) btns[j].disabled = true;
    for (var m = 0; m < btns.length; m++) {
      var o = opts[m];
      if (o.ok) btns[m].classList.add('ok');
      else if (m === k) btns[m].classList.add('bad');
    }
    var wasAnswered = S.answered[S.i];
    if (picked.ok) {
      if (!wasAnswered) { S.points += 10; }
      S.answered[S.i] = 'ok';
      if (window.SFX) SFX.good(); else if (window.praise) praise();
      if (correctCount() % 10 === 0 && window.confetti) { confetti(); if (window.SFX) SFX.win(); }
    } else {
      if (!wasAnswered) S.answered[S.i] = 'bad';
      if (window.SFX) SFX.bad(); else if (window.oops) oops();
    }
    var why = document.getElementById('nbwhy');
    if (why) {
      why.innerHTML = '<div class="nb-why ' + (picked.ok ? 'good' : 'bad') + '">' +
        '<span class="nb-why-t">' + (picked.ok ? '✔ إجابة صحيحة' : '✘ الإجابة الصحيحة: ' + esc(q.a)) + '</span>' +
        (q.why ? esc(q.why) : '') + '</div>';
    }
    var acts = document.getElementById('nbacts');
    var next = nextIndex();
    if (acts) {
      acts.innerHTML = '<button class="nb-btn gold" id="nbnext">' + (next < 0 ? 'خلصت كل الأسئلة 🎉' : 'السؤال التالي ←') + '</button>' +
        '<button class="nb-btn ghost" id="nbb2">العودة للوحة</button>';
      var nb = document.getElementById('nbnext');
      if (nb) nb.onclick = function () { if (next < 0) back(); else openQ(next); };
      var b2 = document.getElementById('nbb2');
      if (b2) b2.onclick = back;
    }
    var pt = document.getElementById('nbpts2');
    if (pt) pt.textContent = '⭐ ' + arNum(S.points);
    refreshBar();
  }

  /* إظهار الحل: بيكشف الإجابة والشرح من غير ما يضيف نقاط ولا يحسب السؤال صح */
  function revealQ(i, q, opts, btns, btn) {
    for (var j = 0; j < btns.length; j++) btns[j].disabled = true;
    for (var m = 0; m < opts.length; m++) {
      if (opts[m].ok) btns[m].classList.add('rev');
    }
    var why = document.getElementById('nbwhy');
    if (why) {
      why.innerHTML = '<div class="nb-why rev">' +
        '<span class="nb-why-t">الإجابة الصحيحة: «' + esc(q.a) + '»</span>' +
        (q.why ? esc(q.why) : '') +
        '<span class="nb-why-n">هذا السؤال لا يُحسب صحيحًا في النتيجة.</span></div>';
    }
    if (btn) { btn.disabled = true; }
    var acts = document.getElementById('nbacts');
    var next = nextIndex();
    if (acts) {
      acts.innerHTML = '<button class="nb-btn gold" id="nbnext">' + (next < 0 ? 'خلصت كل الأسئلة 🎉' : 'السؤال التالي ←') + '</button>' +
        '<button class="nb-btn ghost" id="nbb2">العودة للوحة</button>';
      var nb = document.getElementById('nbnext');
      if (nb) nb.onclick = function () { if (next < 0) back(); else openQ(next); };
      var b2 = document.getElementById('nbb2');
      if (b2) b2.onclick = back;
    }
  }

  function nextIndex() {
    var bb = b();
    for (var i = S.i + 1; i < bb.qs.length; i++) if (!S.answered[i]) return i;
    for (var j = 0; j < bb.qs.length; j++) if (!S.answered[j]) return j;
    return -1;
  }

  function back() {
    S.i = -1;
    paint();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
})();
