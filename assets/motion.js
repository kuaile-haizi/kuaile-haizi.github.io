/* 滚动进入时淡入；没有 JS 或开启减少动态效果时，内容保持直接可见 */
(function () {
  'use strict';

  window.__motionReady = true;

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var items = Array.prototype.slice.call(document.querySelectorAll('[data-reveal]'));

  if (!items.length || reduce || !('IntersectionObserver' in window)) {
    document.documentElement.classList.remove('reveal-ready');
    return;
  }

  document.documentElement.classList.add('reveal-ready');

  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-revealed');
      observer.unobserve(entry.target);
    });
  }, {
    rootMargin: '0px 0px -8% 0px',
    threshold: 0.05
  });

  items.forEach(function (item) {
    observer.observe(item);
  });
})();
