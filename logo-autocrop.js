// ============================================================================
// logo-autocrop.js
// Trims the empty space around an SVG logo so only the artwork is sized by
// styles.css (h3 img, h3 svg { height: ... }).
//
// Use: add data-autocrop to either
//   - an <img src="....svg" data-autocrop> (needs the site opened from a
//     server, e.g. VS Code Live Server or GitHub Pages; see note below), or
//   - an <svg data-autocrop> ... </svg> pasted into index.html (works anywhere).
// ============================================================================ */
(() => {
  "use strict";

  // Extra space around the artwork, as a fraction of its larger side (0.02 = 2%)
  const PADDING = 0.02;

  // Shapes that can draw something. Groups are skipped: their size comes from these.
  const SHAPES = "path, rect, circle, ellipse, line, polyline, polygon, text, image, use";

  // A shape that draws nothing (no fill and no stroke, hidden, or fully
  // transparent) shouldn't count toward the logo's size
  function drawsNothing(el) {
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden" || parseFloat(cs.opacity) === 0) {
      return true;
    }
    const paints = !el.matches("image, use");
    return paints && cs.fill === "none" && cs.stroke === "none";
  }

  // Measure the visible artwork on an off-screen copy. A copy is used because
  // the logo sits in a section that app.js hides, and hidden SVGs measure as 0.
  function measure(svg) {
    const holder = document.createElement("div");
    holder.setAttribute("aria-hidden", "true");
    holder.style.cssText =
      "position:absolute;left:-10000px;top:0;opacity:0;pointer-events:none;";
    const copy = svg.cloneNode(true);
    holder.appendChild(copy);
    document.body.appendChild(holder);
    try {
      copy.querySelectorAll(SHAPES).forEach((el) => {
        if (drawsNothing(el)) el.remove();
      });
      const box = copy.getBBox();
      return box.width > 0 && box.height > 0 ? box : null;
    } catch {
      return null;
    } finally {
      holder.remove();
    }
  }

  // Fit the SVG's viewBox tightly around its artwork
  function crop(svg) {
    const box = measure(svg);
    if (!box) return;
    const pad = Math.max(box.width, box.height) * PADDING;
    const x = box.x - pad;
    const y = box.y - pad;
    const w = box.width + pad * 2;
    const h = box.height + pad * 2;
    svg.setAttribute("viewBox", [x, y, w, h].map((n) => +n.toFixed(3)).join(" "));
    // Fixed sizes written in the file would fight the CSS height, so drop them
    svg.removeAttribute("width");
    svg.removeAttribute("height");
    svg.style.aspectRatio = `${w} / ${h}`;
  }

  // Swap <img src="....svg"> for the SVG code itself so it can be cropped
  async function inlineImage(img) {
    try {
      const res = await fetch(img.currentSrc || img.src);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const doc = new DOMParser().parseFromString(await res.text(), "image/svg+xml");
      const svg = doc.documentElement;
      if (svg.nodeName.toLowerCase() !== "svg") throw new Error("file is not a valid SVG");

      svg.querySelectorAll("script").forEach((s) => s.remove());
      svg.setAttribute("role", "img");
      svg.setAttribute("focusable", "false");
      svg.setAttribute("data-autocrop", "");
      const alt = img.getAttribute("alt");
      if (alt) svg.setAttribute("aria-label", alt);
      if (img.className) svg.setAttribute("class", img.className);

      const node = document.importNode(svg, true);
      img.replaceWith(node);
      crop(node);
    } catch (err) {
      // The original <img> stays on the page, just uncropped
      console.warn(
        `logo-autocrop: couldn't crop ${img.src}. Open the site from a local server, ` +
        "or paste the SVG code into index.html with data-autocrop.",
        err
      );
    }
  }

  function run() {
    document.querySelectorAll("svg[data-autocrop]").forEach(crop);
    document.querySelectorAll("img[data-autocrop]").forEach(inlineImage);
    // Re-crop once web fonts load, in case the logo contains text
    document.fonts?.ready.then(() => {
      document.querySelectorAll("svg[data-autocrop]").forEach(crop);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", run);
  } else {
    run();
  }
})();
