// Smooth scroll, the same glide as ariproducts.aricorp.co.uk
(function () {
  if (window.ariSmoothScroll) return;
  window.ariSmoothScroll = true;

  var DURATION = 1.1; // seconds
  var SPEED = 1; // how far one scroll moves the page

  var root = document.documentElement;
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  var running = false;
  var from = 0;
  var to = 0;
  var current = 0;
  var last = 0;
  var time = 0;
  var before = 0;
  var frame = 0;
  var checked = 0;
  var target = null;
  var own = false;

  function ease(t) {
    return Math.min(1, 1.001 - Math.pow(2, -10 * t));
  }

  function limit() {
    return Math.max(0, root.scrollHeight - window.innerHeight);
  }

  function stop() {
    running = false;
    cancelAnimationFrame(frame);
  }

  function step(now) {
    if (!running) return;
    // Something else moved the page, like a link or the scroll bar, so let it
    if (Math.abs(window.scrollY - last) > 2) return stop();

    time += Math.min(0.1, (now - before) / 1000);
    before = now;
    var done = Math.min(1, time / DURATION);
    current = done === 1 ? to : from + (to - from) * ease(done);
    window.scrollTo({ top: current, behavior: "instant" });
    last = window.scrollY;

    if (done === 1) return stop();
    frame = requestAnimationFrame(step);
  }

  // The side menu, search and code boxes keep their own scroll
  function hasOwnScroll(event) {
    if (!event.deltaY) return false;
    var path = event.composedPath();
    for (var i = 0; i < path.length; i++) {
      var el = path[i];
      if (el === document.body || el === root) return false;
      if (!(el instanceof HTMLElement) || el.scrollHeight <= el.clientHeight + 1) continue;
      var style = getComputedStyle(el);
      if (style.overflowY !== "auto" && style.overflowY !== "scroll") continue;
      if (style.overscrollBehaviorY !== "auto") return true;
      if (event.deltaY < 0 && el.scrollTop > 0) return true;
      if (event.deltaY > 0 && el.scrollTop + el.clientHeight < el.scrollHeight - 1) return true;
    }
    return false;
  }

  // A popup like the search is open, so the page behind it should not move
  function isLocked() {
    return (
      getComputedStyle(root).overflowY === "hidden" ||
      getComputedStyle(document.body).overflowY === "hidden"
    );
  }

  // Wide code and tables can still be moved left and right
  function canGoSideways(event) {
    var path = event.composedPath();
    for (var i = 0; i < path.length && path[i] !== document.body; i++) {
      var el = path[i];
      if (!(el instanceof HTMLElement) || el.scrollWidth <= el.clientWidth + 1) continue;
      var x = getComputedStyle(el).overflowX;
      if (x === "auto" || x === "scroll") return true;
    }
    return false;
  }

  function onWheel(event) {
    if (event.defaultPrevented || event.ctrlKey || event.shiftKey || calm.matches) return;
    // The browser is already moving the page itself, so do not fight it
    if (!event.cancelable) return stop();

    var sideways = Math.abs(event.deltaX) > Math.abs(event.deltaY);
    if (sideways && canGoSideways(event)) return;
    // Checked once at the start of a scroll, not on every tiny move
    var now = performance.now();
    if (now - checked > 150 || event.target !== target) {
      own = isLocked() || hasOwnScroll(event);
      target = event.target;
    }
    checked = now;
    if (own) own = isLocked() || hasOwnScroll(event);
    if (own) return stop();
    event.preventDefault();
    if (sideways || !event.deltaY) return;

    var size = event.deltaMode === 1 ? 100 / 6 : event.deltaMode === 2 ? window.innerHeight : 1;
    if (!running) current = to = window.scrollY;
    var next = Math.max(0, Math.min(limit(), to + event.deltaY * size * SPEED));
    if (next === to) return;

    from = current;
    to = next;
    time = 0;
    if (running) return;
    running = true;
    last = window.scrollY;
    before = performance.now();
    frame = requestAnimationFrame(step);
  }

  window.addEventListener("wheel", onWheel, { passive: false });
  window.addEventListener("keydown", stop);
  window.addEventListener("pointerdown", stop);
  window.addEventListener("popstate", stop);
})();
