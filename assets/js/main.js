// Tiny helpers
(function(){
  const yearEl = document.getElementById('year');
  if(yearEl) yearEl.textContent = new Date().getFullYear();

  // Smooth scroll for internal anchors
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', (e) => {
      const href = a.getAttribute('href');
      if(!href || href === '#') return;
      const el = document.querySelector(href);
      if(!el) return;
      e.preventDefault();
      el.scrollIntoView({behavior:'smooth', block:'start'});
    });
  });
})();

// --- Google Reviews Carousel ---
(function () {
  function initCarousel(root){
    const track = root.querySelector('.gr-track');
    const slides = Array.from(root.querySelectorAll('.gr-slide'));
    const prevBtn = root.querySelector('.gr-prev');
    const nextBtn = root.querySelector('.gr-next');
    const dotsWrap = root.querySelector('.gr-dots');

    if (!track || slides.length === 0) return;

    let index = 0;
    let autoplayTimer = null;
    let isHovering = false;

    const autoplay = root.dataset.autoplay === 'true';
    const interval = parseInt(root.dataset.interval || '4500', 10);

    // Build dots
    if (dotsWrap){
      dotsWrap.innerHTML = '';
    }
    const dots = slides.map((_, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'gr-dot' + (i === 0 ? ' is-active' : '');
      b.setAttribute('aria-label', `Atsauksme ${i+1}`);
      b.addEventListener('click', () => goTo(i, true));
      dotsWrap && dotsWrap.appendChild(b);
      return b;
    });

        function getPerView(){
      return window.matchMedia('(min-width: 1000px)').matches ? 2 : 1;
    }

    function update(){
      const perView = getPerView();
      const step = 100 / perView;
      track.style.transform = `translateX(${-index * step}%)`;
      dots.forEach((d, i) => d.classList.toggle('is-active', i === index));
    }


    function goTo(i, userAction){
      index = (i + slides.length) % slides.length;
      update();
      if (userAction) restartAutoplay();
    }

    function next(userAction){ goTo(index + 1, userAction); }
    function prev(userAction){ goTo(index - 1, userAction); }

    // Buttons
    prevBtn && prevBtn.addEventListener('click', () => prev(true));
    nextBtn && nextBtn.addEventListener('click', () => next(true));

    // Autoplay
    function stopAutoplay(){
      if (autoplayTimer) clearInterval(autoplayTimer);
      autoplayTimer = null;
    }
    function startAutoplay(){
      if (!autoplay || autoplayTimer) return;
      autoplayTimer = setInterval(() => {
        if (!isHovering) next(false);
      }, interval);
    }
    function restartAutoplay(){
      stopAutoplay();
      startAutoplay();
    }

    // Pause on hover
    root.addEventListener('mouseenter', () => { isHovering = true; });
    root.addEventListener('mouseleave', () => { isHovering = false; });

    // Swipe (touch)
    let startX = 0, curX = 0, dragging = false;

    root.addEventListener('touchstart', (e) => {
      if (!e.touches || e.touches.length !== 1) return;
      dragging = true;
      startX = e.touches[0].clientX;
      curX = startX;
      stopAutoplay();
      track.style.transition = 'none';
    }, { passive: true });

    root.addEventListener('touchmove', (e) => {
      if (!dragging || !e.touches || e.touches.length !== 1) return;
      curX = e.touches[0].clientX;
      const dx = curX - startX;
      track.style.transform = `translateX(calc(${-index * 100}% + ${dx}px))`;
    }, { passive: true });

    root.addEventListener('touchend', () => {
      if (!dragging) return;
      dragging = false;

      const dx = curX - startX;
      track.style.transition = '';

      if (dx > 50) prev(true);
      else if (dx < -50) next(true);
      else update();

      startAutoplay();
    });

    window.addEventListener('resize', update);

    update();
    startAutoplay();
  }

  document.querySelectorAll('.gr-carousel').forEach(initCarousel);
})();



// =========================
// Style + palette switcher
// =========================
(function(){
  const body = document.body;
  const root = document.documentElement;
  const bar = document.querySelector('.style-tester');
  if(!bar) return;

  const styleBtns   = Array.from(bar.querySelectorAll('[data-style]'));
  const paletteBtn  = bar.querySelector('[data-action="palette"]');
  // Theme fixed to light
  document.documentElement.setAttribute('data-theme','light');


  function clamp(n,min,max){ return Math.max(min, Math.min(max,n)); }

  function hexToRgb(hex){
    const h = hex.replace('#','').trim();
    if(h.length === 3){
      const r = parseInt(h[0]+h[0],16), g=parseInt(h[1]+h[1],16), b=parseInt(h[2]+h[2],16);
      return {r,g,b};
    }
    if(h.length !== 6) return null;
    return { r: parseInt(h.slice(0,2),16), g: parseInt(h.slice(2,4),16), b: parseInt(h.slice(4,6),16) };
  }

  function rgbToHsl(r,g,b){
    r/=255; g/=255; b/=255;
    const max = Math.max(r,g,b), min = Math.min(r,g,b);
    let h=0, s=0;
    const l = (max + min) / 2;
    const d = max - min;
    if(d !== 0){
      s = d / (1 - Math.abs(2*l - 1));
      switch(max){
        case r: h = ((g - b) / d) % 6; break;
        case g: h = ((b - r) / d) + 2; break;
        case b: h = ((r - g) / d) + 4; break;
      }
      h = Math.round(h * 60);
      if(h < 0) h += 360;
    }
    return {h, s: Math.round(s*100), l: Math.round(l*100)};
  }

  function setVar(name, value){ root.style.setProperty(name, value); }

  function applyFromHex(hex){
    const rgb = hexToRgb(hex);
    if(!rgb) return;

    // Accent
    setVar('--accent-rgb', `${rgb.r},${rgb.g},${rgb.b}`);

    // Derive accent2 + backgrounds from hue
    const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
    const hue = hsl.h;

    // Accent2: slightly darker + deeper
    // We'll compute as HSL string to keep it smooth
    setVar('--accent2-rgb', `var(--accent-rgb)`); // fallback if style uses accent2 as glow, we override glow2 separately
    // Glow2: hue shift + different opacity in CSS, here keep same hue but darker:
    setVar('--glow1-rgb', `var(--accent-rgb)`);
    setVar('--glow2-rgb', `var(--accent-rgb)`);
    // pseudo "accent2" glow by mixing: just reuse accent but CSS uses lower opacity; still looks good

    // Background + surfaces (big visual impact)
      setVar('--bg',   `hsl(${hue} 45% 96%)`);
      setVar('--bg2',  `hsl(${hue} 55% 99%)`);
      setVar('--card', `rgba(255,255,255,.78)`);
      // Top/bottom gradient tones
      setVar('--bgTop',    `hsl(${hue} 55% 98%)`);
      setVar('--bgBottom', `hsl(${hue} 55% 98%)`);
      // Text tones
      setVar('--text',  `#0f1424`);
      setVar('--muted', `rgba(15,20,36,.72)`);
      setVar('--line',  `rgba(15,20,36,.10)`);
    } else {
      setVar('--bg',   `hsl(${hue} 35% 7%)`);
      setVar('--bg2',  `hsl(${hue} 42% 10%)`);
      setVar('--card', `hsl(${hue} 35% 12%)`);
      // Top/bottom gradient tones
      setVar('--bgTop',    `hsl(${hue} 40% 5%)`);
      setVar('--bgBottom', `hsl(${hue} 45% 6%)`);
      setVar('--text',  `#eaf0ff`);
      setVar('--muted', `rgba(234,240,255,.75)`);
      setVar('--line',  `rgba(255,255,255,.10)`);
    }

    // Mark active swatch
    swatches.forEach(s => s.classList.toggle('is-active', (s.dataset.color || '').toLowerCase() === hex.toLowerCase()));
  }

  function clearCustom(){
    root.style.removeProperty('--accent-rgb');
    root.style.removeProperty('--accent2-rgb');
    root.style.removeProperty('--glow1-rgb');
    root.style.removeProperty('--glow2-rgb');
    root.style.removeProperty('--bg');
    root.style.removeProperty('--bg2');
    root.style.removeProperty('--card');
    root.style.removeProperty('--bgTop');
    root.style.removeProperty('--bgBottom');
  }

  function setStyle(n){
    for(let i=1;i<=5;i++) body.classList.remove('style-'+i);
    body.classList.add('style-'+n);
    localStorage.setItem(STYLE_KEY, String(n));
    styleBtns.forEach(b => b.classList.toggle('is-active', b.dataset.style === String(n)));
  }

  function setPalette(n){
    for(let i=1;i<=4;i++) body.classList.remove('palette-'+i);
    body.classList.add('palette-'+n);
    localStorage.setItem(PAL_KEY, String(n));
  }

  function randomHex(){
    const h = Math.floor(Math.random()*360);
    // vivid but not neon
    return hslToHex(h, 78, 52);
  }

  function hslToHex(h,s,l){
    s/=100; l/=100;
    const c = (1 - Math.abs(2*l - 1))*s;
    const x = c*(1 - Math.abs((h/60)%2 - 1));
    const m = l - c/2;
    let r=0,g=0,b=0;
    if(0<=h && h<60){ r=c; g=x; b=0; }
    else if(60<=h && h<120){ r=x; g=c; b=0; }
    else if(120<=h && h<180){ r=0; g=c; b=x; }
    else if(180<=h && h<240){ r=0; g=x; b=c; }
    else if(240<=h && h<300){ r=x; g=0; b=c; }
    else { r=c; g=0; b=x; }
    const R = Math.round((r+m)*255), G=Math.round((g+m)*255), B=Math.round((b+m)*255);
    const toHex = (v)=>v.toString(16).padStart(2,'0');
    return '#'+toHex(R)+toHex(G)+toHex(B);
  }

  // Wire: style buttons
  styleBtns.forEach(btn => btn.addEventListener('click', () => setStyle(parseInt(btn.dataset.style,10))));

  // Wire: palette button cycles (affects bg + card now)
  if(paletteBtn){
    paletteBtn.addEventListener('click', () => {
      const cur = parseInt(localStorage.getItem(PAL_KEY) || '1', 10);
      const next = (isNaN(cur) ? 1 : cur) % 4 + 1;
      setPalette(next);

      // if custom color exists, re-apply it (it overrides palette)
      const savedHex = (localStorage.getItem(COLOR_KEY) || '').trim();
      if(savedHex) applyFromHex(savedHex);
    });
  }

  // Wire: swatches
  swatches.forEach(s => {
    s.addEventListener('click', () => {
      const hex = (s.dataset.color || '').trim();
      if(!hex) return;
      localStorage.setItem(COLOR_KEY, hex);
      if(colorInput) colorInput.value = hex;
      applyFromHex(hex);
    });
  });

  // Wire: color picker
  if(colorInput){
    colorInput.addEventListener('input', () => {
      const hex = colorInput.value;
      localStorage.setItem(COLOR_KEY, hex);
      applyFromHex(hex);
    });
  }

  
  // Wire: theme toggle (light/dark) — affects whole page
    function updateThemeBtn(){
    }
    updateThemeBtn();


      // Re-apply current palette/custom color so bg recalculates for theme
      const savedHex = (localStorage.getItem(COLOR_KEY) || '').trim();
      if(savedHex){
        applyFromHex(savedHex);
      } else {
        // no custom color: just re-set palette class (CSS handles light overrides)
        const cur = parseInt(localStorage.getItem(PAL_KEY) || '1', 10);
        setPalette(isNaN(cur) ? 1 : ((cur-1)%4)+1);
      }
      updateThemeBtn();
    });
  }

// Wire: random
  if(randomBtn){
    randomBtn.addEventListener('click', () => {
      const hex = randomHex();
      localStorage.setItem(COLOR_KEY, hex);
      if(colorInput) colorInput.value = hex;
      applyFromHex(hex);
    });
  }

  // Restore saved
  const savedStyle = parseInt(localStorage.getItem(STYLE_KEY) || '1', 10);
  const savedPal   = parseInt(localStorage.getItem(PAL_KEY)   || '1', 10);
  setStyle(isNaN(savedStyle) ? 1 : clamp(savedStyle,1,5));
  setPalette(isNaN(savedPal) ? 1 : ((savedPal-1)%4)+1);

  const savedHex = (localStorage.getItem(COLOR_KEY) || '').trim();
  if(savedHex){
    if(colorInput) colorInput.value = savedHex;
    applyFromHex(savedHex);
  }
})();


