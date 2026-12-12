/* CI Game: the main menu in 3D. Each board's room is a Blender render (tools/ci3d/menu_rooms.py, kept in
   skin/3d/menu), with the board's three people drawn by the 3D character set in front of it. The value stream board on
   the CI wall, the board signs and the menu itself stay live on top. Falls back to the flat rooms if anything's missing. */
(function () {
  "use strict";
  if (typeof hmRoom !== "function" || typeof CH === "undefined") return;
  const src = id => (window.CH3D_DATA && window.CH3D_DATA["menu/menu_" + id]) || `skin/3d/menu/menu_${id}.webp`;
  /* the render's own wall and floor colours at its edges, so a tall phone screen never shows a seam */
  const EDGE = { ci: ["#73948E", "#99A7B0"], hs: ["#CAB389", "#AEA79C"], lead: ["#627090", "#8D8B8D"] };
  const P = (o) => Object.assign({ eyes: "round", brows: "soft", nose: "button", blush: false, facial: "none", glasses: "none" }, o);
  const CAST = {
    ci: [P({ head: "oval", skin: 1, hair: "short", hairc: "grey", glasses: "square", hat: "hardhat", hatc: "#FFFFFF", top: "hivis", topc: "#F2994A", bottoms: "chinos", botc: "#1E1E24", shoes: "boots", shoec: "#4F4F4F", build: "average" }),
      P({ head: "round", skin: 3, hair: "buzz", hairc: "dark", facial: "beard", hat: "hardhat", hatc: "#F2C94C", top: "hivis", topc: "#F2C94C", bottoms: "jeans", botc: "#3C5A9A", shoes: "boots", shoec: "#8B5E3C", build: "broad" }),
      P({ head: "long", skin: 6, hair: "ponytail", hairc: "black", hat: "hardhat", hatc: "#FFFFFF", top: "hivis", topc: "#F2C94C", bottoms: "joggers", botc: "#1E1E24", shoes: "trainers", shoec: "#FFFFFF", build: "slim" })],
    hs: [P({ head: "square", skin: 4, hair: "curly", hairc: "black", glasses: "thick", hat: "hardhat", hatc: "#2F80ED", top: "hivis", topc: "#F2994A", bottoms: "chinos", botc: "#4F4F4F", shoes: "boots", shoec: "#1E1E24", build: "average" }),
      P({ head: "wide", skin: 1, hair: "receding", hairc: "ginger", facial: "moustache", hat: "hardhat", hatc: "#F2C94C", top: "hivis", topc: "#F2C94C", bottoms: "jeans", botc: "#1F3A93", shoes: "boots", shoec: "#8B5E3C", build: "broad" }),
      P({ head: "oval", skin: 5, hair: "bun", hairc: "brown", glasses: "round", hat: "hardhat", hatc: "#FFFFFF", top: "hivis", topc: "#F2C94C", bottoms: "joggers", botc: "#4F4F4F", shoes: "trainers", shoec: "#E5484D", build: "slim" })],
    lead: [P({ head: "oval", skin: 6, hair: "bob", hairc: "black", hat: "none", top: "shirt", topc: "#FFFFFF", tiec: "#1F3A93", bottoms: "chinos", botc: "#1E1E24", shoes: "smart", shoec: "#1E1E24", build: "average" }),
      P({ head: "square", skin: 1, hair: "receding", hairc: "grey", glasses: "square", hat: "none", top: "shirt", topc: "#56CCF2", tiec: "#E5484D", bottoms: "chinos", botc: "#4F4F4F", shoes: "smart", shoec: "#1E1E24", build: "broad" }),
      P({ head: "round", skin: 3, hair: "quiff", hairc: "dark", hat: "none", top: "jumper", topc: "#9B51E0", bottoms: "chinos", botc: "#1F3A93", shoes: "smart", shoec: "#8B5E3C", build: "slim" })]
  };
  const SPOTS = [860, 1070, 1330], MOODS = ["happy", "happy", "happy"];
  const H = 316, Wd = Math.round(H * 212 / 344);
  function person(cx, look, mood, k) {
    let s = ""; try { s = CH.svg(look, { mood }); } catch (e) { return ""; }
    const y = Math.round(830 - H * 324 / 344);
    s = s.replace(/^<svg /, `<svg x="${cx - Wd / 2}" y="${y}" width="${Wd}" height="${H}" `);
    return `<g class="hm3-p" style="--k:${k}"><ellipse cx="${cx}" cy="832" rx="62" ry="11" fill="#000" opacity=".22"/>${s}</g>`;
  }
  const _room = window.hmRoom;
  window.hmRoom = function (id) {
    if (!EDGE[id] || !CAST[id]) return _room.apply(this, arguments);
    const [wall, floor] = EDGE[id];
    return `<g class="set set-${id} set3d"${id === "ci" ? ' id="ci-set"' : ""}><rect x="-200" y="-300" width="2000" height="960" fill="${wall}"/><rect x="-200" y="640" width="2000" height="700" fill="${floor}"/>
      <image href="${src(id)}" x="0" y="0" width="1600" height="900" preserveAspectRatio="none"/>
      ${id === "ci" && typeof vsmHtml === "function" ? vsmHtml() : ""}
      ${CAST[id].map((L, k) => person(SPOTS[k], L, MOODS[k], k)).join("")}</g>`;
  };
  window.MENU3D = true;
})();
try { if (typeof HOME !== "undefined" && HOME.on && window.MENU3D) showHome(HOME.mode || "menu"); } catch (e) {}
