// The way around the ground a pet was sent to (design/pets T02 to T07), for the map document. How much of it is rainbow is
// the share of the trip's time that has passed, so the trail is the timer. Pure geometry in map pixels; no Leaflet.
export const tripTrailSource = `(function(){
  var STEP = 12;
  function inside(x, y, ring) {
    var on = false;
    for (var i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      var a = ring[i], b = ring[j];
      if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) on = !on;
    }
    return on;
  }
  function area(loop) {
    var sum = 0;
    for (var i = 0; i < loop.length - 1; i++) sum += loop[i][0] * loop[i + 1][1] - loop[i + 1][0] * loop[i][1];
    return sum / 2;
  }
  /** The outer border of the ground on the fog's 12 px grid, softened, one closed line for each separate part. It starts
      at the point nearest the middle, so every phone and every start of the app draws the same trail. */
  function path(rings) {
    var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, on = {};
    rings.forEach(function (ring) { ring.forEach(function (p) {
      x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]);
    }); });
    var cx = 0, cy = 0, n = 0;
    for (var y = Math.floor(y0 / STEP) - 1; y <= y1 / STEP + 1; y++) for (var x = Math.floor(x0 / STEP) - 1; x <= x1 / STEP + 1; x++)
      if (rings.some(function (ring) { return inside((x + 0.5) * STEP, (y + 0.5) * STEP, ring); })) { on[x + ',' + y] = [x, y]; cx += x + 0.5; cy += y + 0.5; n++; }
    if (!n) return [];
    cx = (cx / n) * STEP; cy = (cy / n) * STEP;
    var edges = {};
    var edge = function (a, b, c, d) { var k = a + ',' + b; (edges[k] = edges[k] || []).push([c, d]); };
    Object.keys(on).forEach(function (k) {
      var x = on[k][0], y = on[k][1];
      if (!on[x + ',' + (y - 1)]) edge(x, y, x + 1, y);
      if (!on[(x + 1) + ',' + y]) edge(x + 1, y, x + 1, y + 1);
      if (!on[x + ',' + (y + 1)]) edge(x + 1, y + 1, x, y + 1);
      if (!on[(x - 1) + ',' + y]) edge(x, y + 1, x, y);
    });
    var loops = [], start;
    while ((start = Object.keys(edges)[0])) {
      var loop = [start.split(',').map(Number)], key = start;
      do {
        var to = edges[key].shift();
        if (!edges[key].length) delete edges[key];
        loop.push(to); key = to[0] + ',' + to[1];
      } while (key !== start);
      if (area(loop) > 1) loops.push(loop.map(function (p) { return [p[0] * STEP, p[1] * STEP]; }));
    }
    var far = function (p) { return Math.hypot(p[0] - cx, p[1] - cy); };
    return loops.map(function (loop) {
      var points = loop.slice(0, -1), size = points.length, soft = points.map(function (_, i) {
        var x = 0, y = 0;
        for (var d = -2; d <= 2; d++) { var q = points[(i + d + size) % size]; x += q[0] / 5; y += q[1] / 5; }
        return [x, y];
      });
      var first = 0;
      soft.forEach(function (p, i) { if (far(p) < far(soft[first]) - 1e-6) first = i; });
      return soft.slice(first).concat(soft.slice(0, first + 1));
    }).sort(function (a, b) { return far(a[0]) - far(b[0]); });
  }
  /** Every pixel of the trail once, with where along the way it lies and in which band. */
  function build(loops, scale, px, width) {
    var stops = [], length = 0;
    loops.forEach(function (loop) { loop.forEach(function (p, i) {
      var x = p[0] * scale, y = p[1] * scale, last = stops[stops.length - 1];
      if (i) length += Math.hypot(x - last.x, y - last.y);
      stops.push({ x: x, y: y, at: length, line: i > 0 });
    }); });
    var xs = stops.map(function (s) { return s.x; }), ys = stops.map(function (s) { return s.y; }), pad = 48;
    var left = Math.floor((Math.min.apply(0, xs) - pad) / px), top = Math.floor((Math.min.apply(0, ys) - pad) / px);
    var cols = Math.ceil((Math.max.apply(0, xs) + pad) / px) - left, rows = Math.ceil((Math.max.apply(0, ys) + pad) / px) - top;
    var near = new Map();
    for (var i = 1; i < stops.length; i++) {
      if (!stops[i].line) continue;
      var a = stops[i - 1], b = stops[i], ax = a.x / px - left, ay = a.y / px - top, bx = b.x / px - left, by = b.y / px - top;
      var long = Math.hypot(bx - ax, by - ay);
      if (!long) continue;
      var ux = (bx - ax) / long, uy = (by - ay) / long;
      for (var y = Math.floor(Math.min(ay, by)) - 4; y <= Math.max(ay, by) + 4; y++) for (var x = Math.floor(Math.min(ax, bx)) - 4; x <= Math.max(ax, bx) + 4; x++) {
        var dx = x + 0.5 - ax, dy = y + 0.5 - ay, along = Math.max(0, Math.min(long, dx * ux + dy * uy));
        var ox = dx - along * ux, oy = dy - along * uy, off = Math.hypot(ox, oy), key = y * cols + x, old = near.get(key);
        if (off >= width + 1 || (old && old.off <= off)) continue;
        var side = ox * -uy + oy * ux < 0 ? -off : off;
        near.set(key, { x: x, y: y, off: off, at: a.at + along * px, band: off >= width ? -1 : Math.max(0, Math.min(3, Math.floor((side + width) / (width / 2)))) });
      }
    }
    return { stops: stops, length: length, left: left, top: top, cols: cols, rows: rows, px: px, pixels: Array.from(near.values()) };
  }
  function point(trail, share) {
    var d = Math.max(0, Math.min(1, share)) * trail.length, i = 1;
    while (i < trail.stops.length - 1 && !(trail.stops[i].line && trail.stops[i].at >= d)) i++;
    var a = trail.stops[i - 1], b = trail.stops[i], part = b.at > a.at ? (d - a.at) / (b.at - a.at) : 0;
    return [a.x + (b.x - a.x) * part, a.y + (b.y - a.y) * part];
  }
  return { path: path, build: build, point: point };
})()`;
