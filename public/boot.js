// Runs before first paint so the pinned build section never causes a layout shift.
(function () {
  var c, ok = false;
  try {
    c = document.createElement('canvas');
    ok = !!c.getContext('webgl2', { failIfMajorPerformanceCaveat: true });
  } catch (e) { ok = false; }
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var lite = navigator.connection && navigator.connection.saveData;
  var root = document.documentElement;
  // Very short windows (or high zoom) get the ordinary page, where nothing can be cut off.
  if (!ok || still || lite || innerHeight < 480) return;
  root.classList.add('live');
  addEventListener('load', function () { if (!root.dataset.started) root.classList.remove('live'); });
})();
