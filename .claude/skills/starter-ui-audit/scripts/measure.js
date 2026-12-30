// Paste into the browser's JavaScript tool on any page of the app, then call:
//   await auditPage("/app/notes", [360, 375, 768, 1280]);
// Each width is measured in a same-origin iframe, because the browser window
// itself cannot be made as narrow as a phone.
window.auditPage = async (path, widths = [360, 375, 768, 1280], options = {}) => {
  const height = options.height ?? 720;
  // Runs inside the iframe after the page settled, e.g. to open a dialog.
  const prepare = options.prepare ?? (async () => {});
  const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
  const box = (el) => el.getBoundingClientRect();
  const name = (el) =>
    [
      el.tagName.toLowerCase(),
      el.getAttribute("role") ? `[role=${el.getAttribute("role")}]` : "",
      el.getAttribute("aria-label") ? `"${el.getAttribute("aria-label")}"` : "",
      (el.innerText || "").trim().replace(/\s+/g, " ").slice(0, 40),
    ]
      .filter(Boolean)
      .join(" ");
  const isVisible = (el) => {
    const rect = box(el);
    return rect.width > 0 && rect.height > 0 && el.offsetParent !== null;
  };

  document.querySelectorAll("iframe[data-ui-audit]").forEach((el) => el.remove());
  const results = [];

  for (const width of widths) {
    const frame = document.createElement("iframe");
    frame.dataset.uiAudit = "true";
    frame.style.cssText = `position:fixed;left:0;top:0;width:${width}px;height:${height}px;opacity:0;pointer-events:none;border:0`;
    frame.src = path;
    document.body.appendChild(frame);
    await new Promise((done) => {
      frame.onload = done;
    });

    // Wait for the app to render something and for loading placeholders to go.
    let doc = frame.contentDocument;
    for (let tries = 0; tries < 24; tries += 1) {
      await sleep(250);
      doc = frame.contentDocument;
      if (doc.querySelector("main") && !doc.querySelector('[role="status"]')) break;
    }
    await prepare(doc, frame.contentWindow);
    await sleep(300);

    const all = [...doc.querySelectorAll("body *")].filter(isVisible);
    const isPhone = width < 640;

    // 1. Sideways scroll and the elements that cause it.
    const overflowing = all
      .filter((el) => box(el).right > width + 0.5 || box(el).left < -0.5)
      .filter((el, _index, list) => !list.some((other) => other !== el && el.contains(other)))
      .slice(0, 8)
      .map((el) => ({
        element: name(el),
        left: Math.round(box(el).left),
        right: Math.round(box(el).right),
      }));

    // 2. Sibling cards or rows that should share a size but do not.
    const unequal = [];
    for (const parent of doc.querySelectorAll("ul, ol, [role=list], [role=tablist], .grid, .flex")) {
      const items = [...parent.children].filter(isVisible);
      if (items.length < 2) continue;
      const looksLikeCards = items.every((item) => {
        const target = item.matches("a, button") ? item : (item.firstElementChild ?? item);
        const style = doc.defaultView.getComputedStyle(target);
        return style.borderTopWidth !== "0px" || style.backgroundColor !== "rgba(0, 0, 0, 0)";
      });
      if (!looksLikeCards) continue;
      const heights = items.map((item) => Math.round(box(item).height));
      const widthsOfItems = items.map((item) => Math.round(box(item).width));
      const sameRow = new Set(items.map((item) => Math.round(box(item).top))).size === 1;
      const sameColumn = new Set(items.map((item) => Math.round(box(item).left))).size === 1;
      const heightsDiffer = Math.max(...heights) - Math.min(...heights) > 1;
      const widthsDiffer = Math.max(...widthsOfItems) - Math.min(...widthsOfItems) > 1;
      // In a row heights should match; in a column widths should, and for
      // cards heights too.
      if ((sameRow && heightsDiffer) || (sameColumn && (widthsDiffer || heightsDiffer))) {
        unequal.push({ group: name(parent).slice(0, 60), heights, widths: widthsOfItems });
      }
    }

    // 3. Tap targets too small for a finger.
    const smallTargets = isPhone
      ? all
          .filter((el) => el.matches("a, button, input, select, textarea, [role=button], [role=tab], [role=combobox], [role=switch], [role=radio]"))
          .filter((el) => box(el).height < 43.5 && !el.closest("p, li > span"))
          .slice(0, 12)
          .map((el) => ({ element: name(el), height: Math.round(box(el).height) }))
      : [];

    // 4. Text cut off by its own box.
    const clipped = all
      .filter((el) => el.children.length === 0 && (el.innerText || "").trim() !== "")
      .filter((el) => el.scrollWidth > el.clientWidth + 1 && doc.defaultView.getComputedStyle(el).overflow !== "visible")
      .slice(0, 8)
      .map((el) => name(el));

    const brokenImages = [...doc.images]
      .filter((image) => image.complete && image.naturalWidth === 0)
      .map((image) => image.alt || image.src.slice(0, 60));

    results.push({
      width,
      scrollsSideways: doc.documentElement.scrollWidth > width,
      documentWidth: doc.documentElement.scrollWidth,
      overflowing,
      unequal: unequal.slice(0, 8),
      smallTargets,
      clipped,
      brokenImages,
      title: doc.querySelector("h1")?.innerText ?? null,
    });
    frame.remove();
  }

  return results;
};
"auditPage ready";
