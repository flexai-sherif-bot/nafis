/* ===== عدّاد أسماء الطلاب =====
   يعرض «عدد الطلاب: ١٢» جنب عنوان «طلاب الحصة» وفوق العجلة، ويتحدّث لحظيًا مع الإضافة والحذف.
   لا يعدّل أي عنصر قائم: يضيف عنصرًا واحدًا فقط، ويشتغل في موقع الألعاب ونافس. */
(function () {
  if (window.__namesCounter) return;
  window.__namesCounter = true;

  var AR = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  function ar(n) { return String(n).replace(/\d/g, function (d) { return AR[+d]; }); }

  function chipsBox() {
    var b = document.getElementById('nbWheelChips');
    if (b) return b;
    return document.querySelector('.sg-chips');
  }

  function count() {
    var box = chipsBox();
    if (!box) return null;
    return box.querySelectorAll('.sg-chip').length;
  }

  function badge() {
    var el = document.getElementById('sgNamesCount');
    if (el && document.body.contains(el)) return el;
    el = document.createElement('div');
    el.id = 'sgNamesCount';
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    el.style.cssText = [
      'display:none', 'margin:6px 0 10px', 'padding:6px 14px', 'border-radius:999px',
      'background:linear-gradient(135deg,#0e3a2f,#12604a)', 'color:#eafff6',
      'font:800 15px/1.5 "Tajawal","Cairo",system-ui,sans-serif', 'direction:rtl',
      'text-align:center', 'border:1px solid rgba(255,255,255,.25)',
      'box-shadow:0 2px 10px rgba(0,0,0,.18)', 'width:fit-content'
    ].join(';');
    return el;
  }

  function place(el) {
    var chips = chipsBox();
    if (chips && chips.parentNode && el.parentNode !== chips.parentNode) {
      chips.parentNode.insertBefore(el, chips);
      return true;
    }
    if (chips && chips.parentNode && el.parentNode === chips.parentNode) return true;
    if (el.parentNode) return true;
    var title = document.querySelector('.sg-class-title');
    if (title && title.parentNode) {
      title.parentNode.insertBefore(el, title.nextSibling);
      return true;
    }
    var add = document.querySelector('.sg-add');
    if (add && add.parentNode) { add.parentNode.insertBefore(el, add); return true; }
    return false;
  }

  var last = -1;
  function refresh() {
    if (window.__ncBusy) return;
    window.__ncBusy = true;
    try { refreshInner(); } finally { window.__ncBusy = false; }
  }
  function refreshInner() {
    var n = count();
    var el = badge();
    if (n === null) { if (el.parentNode) el.style.display = 'none'; return; }
    place(el);
    if (n === last && el.style.display !== 'none') return;
    last = n;
    if (n === 0) {
      el.textContent = 'عدد الطلاب: ٠';
      el.style.opacity = '0.65';
    } else {
      el.textContent = '👥 عدد الطلاب: ' + ar(n) + (n === 1 ? ' طالب' : n === 2 ? ' طالبان' : ' طلاب');
      el.style.opacity = '1';
    }
    el.style.display = 'block';
  }

  function boot() {
    refresh();
    try {
      new MutationObserver(function () { refresh(); }).observe(document.body, { childList: true, subtree: true });
    } catch (e) {}
    document.addEventListener('input', function () { setTimeout(refresh, 30); }, true);
    document.addEventListener('click', function () { setTimeout(refresh, 60); }, true);
    setInterval(refresh, 1200);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
