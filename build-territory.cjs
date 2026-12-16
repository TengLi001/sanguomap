// Convert the hand-drawn Leaflet polygons to the canvas atlas format.
const fs = require('node:fs');
global.window = {};
require('./site/data.js');
const regions = [];
const snapshots = window.SANGUO_DATA.territory.snapshots.map(({year, note, regions: source}) => ({
  year, note,
  regions: source.map(({f, pts}, index) => {
    const id = year + '-' + index;
    const ring = pts.map(([lat, lng]) => [lng, lat]);
    ring.push(ring[0]);
    regions.push({id, f, rings: [ring]});
    return id;
  })
}));
fs.writeFileSync(__dirname + '/site/data/territory.json', JSON.stringify({regions, snapshots}) + '\n');
