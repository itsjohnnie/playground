import * as d3 from 'd3-geo';
import * as d3p from 'd3-geo-projection';
import * as topo from 'topojson-client';
import { readFileSync } from 'fs';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const world = JSON.parse(readFileSync(require.resolve('world-atlas/countries-110m.json')));
const world50 = JSON.parse(readFileSync(require.resolve('world-atlas/countries-50m.json')));
function landOf(w) {
  const geoms = w.objects.countries.geometries.filter((g) => g.id !== '010');
  return topo.merge(w, geoms);
}
export const land = landOf(world);
export const land50 = landOf(world50);
export const countries = topo.mesh(world, world.objects.countries, (a, b) => a !== b);
const bounds = { type: 'Polygon', coordinates: [[[-180, -57], [180, -57], [180, 80], [-180, 80], [-180, -57]]] };

export function flat({ w, h, kind = 'ne', pad = 0, detail = false, extent }) {
  const p = kind === 'eq' ? d3.geoEquirectangular() : kind === 'robinson' ? d3p.geoRobinson() : kind === 'patterson' ? d3p.geoPatterson() : d3.geoNaturalEarth1();
  p.rotate([-10, 0]);
  p.fitExtent(extent || [[pad, pad], [w - pad, h - pad]], land);
  const path = d3.geoPath(p).digits(1);
  return {
    proj: p,
    land: path(detail ? land50 : land),
    borders: path(countries),
    grat: path(d3.geoGraticule().step([20, 20])()),
    pt: (t) => p([t.lon, t.lat]).map((v) => Math.round(v * 10) / 10),
    path,
  };
}
export function globe({ r, cx, cy, rotate }) {
  const p = d3.geoOrthographic().scale(r).translate([cx, cy]).rotate(rotate).clipAngle(90);
  const path = d3.geoPath(p).digits(1);
  const center = [-rotate[0], -rotate[1]];
  return {
    land: path(land50), borders: path(countries), grat: path(d3.geoGraticule().step([15, 15])()), sphere: path({ type: 'Sphere' }),
    visible: (t) => d3.geoDistance([t.lon, t.lat], center) < Math.PI / 2 - 0.05,
    pt: (t) => p([t.lon, t.lat]).map((v) => Math.round(v * 10) / 10),
    arc: (a, b) => path({ type: 'LineString', coordinates: [[a.lon, a.lat], [b.lon, b.lat]] }),
  };
}
export function dots(m, step) {
  const out = [];
  const inv = m.proj.invert;
  return function (w, h) {
    for (let y = step / 2; y < h; y += step) for (let x = step / 2; x < w; x += step) {
      const ll = inv([x, y]);
      if (ll && !isNaN(ll[0]) && d3.geoContains(land, ll)) out.push([x, y]);
    }
    return out;
  };
}
export const arcPath = (a, b, lift = 0.25) => {
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const cx = mx - dy * lift, cy = my + dx * lift * -1 * -1 - Math.hypot(dx, dy) * lift;
  return `M${a[0]},${a[1]} Q${cx.toFixed(1)},${cy.toFixed(1)} ${b[0]},${b[1]}`;
};
