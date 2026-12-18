// Fog of war for the World Map (M2-01, M2-03, M2-07; FOG-04, FOG-05; D17 decisions 5 and 14).
//
// The canonical frames draw fog on a 12 pt grid in three stepped bands: near (palest,
// next to revealed ground), mid and deep, with small plus-shaped "stars" in the fog.
// Revealed ground (confirmed or pending) has no fog, so the basemap terrain shows
// unchanged. Pending ground adds only a thin dashed ink edge where it meets fog.
//
// This is plain JavaScript in a string because it runs inside the map document (WebView
// and iframe). Node tests run the same source with `runInNewContext`, like mapLoading.
// It only classifies grid squares; it never decides what is discovered (DiscoveryView
// comes from the session and the confirmed cache).
//
// Coordinates are Leaflet world pixels at the current zoom, so the grid stays anchored
// to the world while panning and the stepped edges do not shimmer.

/** Fog appearance from the Pencil variables fog-near, fog-mid, fog-deep and the star colour. */
export const fogStyle = {
  step: 12,
  near: "#e4edf7",
  mid: "#c3d4ea",
  deep: "#9db3d0",
  star: "#eaf2fb",
  pendingEdge: "#16243e",
  pendingEdgeWidth: 2,
  pendingEdgeDash: [4, 4],
} as const;

export const fogLayerSource = String.raw`
(function () {
  var FOG = 0, PENDING = 1, CONFIRMED = 2;
  var NEAR = 0, MID = 1, DEEP = 2;
  // Chamfer distance (3 orthogonal, 4 diagonal): near within 3 squares, mid within 8.
  var NEAR_MAX = 9, MID_MAX = 24, FAR = 1e9;

  function inside(x, y, ring) {
    var hit = false;
    for (var i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      var xi = ring[i][0], yi = ring[i][1], xj = ring[j][0], yj = ring[j][1];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) hit = !hit;
    }
    return hit;
  }

  /**
   * Marks grid squares covered by the rings (arrays of [x, y] world pixels). A square is
   * covered when its centre lies inside a ring; a ring smaller than a square still marks
   * the square holding its centroid, so a revealed cell never vanishes when zoomed out.
   */
  function rasterize(rings, gx0, gy0, cols, rows, step) {
    var mask = new Uint8Array(cols * rows);
    for (var r = 0; r < rings.length; r++) {
      var ring = rings[r];
      if (!ring || ring.length < 3) continue;
      var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity, cx = 0, cy = 0;
      for (var k = 0; k < ring.length; k++) {
        var p = ring[k];
        if (p[0] < minX) minX = p[0]; if (p[0] > maxX) maxX = p[0];
        if (p[1] < minY) minY = p[1]; if (p[1] > maxY) maxY = p[1];
        cx += p[0]; cy += p[1];
      }
      var a0 = Math.max(gx0, Math.floor(minX / step)), a1 = Math.min(gx0 + cols - 1, Math.floor(maxX / step));
      var b0 = Math.max(gy0, Math.floor(minY / step)), b1 = Math.min(gy0 + rows - 1, Math.floor(maxY / step));
      for (var gy = b0; gy <= b1; gy++)
        for (var gx = a0; gx <= a1; gx++)
          if (inside((gx + 0.5) * step, (gy + 0.5) * step, ring)) mask[(gy - gy0) * cols + gx - gx0] = 1;
      var sx = Math.floor(cx / ring.length / step) - gx0, sy = Math.floor(cy / ring.length / step) - gy0;
      if (sx >= 0 && sy >= 0 && sx < cols && sy < rows) mask[sy * cols + sx] = 1;
    }
    return mask;
  }

  /** Confirmed wins on overlap (FOG-03 visual rule); everything else is fog with a distance band. */
  function classify(confirmed, pending, cols, rows) {
    var n = cols * rows, kind = new Uint8Array(n), dist = new Float64Array(n), band = new Uint8Array(n);
    for (var i = 0; i < n; i++) {
      kind[i] = confirmed[i] ? CONFIRMED : pending[i] ? PENDING : FOG;
      dist[i] = kind[i] === FOG ? FAR : 0;
    }
    function relax(i, j, w) { if (dist[j] + w < dist[i]) dist[i] = dist[j] + w; }
    for (var y = 0; y < rows; y++) for (var x = 0; x < cols; x++) {
      var i = y * cols + x;
      if (x > 0) relax(i, i - 1, 3);
      if (y > 0) { relax(i, i - cols, 3); if (x > 0) relax(i, i - cols - 1, 4); if (x < cols - 1) relax(i, i - cols + 1, 4); }
    }
    for (var y2 = rows - 1; y2 >= 0; y2--) for (var x2 = cols - 1; x2 >= 0; x2--) {
      var k = y2 * cols + x2;
      if (x2 < cols - 1) relax(k, k + 1, 3);
      if (y2 < rows - 1) { relax(k, k + cols, 3); if (x2 < cols - 1) relax(k, k + cols + 1, 4); if (x2 > 0) relax(k, k + cols - 1, 4); }
    }
    for (var m = 0; m < n; m++) band[m] = dist[m] <= NEAR_MAX ? NEAR : dist[m] <= MID_MAX ? MID : DEEP;
    return { kind: kind, band: band };
  }

  /**
   * Edges where pending ground meets fog, merged into straight runs so the 4 on 4 off
   * dash flows along each side. Returned in grid units relative to the grid origin.
   * Edges against confirmed ground get no outline (confirmed has no edge of its own).
   */
  function pendingEdges(kind, cols, rows) {
    var out = [];
    function at(x, y) { return x < 0 || y < 0 || x >= cols || y >= rows ? -1 : kind[y * cols + x]; }
    function border(x, y, dx, dy) { return at(x, y) === PENDING && at(x + dx, y + dy) === FOG; }
    for (var y = 0; y < rows; y++) {
      for (var s = 0; s < 2; s++) {
        var dy = s ? 1 : -1, line = s ? y + 1 : y, start = -1;
        for (var x = 0; x <= cols; x++) {
          var on = x < cols && border(x, y, 0, dy);
          if (on && start < 0) start = x;
          if (!on && start >= 0) { out.push([start, line, x, line]); start = -1; }
        }
      }
    }
    for (var x3 = 0; x3 < cols; x3++) {
      for (var t = 0; t < 2; t++) {
        var dx = t ? 1 : -1, col = t ? x3 + 1 : x3, begin = -1;
        for (var y3 = 0; y3 <= rows; y3++) {
          var hit = y3 < rows && border(x3, y3, dx, 0);
          if (hit && begin < 0) begin = y3;
          if (!hit && begin >= 0) { out.push([col, begin, col, y3]); begin = -1; }
        }
      }
    }
    return out;
  }

  function hash(x, y) {
    var h = Math.imul(x | 0, 73856093) ^ Math.imul(y | 0, 19349663);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return (h ^ (h >>> 16)) >>> 0;
  }

  /** Sparse decorative stars in mid and deep fog, anchored to world squares. */
  function stars(kind, band, gx0, gy0, cols, rows) {
    var out = [];
    for (var y = 1; y < rows - 1; y++) for (var x = 1; x < cols - 1; x++) {
      var i = y * cols + x;
      if (kind[i] !== FOG || band[i] === NEAR) continue;
      if (hash(gx0 + x, gy0 + y) % 397 !== 0) continue;
      if (kind[i - 1] || kind[i + 1] || kind[i - cols] || kind[i + cols]) continue;
      out.push([x, y]);
    }
    return out;
  }

  return { FOG: FOG, PENDING: PENDING, CONFIRMED: CONFIRMED, NEAR: NEAR, MID: MID, DEEP: DEEP,
    rasterize: rasterize, classify: classify, pendingEdges: pendingEdges, stars: stars };
})()
`;
