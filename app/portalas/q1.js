export const Q1 = String.raw`    screenTex = new THREE.CanvasTexture(tex); screenTex.colorSpace = THREE.SRGBColorSpace; screenTex.anisotropy = 8;
    const mat = new THREE.MeshBasicMaterial({ map: screenTex, side: THREE.DoubleSide });
    const black = new THREE.MeshBasicMaterial({ color: 0x0a0a0a, side: THREE.DoubleSide });
    // one face = strip from A to B (metres), pushed off the wall; the shared corner point gets both normals
    const face = (A, B, h0, h1, mat, uv) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute([...M(A, h0), ...M(B, h0), ...M(B, h1), ...M(A, h1)], 3));
      if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute([uv[0], 0, uv[1], 0, uv[1], 1, uv[0], 1], 2));
      g.setIndex([0, 1, 2, 0, 2, 3]); this.scene.add(new THREE.Mesh(g, mat));
    };
    const pts = (off, ext) => {
      const C = [(nSide[0] + nFront[0]) * off, (nSide[1] + nFront[1]) * off];
      const Se = [dSide[0] * (4.8 + ext) + nSide[0] * off, dSide[1] * (4.8 + ext) + nSide[1] * off];
      const Fe = [dFront[0] * (9.6 + ext) + nFront[0] * off, dFront[1] * (9.6 + ext) + nFront[1] * off];
      return { C, Se, Fe };
    };
    // LED cabinet with real depth: a 0.35 m deep black box, so its top, bottom and ends catch light/shade
    const D = 0.35;
    const quad = (P, mat) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P.flat(), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.scene.add(new THREE.Mesh(g, mat)); };
    const shade = (c) => new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide });
    const capTop = shade(0x34302b), capBot = shade(0x070707), capEnd = shade(0x161514), rim = shade(0x0c0c0c);
    const back = pts(0.0, 0.25), fr = pts(D, 0.25);
    const B0 = b - 0.25, T0 = t + 0.25;
    // front rim (the black bezel around the LEDs)
    face(fr.Se, fr.C, B0, T0, rim); face(fr.C, fr.Fe, B0, T0, rim);
    // top & bottom of the cabinet (top lit by the sky, bottom in deep shadow)
    for (const [h, m] of [[T0, capTop], [B0, capBot]]) {
      quad([M(back.Se, h), M(back.C, h), M(fr.C, h), M(fr.Se, h)], m);
      quad([M(back.C, h), M(back.Fe, h), M(fr.Fe, h), M(fr.C, h)], m);
    }
    // end caps
    quad([M(back.Se, B0), M(fr.Se, B0), M(fr.Se, T0), M(back.Se, T0)], capEnd);
    quad([M(back.Fe, B0), M(fr.Fe, B0), M(fr.Fe, T0), M(back.Fe, T0)], capEnd);
    // LED surfaces, slightly in front of the bezel; the side face sits a bit darker (it faces away from the light)
    const sc = pts(D + 0.02, 0);
    const FOLD = 720 / 2160;   // real fold: side wall shows 0–720 px, front 720–2160
    const matSide = new THREE.MeshBasicMaterial({ map: screenTex, side: THREE.DoubleSide, color: 0xc9c9c9 });
    face(sc.Se, sc.C, b, t, matSide, [0, FOLD]);
    face(sc.C, sc.Fe, b, t, mat, [FOLD, 1]);
    // very soft shadow under the cabinet: fades from 16 % to nothing over 1.4 m (no hard edge)
    const sh = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, side: THREE.DoubleSide, depthWrite: false });
    const w0 = pts(0.01, 0.25);
    const soft = (A, B) => {
      const g = new THREE.BufferGeometry(), h0 = B0 - 1.4, h1 = B0;
      g.setAttribute('position', new THREE.Float32BufferAttribute([...M(A, h0), ...M(B, h0), ...M(B, h1), ...M(A, h1)], 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.16, 0, 0, 0, 0.16], 4));
      g.setIndex([0, 1, 2, 0, 2, 3]); this.scene.add(new THREE.Mesh(g, sh));
    };
    soft(w0.Se, w0.C); soft(w0.C, w0.Fe);
    this.renderer = new THREE.WebGLRenderer({ canvas: m.getCanvas(), context: gl, antialias: true });
    this.renderer.autoClear = false; this.map = m;
  },
  render(gl, args) {
    const matrix = args && args.defaultProjectionData ? args.defaultProjectionData.mainMatrix : args;
    const o = this.o;
    this.camera.projectionMatrix = new THREE.Matrix4().fromArray(matrix).multiply(new THREE.Matrix4().makeTranslation(o.x, o.y, o.z));
    this.renderer.resetState(); this.renderer.render(this.scene, this.camera); this.map.triggerRepaint();
  }
};

map.on('load', () => {
  // surrounding city buildings in 3D (from the map tiles)
  map.addLayer({ id: 'city-3d', type: 'fill-extrusion', source: 'openmaptiles', 'source-layer': 'building', minzoom: 13,
    paint: { 'fill-extrusion-color': '#2b2620', 'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 8], 'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0], 'fill-extrusion-opacity': 0.92 } });
  // the map's own blocks touching our building render as stray cubes on the facade – hide them by id
  const hidden = new Set();
  function hideNear() {
    const c = G.corner; let added = false;
    for (const f of map.querySourceFeatures('openmaptiles', { sourceLayer: 'building' })) {
      if (f.id == null || hidden.has(f.id)) continue;
      const g = f.geometry, rings = g.type === 'Polygon' ? [g.coordinates[0]] : g.coordinates.map((p) => p[0]);
      let d = 1e9; rings.forEach((r) => r.forEach((p) => { d = Math.min(d, Math.hypot((p[0] - c[0]) * 65000, (p[1] - c[1]) * 111000)); }));
      const cx = G.building.reduce((a, q) => a + q[0], 0) / G.building.length, cy = G.building.reduce((a, q) => a + q[1], 0) / G.building.length;
      const poly = G.building.map((q) => [cx + (q[0] - cx) * 1.12, cy + (q[1] - cy) * 1.12]);
      const pip = (p) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
      const all = rings.flat(), inn = all.filter(pip).length;
      const inside = all.length && inn / all.length >= 0.5;
      if (d < 60 || inside) { hidden.add(f.id); added = true; }
    }
    if (added) map.setFilter('city-3d', ['!', ['in', ['id'], ['literal', [...hidden]]]]);
  }
  map.on('idle', hideNear);
  // no street names / labels in the 3D view – at eye level they lie skewed on the road
  for (const l of map.getStyle().layers) if (l.type === 'symbol') map.setLayoutProperty(l.id, 'visibility', 'none');
  map.addSource('arena', { type: 'geojson', data: { type: 'Feature', geometry: { type: 'Polygon', coordinates: [G.building] } } });
  map.addLayer({ id: 'arena-3d', type: 'fill-extrusion', source: 'arena', paint: { 'fill-extrusion-color': '#3c352b', 'fill-extrusion-height': G.buildingH, 'fill-extrusion-opacity': 1 } });
`;
