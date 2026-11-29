// ==UserScript==
// @name         Canvas: Hide What-If Note
// @namespace    https://github.com/mhuxdev/browser-games
// @version      1.2.0
// @description  Hides the What-If "NOT your official score" note, "missing" and "late" labels and incomplete X marks on Canvas grade pages. Visual only: nothing is sent to Canvas.
// @match        https://osu.instructure.com/courses/*/grades*
// @grant        none
// ==/UserScript==

(function () {
  'use strict';

  // ---------------------------------------------------------------------------
  // 1) The fast way: CSS
  //
  // These are the class names Canvas uses for each piece. A normal CSS rule
  // loses to an inline style (which Canvas sets when it shows the What-If box),
  // but a rule marked !important wins, so these stay hidden no matter what.
  // ---------------------------------------------------------------------------
  const style = document.createElement('style');
  style.textContent = `
    /* What-If note + "Revert to Actual Score" button in the sidebar */
    #student-grades-revert,
    .revert_all_scores,

    /* "missing" and "late" pills in the Status column */
    .submission-missing-pill,
    .submission-late-pill,

    /* X mark (incomplete) in the Score column */
    .assignment_score .icon-x,
    .assignment_score svg[name="IconX"] {
      display: none !important;
    }
  `;
  document.head.appendChild(style);

  // ---------------------------------------------------------------------------
  // 2) The backup way: find things by their text
  //
  // If Canvas renames a class, the CSS above silently stops matching. The
  // visible text is less likely to change, so we also hunt for the words.
  // ---------------------------------------------------------------------------
  const NOTE_TEXT = 'NOT your official score';
  const BUTTON_TEXT = 'Revert to Actual Score';
  const PILL_WORDS = ['missing', 'late'];
  const X_MARKS = ['×', '✕', '✗', '✖'];

  function hide(el) {
    // Never hide the whole page by accident.
    if (!el || el === document.body || el === document.documentElement) return;
    el.style.setProperty('display', 'none', 'important');
  }

  // Pill words like "missing" sit inside a few nested boxes, and the colored
  // border is on an outer one. Hiding just the word would leave an empty outline. So we
  // climb up to the biggest box that still holds only that word, stopping
  // before the table cell itself (hiding a <td> would shift the columns).
  function outerWrapper(el) {
    const text = el.textContent.trim();
    while (
      el.parentElement &&
      el.parentElement.tagName !== 'TD' &&
      el.parentElement.textContent.trim() === text
    ) {
      el = el.parentElement;
    }
    return el;
  }

  function hideByText() {
    // Any button or link that says "Revert to Actual Score".
    document.querySelectorAll('button, a').forEach((el) => {
      if (el.textContent.includes(BUTTON_TEXT)) hide(el);
    });

    // Walk every piece of text on the page.
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const parent = node.parentElement;
      const value = node.nodeValue.trim();

      if (node.nodeValue.includes(NOTE_TEXT)) {
        hide(parent);
      } else if (parent && parent.closest('td')) {
        // Only touch text inside the grades table, so nothing else on the
        // page that happens to say "missing" or "late" gets hidden.
        if (PILL_WORDS.includes(value.toLowerCase()) || X_MARKS.includes(value)) {
          hide(outerWrapper(parent));
        }
      }
    }
  }

  // ---------------------------------------------------------------------------
  // 3) Keep watching
  //
  // Canvas draws some of this (like the pills) with JavaScript after the page
  // loads, and What-If edits the page live, so a one-time check isn't enough.
  // A MutationObserver calls us back every time the page's HTML changes. We
  // batch those calls into one check per animation frame.
  // ---------------------------------------------------------------------------
  let queued = false;
  const observer = new MutationObserver(() => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      hideByText();
    });
  });

  hideByText();
  observer.observe(document.body, { childList: true, subtree: true, characterData: true });
})();
