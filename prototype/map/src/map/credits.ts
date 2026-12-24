// Who the basemap comes from (NAV-09). The pixel map draws OpenMapTiles data served by OpenFreeMap; both styles are OpenStreetMap.
export type MapCredit = { name: string; url: string };

const osm: MapCredit = { name: "© OpenStreetMap", url: "https://www.openstreetmap.org/copyright" };
const pixelCredits: readonly MapCredit[] = [
  osm,
  { name: "© OpenMapTiles", url: "https://openmaptiles.org/" },
  { name: "OpenFreeMap", url: "https://openfreemap.org" },
];

export const mapCredits = (pixel: boolean): readonly MapCredit[] => (pixel ? pixelCredits : [osm]);
