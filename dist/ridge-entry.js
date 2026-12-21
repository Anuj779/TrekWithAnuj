'use strict';
(() => {
  const html = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');




  const poster = new Image();
  poster.src = 'assets/sahyadri-arrival.webp';

  document.addEventListener('DOMContentLoaded', () => {
    const panel = document.getElementById('ridgeEntry');
    const skip = document.getElementById('skipRidge');
    const replay = document.getElementById('replayRidge');
    const background = document.querySelectorAll('body > header, body > main, body > footer, body > .skip');
    let run = 0;
    let returnFocus;
    let timeout;
    let animations = [];

    function finish() {
      if (!html.classList.contains('ridge-arrival')) return;
      run++;
      clearTimeout(timeout);
      html.classList.remove('ridge-arrival', 'ridge-playing', 'ridge-preview');
      animations = [];
      background.forEach(el => el.inert = false);
      document.dispatchEvent(new Event('ridge-revealed'));
      returnFocus.focus({preventScroll:true});
    }
    async function play() {
      const current = ++run;
      returnFocus = replay;

      html.classList.add('ridge-preview');
      html.classList.add('ridge-arrival');
      background.forEach(el => el.inert = true);
      skip.focus({preventScroll:true});
      timeout = setTimeout(finish, 6500);
      try {
        await poster.decode();
      } catch {
        if (current === run) finish();
        return;
      }
      if (current !== run) return;
      clearTimeout(timeout);
      requestAnimationFrame(() => {
        if (current !== run) return;
        html.classList.add('ridge-playing');
        animations = panel.getAnimations({subtree:true});
        const opening = animations.find(a => a.animationName === 'ridge-opening');
        if (!opening) return finish();
        if (document.hidden) animations.forEach(a => a.pause());
        opening.finished.then(() => { if (current === run) finish(); }, () => {});
      });
    }
    document.addEventListener('visibilitychange', () => {
      for (const animation of animations) {
        if (document.hidden) animation.pause();
        else if (animation.playState === 'paused') animation.play();
      }
    });
    skip.onclick = finish;
    replay.onclick = () => play();
    document.addEventListener('keydown', e => { if (e.key === 'Escape') finish(); });
    reduced.addEventListener('change', e => { if (e.matches) finish(); });
    addEventListener('pagehide', finish);

  }, {once:true});
})();
