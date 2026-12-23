import { test } from "node:test";
import assert from "node:assert/strict";
import { runInNewContext } from "node:vm";
import { mapDocument } from "./map/mapDocument";

test("rapid walk resets do not restart camera animations; recenter still works", () => {
  let pans = 0;
  const start = mapDocument.indexOf("let following=true,last=null,nonce=-1");
  const end = mapDocument.indexOf("applyUpdate=update;", start);
  const layer = { setLatLng() {}, addTo() {}, setIcon() {}, setLatLngs() {} };
  const point = { add: () => point };
  const context = {
    map: {
      on() {}, hasLayer: () => true, panTo: () => pans++, removeLayer() {},
      getSize: () => ({ x: 390, y: 844 }), project: () => point, unproject: () => ({}),
    },
    avatar: layer, uncertainty: layer, casing: layer, line: layer, startMarker: layer, pauseMarker: layer,
    avatarHeld: false, petSprite: '', petTrot: [], avatarIcon: () => ({}),
    setPixel() {}, setRest() {}, soonPlan() {}, pixelOn: true, pathPts: [], preview: [46, 14],
    data: { type: "wayborn-location", point: { latitude: 46, longitude: 14 }, path: [], pixel: true, recenter: 0 },
  };
  runInNewContext(mapDocument.slice(start, end) + `
    update(data);
    for(let i=0;i<100;i++) update({...data,path:[]});
  `, context);
  assert.equal(pans, 1, "unchanged position must not restart map movement");
  runInNewContext(mapDocument.slice(start, end) + `
    update(data); update({...data,recenter:1});
    update({...data,recenter:1,point:{latitude:46.001,longitude:14}});
  `, { ...context });
  assert.equal(pans, 4, "explicit recenter and real movement still pan");
});
