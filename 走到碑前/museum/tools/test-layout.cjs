"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const base = path.resolve(__dirname, "../..");
const read = name => fs.readFileSync(path.join(base, name), "utf8");
const ctx = vm.createContext({console});
ctx.window = ctx;
for (const name of ["catalog", "architecture", "assets-index", "scroll-editions", "scroll-scale", "navigation", "rooms", "path"]) {
  vm.runInContext(read("museum/" + name + ".js"), ctx);
}
const html = read("Walk_into_the_Calligraphy_Gallery.html");
const begin = html.indexOf("const commons =");
const end = html.indexOf("const viewCanvas =");
assert(begin >= 0 && end > begin, "Locate the exhibits used by the gallery entry");
vm.runInContext(html.slice(begin, end) + "\nwindow.works = exhibits;", ctx);
const world = ctx.MuseumRooms.build(ctx.MuseumCatalog, ctx.works);
const paths = ctx.MuseumPath(world.walkable, world.bounds, world.floorCuts);

let stationCount = 0, tableCount = 0;
const displayed = new Set();
const issues = [];
function requireCondition(ok, message) { if (!ok) issues.push(message); }

function reachable(from, to, label) {
  const route = paths.route(from, to);
  requireCondition(route.length || Math.hypot(from.x - to.x, from.z - to.z) < .025, "Unreachable " + label);
  let previous = from;
  for (const point of route) {
    requireCondition(paths.clear(previous, point), "Blocked segment in " + label);
    previous = point;
  }
  requireCondition(Math.hypot(previous.x - to.x, previous.z - to.z) < .025, "Wrong destination " + label);
}

// Test the oriented case footprints, including their frames. Axis-aligned
// bounds would incorrectly flag the angled pairs of wall cases as intersecting.
function footprint(p) {
  const width = p.display.width + (p.kind === "wall" ? .51 : p.kind === "screen" ? .17 : .11);
  const depth = p.display.depth, cs = Math.cos(p.angle), sn = Math.sin(p.angle);
  const axes = [[cs, -sn], [sn, cs]];
  const vertices = [[-1,-1], [1,-1], [1,1], [-1,1]].map(([u,v]) =>
    [p.x + u * width/2 * cs + v * depth/2 * sn, p.z - u * width/2 * sn + v * depth/2 * cs]);
  return {id:p.id, axes, vertices};
}
function overlap(a, b) {
  return [...a.axes, ...b.axes].every(([nx,nz]) => {
    const project = shape => shape.vertices.map(([x,z]) => x * nx + z * nz);
    const av = project(a), bv = project(b);
    return Math.min(Math.max(...av),Math.max(...bv)) - Math.max(Math.min(...av),Math.min(...bv)) > .01;
  });
}

for (const show of ctx.MuseumCatalog.shows) {
  const room = world.rooms[show.id];
  const footprints = room.placements.map(footprint);
  footprints.forEach((shape, index) => {
    for (const other of footprints.slice(index + 1)) {
      requireCondition(!overlap(shape, other), "Overlapping displays " + shape.id + " / " + other.id);
    }
  });
  let from = room.entry;
  for (const station of world.stations[show.id]) {
    stationCount++;
    reachable(from, station, show.id + "/" + station.title);
    from = station;
  }
  reachable(from, room.exit, show.id + " exit");
  for (const placement of room.placements) {
    displayed.add(placement.workId);
    const m = placement.scroll;
    if (!m?.fixed) continue;
    tableCount++;
    const z = m.z + m.caseDepth / 2 + .72;
    const left = {x:m.x - m.length / 2, z}, right = {x:m.x + m.length / 2, z};
    requireCondition(m.length >= m.rolls.reduce((sum, roll) => sum + roll.scale.width, 0) - .0001,
      "Full roll must fit " + placement.id);
    requireCondition(world.roomAt(left.x, z) === room.id && world.roomAt(right.x, z) === room.id, "Aisle outside " + placement.id);
    requireCondition(paths.clear(left, right), "Reading aisle obstructed " + placement.id);
    reachable(room.entry, right, placement.id + " start");
    reachable(right, left, placement.id + " end");
  }
}
const tang = world.rooms.tang;
const front = world.stations.tang[0], reverse = world.stations.tang[1];
const stele = front.placements[0];
requireCondition(reverse.placements[0] === stele && (front.z - stele.z) * (reverse.z - stele.z) < 0,
  "Tang front and back stops should face opposite sides of the same stele");
requireCondition(paths.clear(tang.entry, front), "Clear entrance to the Tang stele");
const songPair = world.stations.song.find(st => st.placements.some(p => p.workId === "shusu") &&
  st.placements.some(p => p.workId === "songfeng"));
const [desk1, desk2] = songPair.placements;
requireCondition(Math.abs(desk1.x - desk2.x) > .5 && Math.abs(desk1.z - desk2.z) > 1.9 &&
  (desk1.z - songPair.z) * (desk2.z - songPair.z) < 0, "Song has two offset desks sharing a middle viewing spot");
requireCondition(displayed.size === ctx.works.length, "Every work retains a physical placement");
requireCondition(stationCount === ctx.MuseumCatalog.shows.reduce((n, s) => n + s.stops.length, 0),
  "Every curated stop exists");
const reorderedShows = ctx.MuseumCatalog.shows.map(show => show.id === "tang"
  ? {...show, stops: [show.stops[1], show.stops[0], ...show.stops.slice(2)]} : show);
const reordered = ctx.MuseumRooms.build({...ctx.MuseumCatalog,shows:reorderedShows}, ctx.works);
const steles = reordered.stations.tang.filter(s => ["stele-front","stele-back"].includes(s.id));
requireCondition(steles.length === 2 && steles[0].placements[0] === steles[1].placements[0],
  "Reordering front and reverse stops must not duplicate the stele");
assert.deepEqual(issues, []);
console.log(ctx.MuseumCatalog.shows.length + " exhibitions, " + ctx.works.length + " works, " + stationCount +
  " reachable stops, " + tableCount + " full-length reading aisles; Tang and Song sightlines verified.");
