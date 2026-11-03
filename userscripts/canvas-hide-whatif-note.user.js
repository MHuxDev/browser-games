// ==UserScript==
// @name         Canvas: Hide What-If Note
// @namespace    https://github.com/mhuxdev/browser-games
// @version      1.0.0
// @description  Hides the "NOT your official score" note and Revert button on Canvas grade pages. Visual only: nothing is sent to Canvas.
// @match        https://osu.instructure.com/courses/*/grades*
// @grant        none
// ==/UserScript==

(function () {
  'use strict';

  // ---------------------------------------------------------------------------
  // 1) The fast way: CSS
  //
  // Canvas wraps the note and the "Revert to Actual Score" button in one box.
  // It starts hidden, and when you type a What-If score Canvas flips it on by
  // setting an inline style (style="display: block").
  //
  // A normal CSS rule loses to an inline style, but a rule marked !important
  // wins. So this keeps the box hidden no matter what Canvas does to it.
  // ---------------------------------------------------------------------------
  const style = document.createElement('style');
  style.textContent = `
    #student-grades-revert,
    .revert_all_scores {
      display: none !important;
    }
  `;
  document.head.appendChild(style);

  // ---------------------------------------------------------------------------
  // 2) The backup way: find it by its words
  //
  // If Canvas ever renames that id or class, the CSS above silently stops
  // matching. The visible text is less likely to change, so we also hunt for
  // the words themselves and hide whatever element holds them.
  // ---------------------------------------------------------------------------
  const NOTE_TEXT = 'NOT your official score';
  const BUTTON_TEXT = 'Revert to Actual Score';

  function hide(el) {
    // Never hide the whole page by accident.
    if (!el || el === document.body || el === document.documentElement) return;
    el.style.setProperty('display', 'none', 'important');
  }

  function hideByText() {
    // Any button or link that says "Revert to Actual Score".
    document.querySelectorAll('button, a').forEach((el) => {
      if (el.textContent.includes(BUTTON_TEXT)) hide(el);
    });

    // Walk every piece of text on the page. When one contains the NOTE line,
    // hide the element it sits directly inside (the tightest wrapper).
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      if (walker.currentNode.nodeValue.includes(NOTE_TEXT)) {
        hide(walker.currentNode.parentElement);
      }
    }
  }

  // ---------------------------------------------------------------------------
  // 3) Keep watching
  //
  // What-If works by JavaScript editing the page after it loads, so a one-time
  // check isn't enough. A MutationObserver calls us back every time the page's
  // HTML changes. We batch those calls into one check per animation frame so
  // typing a score doesn't trigger hundreds of scans.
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
