/* Today's sunset in Christiansted, St. Croix (17.746 N, 64.703 W).
   NOAA solar calculator, two-pass. Displayed in AST (UTC-4, no DST). */
(function () {
  var LAT = 17.746, LON = -64.703, TZ = -4;

  function jd(y, m, d) {
    if (m <= 2) { y--; m += 12; }
    var A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4);
    return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5;
  }
  function jcent(j) { return (j - 2451545) / 36525; }
  function sind(x) { return Math.sin(x * Math.PI / 180); }
  function cosd(x) { return Math.cos(x * Math.PI / 180); }
  function tand(x) { return Math.tan(x * Math.PI / 180); }
  function meanLong(t) { return (280.46646 + t * (36000.76983 + t * 0.0003032)) % 360; }
  function meanAnom(t) { return 357.52911 + t * (35999.05029 - 0.0001537 * t); }
  function eoc(t) {
    var m = meanAnom(t);
    return sind(m) * (1.914602 - t * (0.004817 + 0.000014 * t)) + sind(2 * m) * (0.019993 - 0.000101 * t) + sind(3 * m) * 0.000289;
  }
  function appLong(t) {
    return meanLong(t) + eoc(t) - 0.00569 - 0.00478 * sind(125.04 - 1934.136 * t);
  }
  function obl(t) {
    var s = 21.448 - t * (46.815 + t * (0.00059 - t * 0.001813));
    return 23 + (26 + s / 60) / 60 + 0.00256 * cosd(125.04 - 1934.136 * t);
  }
  function decl(t) { return Math.asin(sind(obl(t)) * sind(appLong(t))) * 180 / Math.PI; }
  function eqtime(t) {
    var e = obl(t), l0 = meanLong(t), ecc = 0.016708634 - t * (0.000042037 + 0.0000001267 * t), m = meanAnom(t);
    var y = Math.tan(e * Math.PI / 360); y = y * y;
    var E = y * sind(2 * l0) - 2 * ecc * sind(m) + 4 * ecc * y * sind(m) * cosd(2 * l0) - 0.5 * y * y * sind(4 * l0) - 1.25 * ecc * ecc * sind(2 * m);
    return E * 180 / Math.PI * 4;
  }
  function haSunset(lat, dec) {
    var a = cosd(90.833) / (cosd(lat) * cosd(dec)) - tand(lat) * tand(dec);
    if (a > 1) a = 1; if (a < -1) a = -1;
    return Math.acos(a) * 180 / Math.PI;
  }
  function sunsetUTC(y, m, d) {
    var j = jd(y, m, d);
    function pass(j2) {
      var t = jcent(j2);
      return 720 - 4 * (LON - haSunset(LAT, decl(t))) - eqtime(t);
    }
    var u = pass(j);
    return pass(j + u / 1440);
  }
  function formatAST(utcMin) {
    var t = ((utcMin + TZ * 60) % 1440 + 1440) % 1440;
    var h = Math.floor(t / 60), mi = Math.round(t - h * 60);
    if (mi === 60) { h = (h + 1) % 24; mi = 0; }
    var ap = h < 12 ? 'AM' : 'PM', h12 = h % 12;
    if (!h12) h12 = 12;
    return h12 + ':' + (mi < 10 ? '0' : '') + mi + ' ' + ap;
  }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function todayAST() {
    try {
      var parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/St_Thomas', year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(new Date());
      var o = {};
      for (var i = 0; i < parts.length; i++) o[parts[i].type] = parts[i].value;
      return { y: +o.year, m: +o.month, d: +o.day };
    } catch (err) {
      var n = new Date(Date.now() - 4 * 36e5);
      return { y: n.getUTCFullYear(), m: n.getUTCMonth() + 1, d: n.getUTCDate() };
    }
  }

  var today = todayAST();
  var todayStr = formatAST(sunsetUTC(today.y, today.m, today.d));
  var iso = today.y + '-' + pad(today.m) + '-' + pad(today.d);

  var boxes = document.querySelectorAll('[data-csa-sunset]');
  for (var i = 0; i < boxes.length; i++) {
    var timeEl = boxes[i].querySelector('[data-csa-sunset-time]');
    if (timeEl) timeEl.textContent = todayStr;
    boxes[i].classList.add('is-live');
  }

  var out = document.getElementById('sunw-out'), inp = document.getElementById('sunw-date');
  if (out) {
    function show(y, m, d, isToday) {
      var label = isToday ? 'Today: ' : new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric', year: 'numeric' }) + ': ';
      out.textContent = label + formatAST(sunsetUTC(y, m, d)) + ' AST';
    }
    show(today.y, today.m, today.d, true);
    if (inp) {
      inp.value = iso;
      inp.addEventListener('change', function () {
        var p = inp.value.split('-');
        if (p.length === 3) show(+p[0], +p[1], +p[2], inp.value === iso);
      });
    }
  }
})();
