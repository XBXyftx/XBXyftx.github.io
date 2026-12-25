/* 首页轮播初始化（本地副本，原插件 swiper_init.js 的加固版）
   2026-08-10 加固：Swiper 库缺失检测、初始化日志、2 秒自检自愈；
   配合 /css/swiper-xp.css 的 initialized 门控，JS 未初始化期间静态展示第一张。 */
(function (initSwiper) {
  var container = document.getElementById('swiper_container');
  if (!container || container.swiper) return;

  if (typeof Swiper !== 'function') {
    console.warn('[swiper] Swiper 库未加载，轮播降级为静态展示第一张');
    return;
  }

  // styles.css 会改变手机端可用宽度，不能只等待两份轮播 CSS。
  var styles = Array.from(document.head.querySelectorAll('link[rel="stylesheet"]'));
  var required = styles.filter(function (link) {
    return /\/css\/(index|styles|swiper-lib\.min|swiper-xp)\.css$/.test(new URL(link.href).pathname);
  });
  function stopWaiting() {
    document.removeEventListener('blog:style-ready', startWhenReady);
    document.removeEventListener('pjax:send', stopWaiting);
  }
  function startWhenReady() {
    if (!container.isConnected || container.swiper) return stopWaiting();
    if (required.some(function (link) { return !link.dataset.styleReady; })) return;
    stopWaiting();
    // 测量前解除非首张的 display:none，否则 Swiper 会漏算 slide。
    container.classList.add('swiper-ready');
    try {
      initSwiper(container);
    } catch (error) {
      container.classList.remove('swiper-ready');
      console.warn('[swiper] 初始化失败，保留静态首张', error);
    }
  }
  document.addEventListener('blog:style-ready', startWhenReady);
  document.addEventListener('pjax:send', stopWaiting);
  startWhenReady();
})(function initSwiper(container) {
  var swiper = new Swiper(container, {
    passiveListeners: true,
    spaceBetween: 30,
    effect: 'fade',
    fadeEffect: {
      crossFade: true // 本地化发展：非激活 slide 强制透明，避免与下一张叠印
    },
    loop: true,
    autoplay: {
      disableOnInteraction: true,
      delay: 3000
    },
    mousewheel: true,
    // autoHeight: true,
    pagination: {
      el: '.blog-slider__pagination',
      clickable: true,
    }
  });

  var slideCount = container.querySelectorAll('.swiper-slide').length;
  console.log('[swiper] 初始化完成，slide 数量：' + slideCount);

  // 自检自愈：active 缺失或全部 slide 不可见时强制恢复，并记录现场供线上排查
  setTimeout(function () {
    try {
      var active = container.querySelector('.swiper-slide-active');
      var slides = container.querySelectorAll('.swiper-slide');
      var anyVisible = Array.prototype.some.call(slides, function (s) {
        return parseFloat(s.style.opacity || '1') > 0.05;
      });
      if (!active || !anyVisible) {
        console.warn('[swiper] 检测到异常状态，执行自愈', {
          hasActive: !!active,
          anyVisible: anyVisible,
          activeIndex: swiper.activeIndex
        });
        swiper.update();
        swiper.slideTo(0, 0);
      }
    } catch (e) {
      console.warn('[swiper] 自检异常', e);
    }
  }, 2000);

  container.onmouseenter = function () {
    swiper.autoplay.stop();
  };
  container.onmouseleave = function () {
    swiper.autoplay.start();
  };
});
