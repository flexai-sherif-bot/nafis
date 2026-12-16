/* ===== هوية ابن رشد داخل شاشة السؤال (منصة نافس) =====
   يضيف: لوجو صغير ٣٨px في ركن بطاقة السؤال + سطر التوقيع واسم المدرسة أسفلها.
   لا يعدّل أي عنصر قائم: يضيف عنصرين فقط، مرة واحدة لكل بطاقة. */
(function () {
  if (window.__ibnBrandNafis) return;
  window.__ibnBrandNafis = true;

  var LOGO = 'assets/img/ibn-roshd-logo.png';
  var SIG = 'إعداد أ/ شريف الدمرداش';
  var SCHOOL = 'ابتدائية ابن رشد بالمهدية أهلي بنين';

  var CSS = ''
    + '.nb-qbox{position:relative}'
    + '.ibn-logo{position:absolute;top:6px;left:8px;height:38px;width:auto;background:#fff;'
    + 'border-radius:6px;padding:2px 4px;box-shadow:0 1px 3px rgba(13,27,62,.18);pointer-events:none;z-index:3}'
    + '.ibn-sig{margin-top:8px;padding:7px 10px 3px;border-top:1px dashed rgba(13,27,62,.22);'
    + 'text-align:center;font-family:Cairo,Tahoma,sans-serif;line-height:1.7;color:#3b4a63}'
    + '.ibn-sig .ibn-s1{display:block;font-size:12.5px;font-weight:700;color:#0a2a8a}'
    + '.ibn-sig .ibn-s2{display:block;font-size:11.5px;opacity:.95}'
    /* التوقيع اللي جوه بطاقة السؤال هو النسخة الوحيدة على الشاشة */
    + 'body.ibn-card-sig .foot .sg-cred-main{display:none}';

  function style() {
    if (document.getElementById('ibn-brand-css')) return;
    var s = document.createElement('style');
    s.id = 'ibn-brand-css';
    s.textContent = CSS;
    (document.head || document.documentElement).appendChild(s);
  }

  function decorate(w) {
    if (w.getAttribute('data-ibn') === '1') return;
    w.setAttribute('data-ibn', '1');
    var box = w.querySelector('.nb-qbox');
    if (box && !box.querySelector('.ibn-logo')) {
      var img = document.createElement('img');
      img.className = 'ibn-logo';
      img.src = LOGO;
      img.alt = 'ابن رشد';
      img.setAttribute('aria-hidden', 'true');
      box.appendChild(img);
    }
    if (!w.querySelector('.ibn-sig')) {
      var d = document.createElement('div');
      d.className = 'ibn-sig';
      var a = document.createElement('span');
      a.className = 'ibn-s1';
      a.textContent = SIG;
      var b = document.createElement('span');
      b.className = 'ibn-s2';
      b.textContent = SCHOOL;
      d.appendChild(a);
      d.appendChild(b);
      w.appendChild(d);
    }
  }

  var pending = false;
  function scan() {
    pending = false;
    var ws = document.querySelectorAll('.nb-qwrap'), has = false;
    if (ws.length) {
      style();
      for (var i = 0; i < ws.length; i++) {
        decorate(ws[i]);
        if (ws[i].querySelector('.ibn-sig')) has = true;
      }
    }
    /* سطر «إعداد» في الفوتر مكرر مع اللي جوه البطاقة، فبيتخفي وهو معروض بس */
    if (document.body) {
      if (has) document.body.classList.add('ibn-card-sig');
      else document.body.classList.remove('ibn-card-sig');
    }
  }
  function later() {
    if (pending) return;
    pending = true;
    (window.requestAnimationFrame || window.setTimeout)(scan, 0);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', later);
  } else {
    later();
  }
  try {
    new MutationObserver(later).observe(document.documentElement, { childList: true, subtree: true });
  } catch (e) {}
})();
