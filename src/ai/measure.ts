// ==========================================================
//  Measuring the text of a page [GENERATED ENTIRELY BY AI]
// ==========================================================

/**
 * The horizontal extent, in pixels, of the actual contents of the elements
 * matching `selectors`, ignoring any of their pseudo-elements. Unlike the
 * elements' own bounding boxes, this includes any content overflowing them,
 * and elements which are not currently displayed contribute nothing, since
 * their contents have no client rects.
 *
 * Note that this measures the contents as they are currently laid out, so
 * any scaling transform must be removed before calling this.
 */
export function getContentWidth(root: HTMLElement, selectors: string): number {
  let left = Infinity;
  let right = -Infinity;
  for (const element of root.querySelectorAll(selectors)) {
    const range = document.createRange();
    range.selectNodeContents(element);
    for (const rect of range.getClientRects()) {
      if (rect.width <= 0 || rect.height <= 0) { continue; }
      left = Math.min(left, rect.left);
      right = Math.max(right, rect.right);
    }
  }
  return right > left ? right - left : 0;
}

/**
 * Whether the contents of each element within `root` matching `selectors` are
 * laid out on at most one line. Only an element's actual contents are measured,
 * not any of its pseudo-elements.
 */
export function isOneLine(root: HTMLElement, selectors: string): boolean {
  for (const element of root.querySelectorAll(selectors)) {
    const range = document.createRange();
    range.selectNodeContents(element);
    const rects = [...range.getClientRects()]
      .filter((rect) => rect.width > 0 && rect.height > 0)
      .sort((a, b) => a.top - b.top);
    // Rects on the same line need not have the same top or height - e.g. a
    // `.divine-name` is set in another font - so instead of comparing tops,
    // count a rect as starting a new line only if it fails to overlap the
    // line so far by more than a pixel
    let bottom = -Infinity;
    for (const rect of rects) {
      if (rect.top >= bottom - 1) {
        if (bottom !== -Infinity) { return false; }
        bottom = rect.bottom;
      }
      else {
        bottom = Math.max(bottom, rect.bottom);
      }
    }
  }
  return true;
}
