// Semantic interface icons. The mockups use Lucide as a stand-in; the app uses SF Symbols
// on iOS and Material Symbols on Android and web (DESIGN_GUIDELINES §2). The comment on
// each entry names the Lucide icon it replaces in design/wayborn.pen.
// Game icons (coin, items, map markers) stay pixel art and are not listed here.
// Type-only import: this module stays loadable in Node unit tests.
import type { SymbolViewProps } from "expo-symbols";

type PlatformSymbol = Required<Exclude<SymbolViewProps["name"], string>>;

const symbol = (
  ios: PlatformSymbol["ios"],
  material: PlatformSymbol["android"],
): PlatformSymbol => ({ ios, android: material, web: material });

export const icons = {
  play: symbol("play", "play_arrow"), // play
  flag: symbol("flag", "flag"), // flag
  mountain: symbol("mountain.2", "landscape"), // mountain (Frontier)
  speech: symbol("bubble.left", "chat_bubble"), // message-circle (J03 "Harassment")
  pin: symbol("pin", "keep"), // pin
  unpin: symbol("pin.slash", "keep_off"), // pin-off
  locate: symbol("scope", "my_location"), // locate-fixed
  back: symbol("chevron.left", "arrow_back"), // chevron-left
  chevronRight: symbol("chevron.right", "chevron_right"), // chevron-right
  chevronUp: symbol("chevron.up", "keyboard_arrow_up"), // chevron-up (the open XP breakdown)
  chevronDown: symbol("chevron.down", "keyboard_arrow_down"), // chevron-down (S01 area and activity filter)
  arrowRight: symbol("arrow.right", "arrow_forward"), // arrow-right
  switch: symbol("arrow.left.arrow.right", "swap_horiz"), // repeat
  close: symbol("xmark", "close"), // x
  map: symbol("map", "map"), // map
  compass: symbol("safari", "explore"), // compass
  check: symbol("checkmark", "check"), // check
  mail: symbol("envelope", "mail"), // mail
  mailOpen: symbol("envelope.open", "drafts"), // mail-open (J06)
  image: symbol("photo", "image"), // a scene in a reward list (design/journeys 15 "Prism Hollow")
  activity: symbol("waveform.path.ecg", "vital_signs"), // activity (design/journeys 58 banner)
  calendar: symbol("calendar", "calendar_today"), // calendar (design/journeys 04 "Today’s result")
  award: symbol("rosette", "workspace_premium"), // award (design/journeys 67 "View collection")
  mailCheck: symbol("envelope.badge", "mark_email_read"), // mail-check (A04, A06)
  lock: symbol("lock", "lock"), // lock
  show: symbol("eye", "visibility"), // eye
  hide: symbol("eye.slash", "visibility_off"), // eye-off
  info: symbol("info.circle", "info"), // info
  alert: symbol("exclamationmark.circle", "error"), // circle-alert
  confirmed: symbol("checkmark.circle", "check_circle"), // circle-check
  cloudUpload: symbol("icloud.and.arrow.up", "cloud_upload"), // cloud-upload
  saving: symbol("arrow.down.doc", "download"), // hard-drive-download
  uploading: symbol("arrow.triangle.2.circlepath", "sync"), // refresh-cw
  retrying: symbol("clock.badge.exclamationmark", "schedule"), // clock-alert
  clock: symbol("calendar.badge.clock", "event"), // calendar-clock
  signIn: symbol("person.crop.circle.badge.exclamationmark", "login"), // log-in
  offline: symbol("wifi.slash", "wifi_off"), // wifi-off
  cloudOff: symbol("icloud.slash", "cloud_off"), // cloud-off (M10.1 S02)
  gpsGood: symbol("cellularbars", "signal_cellular_alt"), // signal
  hourglass: symbol("hourglass", "hourglass_empty"), // season countdown (journeys 05)
  gpsAcquiring: symbol("hourglass", "hourglass_empty"), // loader
  gpsWeak: symbol("exclamationmark.triangle", "signal_cellular_alt_2_bar"), // signal-low
  gpsLost: symbol(
    "antenna.radiowaves.left.and.right.slash",
    "signal_cellular_off",
  ), // signal-zero
  reach: symbol("dot.radiowaves.left.and.right", "radar"), // radar (design/pets 01, 04)
  satellite: symbol("dot.radiowaves.left.and.right", "satellite_alt"), // satellite
  gpsUnavailable: symbol(
    "antenna.radiowaves.left.and.right",
    "location_searching",
  ), // satellite-dish
  location: symbol("location", "location_on"), // map-pin
  locationOff: symbol("location.slash", "location_off"), // map-pin-off
  storage: symbol("externaldrive.badge.exclamationmark", "storage"), // hard-drive
  split: symbol("arrow.triangle.branch", "call_split"), // split
  pause: symbol("pause", "pause"), // pause
  recording: symbol("record.circle", "radio_button_checked"), // circle-dot
  route: symbol("point.topleft.down.to.point.bottomright.curvepath", "route"), // route
  timer: symbol("stopwatch", "timer"), // timer
  place: symbol("hexagon", "hexagon"), // hexagon
  shieldCheck: symbol("checkmark.shield", "verified_user"), // shield-check
  crown: symbol("crown", "crown"), // crown (U08 "Make Leader")
  trophy: symbol("trophy", "trophy"), // trophy (S22 confirmed standing)
  circleX: symbol("xmark.circle", "cancel"), // circle-x (S28 round cancelled)
  globe: symbol("globe.europe.africa", "public"), // earth (S06 "View national standings")
  external: symbol("arrow.up.right", "north_east"), // arrow-up-right (K05 map data links)
  warning: symbol("exclamationmark.triangle", "warning"), // triangle-alert (39 unsynced work)
  walk: symbol("shoeprints.fill", "footprint"), // footprints
  run: symbol("figure.run", "directions_run"), // person-standing (running)
  cycle: symbol("bicycle", "directions_bike"), // bike
  shirt: symbol("tshirt", "apparel"), // shirt (Customize avatar)
  shop: symbol("storefront", "storefront"), // store
  history: symbol("clock.arrow.circlepath", "history"), // history (GOL-01)
  time: symbol("clock", "schedule"), // clock (design/journeys G03)
  accessibility: symbol("accessibility", "accessibility_new"), // accessibility (design/journeys 60)
  coins: symbol("circle.circle", "toll"), // coins (design/journeys 18 "Coin rewards")
  link: symbol("link", "link"), // link (PRF-01 match note)
  sparkles: symbol("sparkles", "auto_awesome"), // sparkles
  owned: symbol("shippingbox", "inventory_2"), // package-check
  chevronUpDown: symbol("chevron.up.chevron.down", "unfold_more"), // chevrons-up-down
  star: symbol("star", "star"), // star
  trash: symbol("trash", "delete"), // trash-2
  signOut: symbol("rectangle.portrait.and.arrow.right", "logout"), // log-out
  sound: symbol("speaker.wave.2", "volume_up"), // volume-2 (design/sound-and-motion A1)
  bell: symbol("bell", "notifications"), // bell
  person: symbol("person", "person"), // user
  shield: symbol("shield", "shield"), // shield (Guild tab)
  key: symbol("key", "key"), // key-round (code fields, ENT-16, ENT-18)
  send: symbol("paperplane", "send"), // send (ENT-17 "Send reset code")
  settings: symbol("gearshape", "settings"), // settings (ENT-06)
  fogHidden: symbol("eye.slash", "visibility_off"), // eye-off (ENT-07 fog chip)
  verified: symbol("checkmark.seal", "verified"), // badge-check (ENT-11)
  layers: symbol("square.3.layers.3d", "layers"), // layers (map style, M2-01)
  stopped: symbol("clock.arrow.circlepath", "history"), // history (M2-14 "Stopped")
  archive: symbol("archivebox", "archive"), // archive (M2-08 "Keep on this device")
  turn: symbol("arrow.counterclockwise", "rotate_left"), // rotate-ccw (Customize "Turn around")
  retry: symbol("arrow.clockwise", "refresh"), // refresh-cw (M2-10 "Try again now")
  personAdd: symbol("person.badge.plus", "person_add"), // user-plus (SOC-01 header, SOC-03 Find)
  personRemove: symbol("person.badge.minus", "person_remove"), // user-minus (SOC-03 menu)
  block: symbol("nosign", "block"), // ban (SOC-03 menu)
  more: symbol("ellipsis", "more_horiz"), // ellipsis (row and profile menus)
  search: symbol("magnifyingglass", "search"), // search (SOC-04)
  moon: symbol("moon", "bedtime"), // moon (SET-05 quiet hours)
  friends: symbol("person.2", "group"), // users (feed card badge, SET-05)
  edit: symbol("pencil", "edit"), // pencil (Profile username)
  help: symbol("questionmark.circle", "help"), // circle-help ("How ... works", "What counts?")
  gift: symbol("gift", "redeem"), // gift ("All rewards", "Rules and rewards")
  rules: symbol("book", "menu_book"), // book-open ("Competition rules", design/journeys F05 to F07)
  stats: symbol("chart.bar", "bar_chart"), // chart-no-axes-column ("Stats & achievements")
  backpack: symbol("backpack", "backpack"), // backpack ("Collection")
  sliders: symbol("slider.horizontal.3", "tune"), // sliders-horizontal (SOC-13 preferences)
  moveUp: symbol("arrow.up", "arrow_upward"), // arrow-up (league ladder "Move up")
  moveDown: symbol("arrow.down", "arrow_downward"), // arrow-down (league ladder "Move down")
  promote: symbol("chevron.up.2", "keyboard_double_arrow_up"), // chevrons-up (S23 "On track")
  demote: symbol("chevron.down.2", "keyboard_double_arrow_down"), // chevrons-down
  shieldOff: symbol("shield.slash", "remove_moderator"), // shield-off (Profile "No guild")
  walker: symbol("figure.walk", "directions_walk"), // person-walking (Profile specialty)
  doorOpen: symbol("door.left.hand.open", "door_open"), // door-open (design/places guild 22 "Open to all")
  add: symbol("plus", "add"), // plus (design/places guild 15 "Create")
  tent: symbol("tent", "camping"), // tent (design/places profile 26)
  hold: symbol("minus", "remove"), // minus (S03 "Holding")
} as const satisfies Record<string, PlatformSymbol>;

export type IconName = keyof typeof icons;
