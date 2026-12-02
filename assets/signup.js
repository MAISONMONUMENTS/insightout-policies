/* Insight Out FC - sign-up form + small page helpers.
   No network calls, no storage, no tracking. The form only builds a text/WhatsApp
   message that opens in the visitor's own app. */
(function () {
  'use strict';

  var PHONE = '15616391645';
  var root = document.documentElement;
  root.className += ' js';

  /* ---- hero video: show the poster instead when the visitor prefers reduced motion ---- */
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var vid = document.querySelector('.hero-media video');
  if (vid && reduce) {
    vid.pause();
    vid.removeAttribute('autoplay');
    if (vid.parentNode) { vid.parentNode.removeChild(vid); }
  }

  /* ---- the sign-up form ---- */
  function el(id) { return document.getElementById(id); }
  function clean(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }

  var RULES = [
    { id: 'su-name', err: 'err-name', msg: 'Please enter the parent or player name.',
      ok: function (v) { return clean(v).length > 0; } },
    { id: 'su-phone', err: 'err-phone', msg: 'Please enter a phone number we can text back (at least 7 digits).',
      ok: function (v) { return v.replace(/\D/g, '').length >= 7; } },
    { id: 'su-age', err: 'err-age', msg: 'Please enter the player’s age as a whole number from 4 to 40.',
      ok: function (v) { return /^\d{1,2}$/.test(clean(v)) && +v >= 4 && +v <= 40; } },
    { id: 'su-goal', err: 'err-goal', msg: 'Please tell us the one thing that has to improve.',
      ok: function (v) { return clean(v).length > 0; } }
  ];

  function setError(rule, show) {
    var input = el(rule.id), err = el(rule.err);
    if (!input || !err) { return; }
    err.textContent = show ? rule.msg : '';
    err.hidden = !show;
    if (show) { input.setAttribute('aria-invalid', 'true'); } else { input.removeAttribute('aria-invalid'); }
  }

  function selectedText(id) {
    var s = el(id);
    return s && s.options[s.selectedIndex] ? clean(s.options[s.selectedIndex].getAttribute('data-msg') || s.options[s.selectedIndex].text) : '';
  }

  function buildMessage() {
    var parts = [
      'Hi Coach Leang - I\'d like to sign up.',
      'Name: ' + clean(el('su-name').value) + '.',
      'Phone: ' + clean(el('su-phone').value) + '.',
      'Player age: ' + clean(el('su-age').value) + '.',
      'Position: ' + selectedText('su-position') + '.',
      'Goal: ' + clean(el('su-goal').value) + '.',
      'Package: ' + selectedText('su-package') + '.'
    ];
    var times = clean(el('su-times').value);
    if (times) { parts.push('Best times: ' + times + '.'); }
    parts.push('(sent from insightoutfc.com)');
    return parts.join(' ');
  }

  function initForm(f) {
    var result = el('signup-result');

    RULES.forEach(function (rule) {
      var input = el(rule.id);
      if (!input) { return; }
      input.addEventListener('input', function () {
        if (input.getAttribute('aria-invalid') === 'true' && rule.ok(input.value)) { setError(rule, false); }
        hideResult();
      });
    });
    ['su-position', 'su-package', 'su-times'].forEach(function (id) {
      var n = el(id);
      if (n) { n.addEventListener('input', hideResult); }
    });

    /* Package buttons elsewhere on the page can pre-select a package */
    var links = document.querySelectorAll('[data-package]');
    Array.prototype.forEach.call(links, function (a) {
      a.addEventListener('click', function () {
        var sel = el('su-package');
        if (sel) { sel.value = a.getAttribute('data-package'); }
      });
    });

    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var firstBad = null;
      RULES.forEach(function (rule) {
        var input = el(rule.id);
        var bad = !rule.ok(input.value);
        setError(rule, bad);
        if (bad && !firstBad) { firstBad = input; }
      });
      if (firstBad) {
        hideResult();
        firstBad.focus();
        return;
      }
      var msg = buildMessage();
      var enc = encodeURIComponent(msg);
      el('send-sms').setAttribute('href', 'sms:+' + PHONE + '?&body=' + enc);
      el('send-wa').setAttribute('href', 'https://wa.me/' + PHONE + '?text=' + enc);
      el('signup-preview').textContent = msg;
      result.hidden = false;
      var h = el('signup-result-title');
      if (h) { h.focus(); }
      if (result.scrollIntoView) { result.scrollIntoView({ block: 'nearest' }); }
    });

    function hideResult() { if (result && !result.hidden) { result.hidden = true; } }
  }

  var form = document.getElementById('signup-form');
  if (form) { initForm(form); }

  /* ---- sticky phone bar: hide while the sign-up form is on screen ---- */
  var bar = document.querySelector('.stickybar');
  var target = el('signup');
  if (bar && target && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { bar.classList.toggle('hide', en.isIntersecting); });
    }, { threshold: 0.05 });
    io.observe(target);
  }
})();
