// Stats (the notebook, as it is in the app) and Collection (the cabinet and the shelf). The achievements are the ones on the server; the progress is an example.
const ACHIEVEMENTS = [
  ["first_steps", "steps", "First steps", "Finish your first adventure", 1, 1, 10], ["regular", "regular", "Regular", "Finish 10 adventures", 10, 10, 30], ["first_loop", "loop", "First loop", "Capture ground with a closed loop", 1, 1, 20, "spark_runner"], ["ten_km", "ten-km", "Ten kilometres", "Cover 10 km in total", 10, 10, 15],
  ["first_run", "run", "First run", "Finish your first run", 1, 1, 10], ["first_ride", "ride", "First ride", "Finish your first ride", 1, 1, 10], ["level_5", "level-5", "Level 5", "Reach level 5", 5, 5, 15], ["level_10", "level-10", "Level 10", "Reach level 10", 10, 10, 50, "ranger_coat"],
  ["veteran", "veteran", "Veteran", "Finish 50 adventures", 48, 50, 100, "wind_cape"], ["trailblazer", "trailblazer", "Trailblazer", "Discover 1,000 places", 1000, 1000, 40, "ranger_hat"], ["cartographer", "cartographer", "Cartographer", "Discover 5,000 places", 3120, 5000, 100, "map_poncho"], ["hundred_km", "hundred-km", "Hundred kilometres", "Cover 100 km in total", 64, 100, 80, "bedroll"],
  ["firefly_keeper", "", "Firefly keeper", "Collect 30 daily goals", 18, 30, 50, "firefly_lantern"],
].map(([id, art, name, what, now, max, coins, item]) => ({ id, art, name, what, now, max, coins, item: CATALOG.find((i) => i.id === item), done: now >= max }));
const num = (n) => n.toLocaleString("en");

function stats() {
  const line = (a, b) => `<div class="ln"><span>${a}</span><b>${b}</b></div>`, up = 0;
  return `<div class="list" style="inset:0;background:#2c1619"><div style="position:relative;height:872px"><div class="scene" style="left:0;top:${-up}px;width:390px;height:924px">${[["notebook", 0, 252], ["notebook-page", 252, 441], ["notebook-more", 693, 63], ["notebook-end", 756, 153]].map(([n, y, h]) => `<div style="left:0;top:${y}px">${img(n, 390, h)}</div>`).join("")}</div>
    <div class="paper" style="top:${208 - up}px"><div class="total">64 km</div><p>Confirmed distance</p>${line("Longest adventure", "7.2 km")}${line("Explored, lifetime", "3,120 cells")}${line("Territory held now", "96 cells")}<h3>48 adventures</h3>${[["walk", "Walk", 42, "40.1 km"], ["run", "Run", 5, "17.9 km"], ["cycle", "Cycle", 1, "6 km"]].map(([a, n, c, d]) => `<div class="ln md"><i>${img(a, 34, 34)}</i><b>${n}  ·  ${c}</b><b>${d}</b></div>`).join("")}</div></div></div>`
    + back("profile") + `<div class="title">Statistics</div>` + segmented([["records", "Records"], ["achievements", "Achievements"]], "records", "top:100px;background:#33202e", "asis");
}

function collection(st) {
  const honors = st.part === "honors", chosen = ACHIEVEMENTS.find((a) => a.id === st.trophy), done = ACHIEVEMENTS.filter((a) => a.done).length;
  const head = back("profile") + `<div class="title">Collection</div>` + segmented([["achievements", "Achievements"], ["honors", "Honors"]], honors ? "honors" : "achievements", "top:100px;background:#33202e", "part");
  if (honors) {
    const row = (art, title, detail, last) => `<button class="row tall${last ? "" : " far"}" ${act("toast", `Opens ${title}`)}><i>${art}</i><span><b>${title}</b><small>${detail}</small></span>${icon(CHEVRON, 16)}</button>`;
    return `<div class="scene" style="left:0;top:0;width:390px;height:328px"><div style="left:-1px;top:0">${img("honors-shelf", 392, 328)}</div>${[["sym:loopkeeper", 60, 60, 59, 0], ["sym:triple_compass", 60, 60, 151, 0], ["silver", 64, 64, 243, 5], ["trophy:loop", 80, 68, 335, 0]].map(([n, w, h, x, d]) => `<div style="left:${x - w / 2}px;top:${272 - h + d}px">${img(n, w, h)}</div>`).join("")}</div>` + head
      + `<div class="a" style="left:20px;right:20px;top:334px"><div style="font:28px/34px J;color:var(--gold);text-align:center;margin-bottom:12px">Loopkeeper</div>${row(img("sym:loopkeeper", 39, 39), "Title", "Loopkeeper")}${row(img("frame:loopkeeper", 44, 44), "Frame", "None")}${row(img("sym:triple_compass", 39, 39), "Your shelf", "Pick what others see", true)}</div>`;
  }
  // Each spot is a button. A shadow has how far you are on the board under it.
  const spot = (a, i) => `<button class="spot${a === chosen ? " on" : ""}" style="left:${(6 + 22 * (i % 4)) * 4 - 1}px;top:${(42 + 21 * Math.floor(i / 4)) * 4}px" ${act("trophy", a.id)} aria-label="${a.name}, ${a.done ? "unlocked" : `${num(a.now)} of ${num(a.max)}`}">${img(`${a.done ? "trophy" : "spot-shadow"}:${a.art}`, 80, 68)}${a.done ? "" : `<span class="bar"><u style="width:${(a.now / a.max) * 100}%"></u></span>`}</button>`;
  const keeper = ACHIEVEMENTS.at(-1);
  const prize = (a, room) => (a.item ? piece(a.item, st.saved, room) : img(`trophy:${a.art}`, 80, 68));
  const open = ACHIEVEMENTS.filter((a) => !a.done).sort((a, b) => b.now / b.max - a.now / a.max);
  const card = !chosen ? "" : `<div class="note" style="bottom:100px">${box("paper", `<div class="in"><div class="pic">${prize(chosen, 60)}</div><div style="flex:1"><h3>${chosen.name}</h3>${chosen.done ? "" : `<div class="bar"><u style="width:${(chosen.now / chosen.max) * 100}%"></u></div>`}<p>${chosen.what}${chosen.done ? ". Done!" : `: ${num(chosen.now)} of ${num(chosen.max)}.`}<br>${chosen.done ? "You got" : "You get"} ${chosen.item ? `the ${chosen.item.name} and ` : ""}${chosen.coins} coins.</p></div>${chosen.item ? press(RAIL, act("wearing", chosen.item.id), chosen.done ? "See it on you" : "Try it on") : ""}</div>`)}</div>`;
  return `<div class="list" style="inset:0"><div style="position:relative;height:${chosen ? 1130 : 930}px"><div class="scene" style="left:0;top:0;width:390px;height:448px"><div style="left:-1px;top:0">${img("cabinet", 392, 448)}</div>${ACHIEVEMENTS.slice(0, 12).map(spot).join("")}</div>
    <div class="a" style="left:20px;right:20px;top:458px"><div class="name"><b>In progress</b><span class="is">${done} of ${ACHIEVEMENTS.length} unlocked</span></div>${open.map((a) => `<button class="going" ${act("trophy", a.id)}><i>${prize(a, 46)}</i><span><b>${a.name}<em>+${a.coins} coins</em></b><small>${num(a.now)} / ${num(a.max)}  ·  ${a.item.name}</small><span class="bar"><u style="width:${(a.now / a.max) * 100}%"></u></span></span></button>`).join("")}</div></div></div>`
    + `<button class="sym" style="left:301px;top:0;width:74px;height:98px;overflow:hidden" ${act("trophy", keeper.id)} aria-label="${keeper.name}, ${keeper.now} of ${keeper.max}"><i style="position:absolute;left:34px;top:0;width:6px;height:50px;background:repeating-linear-gradient(#211416 0 2px,#98691d 2px 4px)"></i><i style="position:absolute;left:0;top:33px;width:74px;height:78px;image-rendering:pixelated;background:url(${ART.lantern}) 0 0/296px auto no-repeat"></i></button>`
    + head + card;
}
