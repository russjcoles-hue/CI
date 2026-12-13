/* The pieces, drawn for this app. 45 x 45 boxes; white pieces are light with a dark outline, black pieces the reverse. */
(function (root) {
  "use strict";
  const base = (y) => `<path d="M10.5 ${y} h24 a2 2 0 0 1 2 2 v2.5 a1.5 1.5 0 0 1 -1.5 1.5 h-25 a1.5 1.5 0 0 1 -1.5 -1.5 v-2.5 a2 2 0 0 1 2 -2 z"/>`;
  const SHAPES = {
    p: `<circle cx="22.5" cy="12.5" r="5.6"/>
        <path d="M16.5 20.2 h12 a1.6 1.6 0 0 1 0 3.2 h-12 a1.6 1.6 0 0 1 0 -3.2 z"/>
        <path d="M18.6 23.4 h7.8 c0.6 4.2 2.6 7.6 5.6 10.6 h-19 c3 -3 5 -6.4 5.6 -10.6 z"/>${base(34)}`,
    r: `<path d="M12.5 8 h4.2 v3.2 h3.6 v-3.2 h4.4 v3.2 h3.6 v-3.2 h4.2 v8 l-2.2 2 h-15.6 l-2.2 -2 z"/>
        <path d="M15.6 18 h13.8 l1.3 13 h-16.4 z"/>
        <path d="M12.8 31 h19.4 a1.5 1.5 0 0 1 1.5 1.5 v1.5 h-22.4 v-1.5 a1.5 1.5 0 0 1 1.5 -1.5 z"/>${base(34)}
        <path class="d" d="M15.4 18.1 h14.2"/>`,
    n: `<path d="M24.4 8.6 l-1.9 -3.9 l-2.4 4.6 c-5.6 1.4 -9.4 6.6 -10.3 13.6 c-0.4 2.9 1.1 4.6 3.1 4.2 l3.6 -2.4 c1.2 -0.8 2.5 -0.6 3.7 -1.5 c0.9 -0.7 2 -1.8 2.9 -3.2 c0.3 3 -1.6 5.6 -4.2 8.3 c-1.5 1.6 -2.7 3.8 -2.9 6 h17.4 c1.6 -6.4 1.6 -13.2 -0.8 -18.6 c-1.9 -4.2 -4.6 -6.5 -8.2 -7.1 z"/>
        ${base(34)}<circle class="d f" cx="19" cy="14.1" r="1.3"/><path class="d" d="M13.2 22.9 l1.3 -0.6"/><path class="d" d="M25.6 10.4 c3.6 1.6 5.8 5.2 6.6 10.4"/>`,
    b: `<circle cx="22.5" cy="6.4" r="2.5"/>
        <path d="M22.5 9.2 c-5.6 4.6 -8 9.2 -6.6 14.2 c0.8 2.8 3.4 4.4 6.6 4.4 s5.8 -1.6 6.6 -4.4 c1.4 -5 -1 -9.6 -6.6 -14.2 z"/>
        <path d="M16.2 27.8 h12.6 a1.5 1.5 0 0 1 0 3 h-12.6 a1.5 1.5 0 0 1 0 -3 z"/>
        <path d="M18 30.8 h9 l2.6 3.2 h-14.2 z"/>${base(34)}
        <path class="d" d="M24.8 13.4 l-4.4 5.6"/>`,
    q: `<circle cx="7.6" cy="12.4" r="2.2"/><circle cx="15.2" cy="9.4" r="2.2"/><circle cx="22.5" cy="8" r="2.2"/><circle cx="29.8" cy="9.4" r="2.2"/><circle cx="37.4" cy="12.4" r="2.2"/>
        <path d="M10.4 29 l-2.6 -15 l6 7.6 l1.4 -11.2 l4.8 10.4 l2.5 -11.6 l2.5 11.6 l4.8 -10.4 l1.4 11.2 l6 -7.6 l-2.6 15 z"/>
        <path d="M10.6 29 h23.8 l-0.9 5 h-22 z"/>${base(34)}<path class="d" d="M11.6 31.4 h21.8"/>`,
    k: `<path d="M21.3 3 h2.4 v3 h3 v2.4 h-3 v3.6 h-2.4 v-3.6 h-3 v-2.4 h3 z"/>
        <path d="M22.5 12.4 c-2.6 0 -3.6 2.8 -2.2 5.2 l2.2 3.6 l2.2 -3.6 c1.4 -2.4 0.4 -5.2 -2.2 -5.2 z"/>
        <path d="M12.6 30.4 c-4.4 -4.6 -3.6 -11.6 1.8 -12.8 c3.4 -0.8 6.4 1 8.1 4.6 c1.7 -3.6 4.7 -5.4 8.1 -4.6 c5.4 1.2 6.2 8.2 1.8 12.8 z"/>
        <path d="M11.8 30.4 h21.4 l-0.8 3.6 h-19.8 z"/>${base(34)}<path class="d" d="M12.8 30.6 h19.4"/>`
  };

  /* an <svg> for a piece letter (P, n, ...) */
  function svg(code, cls) {
    const t = code.toLowerCase(), white = code !== t, px = api.style === "pixel" && root.Shop && root.Shop.PX_SVG[t];
    return `<svg class="pc ${white ? "pw" : "pb"} ${px ? "px" : ""} ${cls || ""}" viewBox="0 0 45 45" aria-hidden="true">${px || SHAPES[t]}</svg>`;
  }

  const api = { svg, SHAPES, style: "" };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.Pieces = api;
})(typeof window !== "undefined" ? window : this);
