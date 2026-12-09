/* CSA nautical weather (Oct 21 2026). Open-Meteo, free + keyless, Christiansted, St. Croix.
   Compass needle points to where the wind is coming FROM (like a wind vane / masthead instrument).
   Wind in knots, temp in F. Cached 15 min in sessionStorage. Fails silently (widget hidden). */
(function () {
  var el = document.getElementById('csa-wx'); if (!el) return;
  var KEY = 'csa-wx-kn-v1', TTL = 15 * 60 * 1000;
  var URL = 'https://api.open-meteo.com/v1/forecast?latitude=17.7466&longitude=-64.7032' +
    '&current=temperature_2m,wind_speed_10m,wind_direction_10m' +
    '&temperature_unit=fahrenheit&wind_speed_unit=kn&timezone=America%2FSt_Thomas';
  function off() { document.documentElement.classList.add('wx-off'); }
  function dir(d) { return ['N','NE','E','SE','S','SW','W','NW'][Math.round(d / 45) % 8]; }
  /* Icon options (Oct 21 2026). Switch with data-icon="1|2|3" on #csa-wx, or change DEFAULT_ICON here.
     1 = simple ring + needle, 2 = classic 8-point rose (two-tone, dimmed) + bold arrow pointing where the wind comes FROM (ACTIVE), 3 = figure-8 knot loop + needle.
     Static copies of each live in /assets/weather/compass-1.svg, -2.svg, -3.svg. */
  var DEFAULT_ICON = '2';
  function needle(deg, cx, cy, len, w) {
    return '<g class="wx__needle" style="transform-origin:' + cx + 'px ' + cy + 'px;transform:rotate(' + deg + 'deg)">' +
      '<path class="wx__head" d="M' + cx + ' ' + (cy - len) + ' L' + (cx + w) + ' ' + cy + ' L' + (cx - w) + ' ' + cy + ' Z"/>' +
      '<path class="wx__tail" d="M' + cx + ' ' + (cy + len) + ' L' + (cx + w) + ' ' + cy + ' L' + (cx - w) + ' ' + cy + ' Z"/></g>';
  }
  function rose1(deg) {
    var t = '';
    for (var i = 0; i < 8; i++) { var l = i % 2 ? 2 : 3.2;
      t += '<line x1="12" y1="2.2" x2="12" y2="' + (2.2 + l) + '" transform="rotate(' + i * 45 + ' 12 12)"/>'; }
    return '<svg class="wx__rose wx__rose--1" viewBox="0 0 24 24" aria-hidden="true">' +
      '<circle class="wx__ring" cx="12" cy="12" r="10.6"/><g class="wx__ticks">' + t + '</g>' +
      '<text class="wx__n" x="12" y="9.6" text-anchor="middle">N</text>' + needle(deg, 12, 12, 8.4, 2.2) +
      '<circle class="wx__hub" cx="12" cy="12" r="1.3"/></svg>';
  }
  function rose2(deg) {
    var s = '';
    for (var i = 0; i < 8; i++) { var L = i % 2 ? 6.6 : 11, W = i % 2 ? 1.5 : 2.4, r = 'rotate(' + i * 45 + ' 12 12)';
      s += '<path class="wx__pt-a" transform="' + r + '" d="M12 ' + (12 - L) + ' L12 12 L' + (12 - W) + ' ' + (12 - W) + ' Z"/>' +
           '<path class="wx__pt-b" transform="' + r + '" d="M12 ' + (12 - L) + ' L12 12 L' + (12 + W) + ' ' + (12 - W) + ' Z"/>'; }
    return '<svg class="wx__rose wx__rose--2" viewBox="0 0 24 24" aria-hidden="true">' +
      '<circle class="wx__ring wx__ring--thin" cx="12" cy="12" r="7.6"/>' + s + '<g class="wx__needle" style="transform-origin:12px 12px;transform:rotate(' + deg + 'deg)">' +
      '<path class="wx__arrow-tail" d="M10.9 12 L13.1 12 L12.8 20.6 L11.2 20.6 Z"/>' +
      '<path class="wx__arrow" d="M12 0.8 L15.6 7.4 L13.2 7.4 L13.2 12.6 L10.8 12.6 L10.8 7.4 L8.4 7.4 Z"/></g>' +
      '<circle class="wx__hub" cx="12" cy="12" r="1.1"/></svg>';
  }
  function rose3(deg) {
    /* figure-8 (lemniscate) echoing the CSA knot, needle through the crossing */
    return '<svg class="wx__rose wx__rose--3" viewBox="0 0 32 24" aria-hidden="true">' +
      '<path class="wx__loop" d="M16 12 C 12.5 6.2, 3.2 6.2, 3.2 12 C 3.2 17.8, 12.5 17.8, 16 12 C 19.5 6.2, 28.8 6.2, 28.8 12 C 28.8 17.8, 19.5 17.8, 16 12 Z"/>' +
      '<path class="wx__loop-in" d="M16 12 C 12.5 8.4, 5.6 8.4, 5.6 12 C 5.6 15.6, 12.5 15.6, 16 12 C 19.5 8.4, 26.4 8.4, 26.4 12 C 26.4 15.6, 19.5 15.6, 16 12 Z"/>' +
      needle(deg, 16, 12, 10.4, 1.9) + '<circle class="wx__hub" cx="16" cy="12" r="1.4"/></svg>';
  }
  function rose(deg) { var k = el.getAttribute('data-icon') || DEFAULT_ICON; return k === '2' ? rose2(deg) : k === '3' ? rose3(deg) : rose1(deg); }
  function show(c) {
    if (!c || typeof c.temperature_2m !== 'number' || typeof c.wind_speed_10m !== 'number') return off();
    var hasD = typeof c.wind_direction_10m === 'number', deg = hasD ? ((c.wind_direction_10m % 360) + 360) % 360 : 0;
    var t = Math.round(c.temperature_2m) + '\u00B0F', w = Math.round(c.wind_speed_10m) + ' kn', d = hasD ? ' ' + dir(deg) : '';
    if (el.getAttribute('data-mode') === 'hero') {
      /* Hero pill (Oct 22 2026): plain-language label + clean arrow pointing the way the wind blows (downwind). */
      var arr = hasD ? '<svg class="wx__arr" viewBox="0 0 24 24" aria-hidden="true" style="transform:rotate(' + ((deg + 180) % 360) + 'deg)"><path d="M12 3 L18 11 L13.4 11 L13.4 21 L10.6 21 L10.6 11 L6 11 Z"/></svg>' : '';
      el.innerHTML = '<span class="wx__lbl">St. Croix now</span><span class="wx__dot" aria-hidden="true">\u00B7</span><span class="wx__t">' + t + '</span><span class="wx__dot" aria-hidden="true">\u00B7</span><span class="wx__w">Wind ' + w + '</span>' + arr;
    } else {
    el.innerHTML = '<span class="wx__t">' + t + '</span>' + rose(deg) + '<span class="wx__w">' + w + '</span>';
    }
    el.setAttribute('aria-label', 'St. Croix now: ' + t + ', wind ' + w + (hasD ? ' from' + d : ''));
    el.title = 'Christiansted now \u00B7 wind ' + (hasD ? 'from ' + dir(deg) + ' (' + Math.round(deg) + '\u00B0)' : '');
    el.classList.add('is-on');
  }
  try { var s = JSON.parse(sessionStorage.getItem(KEY) || 'null'); if (s && Date.now() - s.t < TTL) return show(s.c); } catch (e) {}
  if (!window.fetch) return off();
  var ctl = window.AbortController ? new AbortController() : null, timer = setTimeout(function () { if (ctl) ctl.abort(); }, 6000);
  fetch(URL, ctl ? { signal: ctl.signal } : {}).then(function (r) { if (!r.ok) throw 0; return r.json(); })
    .then(function (j) { clearTimeout(timer); var c = j && j.current;
      try { sessionStorage.setItem(KEY, JSON.stringify({ t: Date.now(), c: c })); } catch (e) {} show(c); })
    .catch(function () { clearTimeout(timer); off(); });
})();
