(function () {
  const params = new URLSearchParams(window.location.search);
  const qaP = params.has('p') ? clamp(parseFloat(params.get('p')), 0, 1) : null;
  const isScreenshot = params.get('screenshot') === '1';
  const forceReduced = params.get('reducedMotion') === '1';
  const initialModal = params.get('modal');

  const prefersReduced =
    forceReduced ||
    (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const isFinePointer =
    window.matchMedia && window.matchMedia('(pointer: fine)').matches && !prefersReduced;

  // Spine center % of s2-wipe.webp (overridden automatically if layer metadata tuned)
  const WIPE_SPINE_HALF_PCT = 14.0;

  const els = {
    loader: document.getElementById('stageLoader'),
    header: document.getElementById('cornerHeader'),
    backToTop: document.getElementById('backToTop'),
    openPriceBtn: document.getElementById('openPriceBtn'),
    openBookingBtn: document.getElementById('openBookingBtn'),
    priceDialog: document.getElementById('priceDialog'),
    bookingDialog: document.getElementById('bookingDialog'),
    scrollTrack: document.getElementById('scrollTrack'),
    s1: document.getElementById('scene1'),
    s1Scene: document.getElementById('s1Scene'),
    s1Near: document.getElementById('s1Near'),
    coverTitle: document.getElementById('coverTitle'),
    s2: document.getElementById('scene2'),
    s2Scene: document.getElementById('s2Scene'),
    s2Mid: document.getElementById('s2Mid'),
    s2Near: document.getElementById('s2Near'),
    s2Copy: document.getElementById('s2Copy'),
    s3: document.getElementById('scene3'),
    s3Scene: document.getElementById('s3Scene'),
    s3Mid: document.getElementById('s3Mid'),
    s3Copy: document.getElementById('s3Copy'),
    wipeColumn: document.getElementById('wipeColumn'),
    s2Wipe: document.getElementById('s2Wipe'),
    s4: document.getElementById('scene4'),
    s4Scene: document.getElementById('s4Scene'),
    s4Mid: document.getElementById('s4Mid'),
    s4Copy: document.getElementById('s4Copy'),
    wipeDoors: document.getElementById('wipeDoors'),
    s3DoorLeft: document.getElementById('s3DoorLeft'),
    s3DoorRight: document.getElementById('s3DoorRight'),
    s5: document.getElementById('scene5'),
    s5Scene: document.getElementById('s5Scene'),
    s5Mid: document.getElementById('s5Mid'),
    s5Copy: document.getElementById('s5Copy')
  };

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function seg(p, start, end) {
    return clamp((p - start) / Math.max(end - start, 0.0001), 0, 1);
  }

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function setLayerTransform(el, txPct, tyPct, scale) {
    if (!el) return;
    el.style.transform =
      'translate(calc(-50% + ' + txPct.toFixed(3) + '%), calc(-50% + ' + tyPct.toFixed(3) + '%)) scale(' + scale.toFixed(4) + ')';
  }

  function setActive(el, active) {
    if (!el) return;
    el.classList.toggle('is-active', active);
  }

  function setCopyOpacity(el, opacity, tyPx) {
    if (!el) return;
    el.style.opacity = opacity.toFixed(3);
    el.style.transform = prefersReduced ? 'none' : 'translateY(' + tyPx.toFixed(1) + 'px)';
    el.style.pointerEvents = opacity > 0.35 ? 'auto' : 'none';
  }

  function fadeBand(p, inStart, inEnd, outStart, outEnd) {
    if (p < inStart || p > outEnd) return 0;
    if (p < inEnd) return easeOutCubic(seg(p, inStart, inEnd));
    if (p > outStart) return 1 - easeInOutCubic(seg(p, outStart, outEnd));
    return 1;
  }

  let pointerX = 0;
  let pointerY = 0;
  let targetPtrX = 0;
  let targetPtrY = 0;
  let targetP = qaP !== null ? qaP : 0;
  let currentP = targetP;
  let rafId = null;

  function scrollProgressFromWindow() {
    const maxScroll = Math.max(1, els.scrollTrack.offsetHeight - window.innerHeight);
    return clamp(window.scrollY / maxScroll, 0, 1);
  }

  function render(p, px, py) {
    const pm = prefersReduced ? 0 : 1;
    const mx = pm * px;
    const my = pm * py;

    // Minimal corner header hidden at cover (p=0), revealed once scrolling begins
    const showHeader = p > 0.04;
    if (els.header) {
      els.header.classList.toggle('is-visible', showHeader);
      if (showHeader) {
        els.header.removeAttribute('inert');
      } else {
        els.header.setAttribute('inert', '');
      }
    }

    // Scene 1: Cover Entrance (0.00 - 0.24)
    const s1Visible = p < 0.24;
    setActive(els.s1, s1Visible);
    if (s1Visible) {
      const tOut = easeInOutCubic(seg(p, 0.05, 0.23));
      const fadeOut = 1 - easeInOutCubic(seg(p, 0.13, 0.23));
      els.s1.style.opacity = fadeOut.toFixed(3);
      setLayerTransform(els.s1Scene, mx * -0.9, lerp(0, -3.5, tOut) * pm + my * -0.5, lerp(1.0, 1.12, tOut * pm));
      // Near noren curtain & doorway frame: outward-safe tuck, pushes up and zooms forward
      const norenLift = lerp(0, -36, tOut) * pm;
      const norenScale = lerp(1.02, 1.5, tOut * pm);
      setLayerTransform(els.s1Near, mx * 2.2, norenLift + Math.min(0, my * 1.1), norenScale);

      const titleFade = 1 - easeOutCubic(seg(p, 0.03, 0.15));
      els.coverTitle.style.opacity = titleFade.toFixed(3);
      els.coverTitle.style.transform =
        'translate(' + (mx * 0.6).toFixed(2) + '%, ' + (lerp(0, 10, tOut) * pm + my * 0.4).toFixed(2) + '%)';
    }

    // Scene 2: Main Floor & Cut (0.08 - 0.50)
    const s2Visible = p >= 0.08 && p < 0.50;
    setActive(els.s2, s2Visible);
    if (s2Visible) {
      const t2 = seg(p, 0.14, 0.46);
      setLayerTransform(els.s2Scene, lerp(0.5, -1.5, t2) * pm + mx * -0.9, my * -0.45, lerp(1.02, 1.09, t2 * pm));
      // Bottom-right counter corner: clamp inward left/up off edges, freely tuck outward right/down
      const m2x = Math.max(0, lerp(3.5, -0.5, t2) * pm) + mx * 1.3;
      const m2y = Math.max(0, lerp(5.5, 0.0, t2) * pm) + my * 0.9;
      setLayerTransform(els.s2Mid, m2x, m2y, 1.04);
      // Top-right pendant lamp: fast near-lens motion
      const n2x = lerp(2.0, -3.5, t2) * pm + mx * 2.2;
      const n2y = Math.min(0, lerp(-1.5, -0.2, t2) * pm + my * 1.2);
      setLayerTransform(els.s2Near, n2x, n2y, 1.05);

      const c2 = fadeBand(p, 0.21, 0.27, 0.37, 0.41);
      setCopyOpacity(els.s2Copy, c2, lerp(20, 0, c2));
    }

    // Concrete Column Wipe (0.39 - 0.50): slides right (+72%) -> left (-72%)
    const wipeActive = p >= 0.39 && p <= 0.50;
    setActive(els.wipeColumn, wipeActive);
    let s3ClipLeftPct = 0;
    if (wipeActive) {
      const tw = easeInOutCubic(seg(p, 0.39, 0.50));
      const colCenterPct = lerp(120, -20, tw);
      // Shift image relative to centered 50%
      const shiftX = colCenterPct - 50;
      setLayerTransform(els.s2Wipe, shiftX, 0, 1.08);
      // Lock Scene 3 reveal strictly inside the solid opaque concrete pillar spine
      s3ClipLeftPct = clamp(colCenterPct, 0, 100);
    }

    // Scene 3: Steel & Royal Shave Workbench (strictly >= 0.395, culled at closed doors >= 0.665)
    const s3Visible = p >= 0.395 && p < 0.665;
    setActive(els.s3, s3Visible);
    if (s3Visible) {
      els.s3.style.clipPath = wipeActive ? 'inset(0 0 0 ' + s3ClipLeftPct.toFixed(2) + '%)' : 'none';
      const t3 = seg(p, 0.44, 0.66);
      setLayerTransform(els.s3Scene, lerp(-1.2, 1.0, t3) * pm + mx * -0.8, my * -0.4, lerp(1.02, 1.08, t3 * pm));
      // Bottom-left shears: clamp inward right/up so bottom-left edges stay offscreen
      const m3x = Math.min(0, lerp(-3.0, 0.0, t3) * pm) + mx * 1.4;
      const m3y = Math.max(0, lerp(4.5, 0.0, t3) * pm) + my * 0.9;
      setLayerTransform(els.s3Mid, m3x, m3y, 1.05);

      const c3 = fadeBand(p, 0.48, 0.53, 0.59, 0.63);
      setCopyOpacity(els.s3Copy, c3, lerp(20, 0, c3));
    }

    // Symmetrical Sliding Doors Wipe (0.615 - 0.725): seals cleanly at p = 0.665
    const doorsActive = p >= 0.615 && p <= 0.725;
    setActive(els.wipeDoors, doorsActive);
    if (doorsActive) {
      let doorOpen = 0; // 0 = completely closed/sealed, 1 = completely offscreen
      if (p < 0.665) {
        doorOpen = 1 - easeInOutCubic(seg(p, 0.615, 0.665));
      } else {
        doorOpen = easeInOutCubic(seg(p, 0.67, 0.725));
      }
      const offset = doorOpen * 104;
      els.s3DoorLeft.style.transform = 'translateX(' + (-offset).toFixed(3) + '%)';
      els.s3DoorRight.style.transform = 'translateX(' + offset.toFixed(3) + '%)';
    }

    // Scene 4: PS-Zone Lounge (strictly >= 0.665 behind closed doors, culled past 0.91)
    const s4Visible = p >= 0.665 && p < 0.91;
    setActive(els.s4, s4Visible);
    if (s4Visible) {
      const t4 = seg(p, 0.69, 0.88);
      setLayerTransform(els.s4Scene, lerp(0.8, -1.2, t4) * pm + mx * -0.9, my * -0.45, lerp(1.02, 1.08, t4 * pm));
      // Bottom-right coffee table & controllers
      const m4x = Math.max(0, lerp(3.5, 0.0, t4) * pm) + mx * 1.4;
      const m4y = Math.max(0, lerp(5.0, 0.0, t4) * pm) + my * 0.9;
      setLayerTransform(els.s4Mid, m4x, m4y, 1.04);

      const c4 = fadeBand(p, 0.70, 0.74, 0.81, 0.85);
      setCopyOpacity(els.s4Copy, c4, lerp(20, 0, c4));
    }

    // Scene 5: Finale Vista (strictly >= 0.84, directional architectural reveal)
    const s5Visible = p >= 0.84;
    setActive(els.s5, s5Visible);
    if (s5Visible) {
      const tr = easeInOutCubic(seg(p, 0.84, 0.90));
      els.s5.style.clipPath = tr < 1 ? 'inset(0 ' + ((1 - tr) * 100).toFixed(2) + '% 0 0)' : 'none';
      const t5 = seg(p, 0.86, 1.0);
      setLayerTransform(els.s5Scene, lerp(-1.0, 0.4, t5) * pm + mx * -0.7, my * -0.35, lerp(1.03, 1.06, t5 * pm));
      // Bottom-right honed basalt ledge
      const m5x = Math.max(0, lerp(2.5, 0.0, t5) * pm) + mx * 1.2;
      const m5y = Math.max(0, lerp(4.0, 0.0, t5) * pm) + my * 0.8;
      setLayerTransform(els.s5Mid, m5x, m5y, 1.04);

      const c5 = easeOutCubic(seg(p, 0.87, 0.92));
      setCopyOpacity(els.s5Copy, c5, lerp(18, 0, c5));
    }
  }

  function tick() {
    if (qaP !== null || isScreenshot) {
      currentP = targetP;
      pointerX = 0;
      pointerY = 0;
    } else {
      currentP += (targetP - currentP) * 0.14;
      pointerX += (targetPtrX - pointerX) * 0.08;
      pointerY += (targetPtrY - pointerY) * 0.08;
    }
    render(currentP, pointerX, pointerY);

    const stillMoving =
      Math.abs(targetP - currentP) > 0.0004 ||
      Math.abs(targetPtrX - pointerX) > 0.001 ||
      Math.abs(targetPtrY - pointerY) > 0.001;

    if (stillMoving && qaP === null && !isScreenshot) {
      rafId = requestAnimationFrame(tick);
    } else {
      rafId = null;
    }
  }

  function requestTick() {
    if (rafId === null) {
      rafId = requestAnimationFrame(tick);
    }
  }

  window.addEventListener(
    'scroll',
    function () {
      if (qaP !== null) return;
      targetP = scrollProgressFromWindow();
      requestTick();
    },
    { passive: true }
  );

  if (isFinePointer && qaP === null && !isScreenshot) {
    window.addEventListener(
      'pointermove',
      function (e) {
        targetPtrX = (e.clientX / window.innerWidth - 0.5) * 2;
        targetPtrY = (e.clientY / window.innerHeight - 0.5) * 2;
        requestTick();
      },
      { passive: true }
    );
  }

  if (els.backToTop) {
    els.backToTop.addEventListener('click', function (e) {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' });
    });
  }

  // =========================================================================
  // Interactive Dialogs & Katana Booking Calculator
  // =========================================================================
  const BRANCHES = {
    kirova: {
      address: 'Подольск, ул. Кирова, 40',
      rating: '5.0 на Яндекс Картах, 130+ оценок'
    },
    shcheglova: {
      address: 'Подольск, ул. Щеглова, 2/49',
      rating: '4.4 на Яндекс Картах'
    },
    vatutina: {
      address: 'Подольск, ул. Ватутина, 49',
      rating: 'Филиал в Подольске'
    }
  };

  const SERVICES = {
    haircut: { name: 'Мужская стрижка', price: 800, isFrom: true, includesBeard: false, includesShave: false },
    scissors: { name: 'Стрижка ножницами', price: 1000, isFrom: false, includesBeard: false, includesShave: false },
    combo: { name: 'Комбо: стрижка + борода', price: 1400, isFrom: false, includesBeard: true, includesShave: false },
    beard: { name: 'Оформление бороды', price: 600, isFrom: false, includesBeard: true, includesShave: false },
    kids: { name: 'Детская стрижка', price: 700, isFrom: false, includesBeard: false, includesShave: false },
    shave: { name: 'Королевское бритьё', price: 1000, isFrom: false, includesBeard: false, includesShave: true }
  };

  const state = {
    branch: 'kirova',
    service: 'haircut',
    beard: false,
    shave: false,
    time: 'Сегодня'
  };

  const addonBeard = document.getElementById('addonBeard');
  const addonShave = document.getElementById('addonShave');
  const addonBeardRow = document.getElementById('addonBeardRow');
  const addonShaveRow = document.getElementById('addonShaveRow');
  const addonBeardHint = document.getElementById('addonBeardHint');
  const addonShaveHint = document.getElementById('addonShaveHint');
  const sumBranchAddress = document.getElementById('sumBranchAddress');
  const sumBranchMeta = document.getElementById('sumBranchMeta');
  const sumRows = document.getElementById('sumRows');
  const sumTotal = document.getElementById('sumTotal');
  const waCta = document.getElementById('waCta');
  const copyBtn = document.getElementById('copyBtn');

  let currentMessage = '';
  let copyTimer = null;

  function formatRub(amount, isFrom) {
    const grouped = String(amount).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00A0');
    return (isFrom ? 'от\u00A0' : '') + grouped + '\u00A0₽';
  }

  function renderBooking() {
    const svc = SERVICES[state.service];
    const branch = BRANCHES[state.branch];

    if (svc.includesBeard) {
      state.beard = false;
      addonBeard.checked = false;
      addonBeard.disabled = true;
      addonBeardRow.classList.add('is-disabled');
      addonBeardHint.textContent = 'Уже входит в выбранную услугу';
    } else {
      addonBeard.disabled = false;
      addonBeardRow.classList.remove('is-disabled');
      addonBeardHint.textContent = 'Геометрия и ровные контуры';
    }

    if (svc.includesShave) {
      state.shave = false;
      addonShave.checked = false;
      addonShave.disabled = true;
      addonShaveRow.classList.add('is-disabled');
      addonShaveHint.textContent = 'Уже входит в выбранную услугу';
    } else {
      addonShave.disabled = false;
      addonShaveRow.classList.remove('is-disabled');
      addonShaveHint.textContent = 'Классический ритуал с распариванием';
    }

    sumBranchAddress.textContent = branch.address;
    sumBranchMeta.textContent = branch.rating + '. Ежедневно 10:00-22:00.';

    let total = svc.price;
    const rows = [{ label: svc.name, value: formatRub(svc.price, svc.isFrom) }];
    if (state.beard) {
      total += 600;
      rows.push({ label: 'Оформление бороды', value: formatRub(600, false) });
    }
    if (state.shave) {
      total += 1000;
      rows.push({ label: 'Королевское бритьё', value: formatRub(1000, false) });
    }
    rows.push({ label: 'Удобное время', value: state.time });

    sumRows.textContent = '';
    rows.forEach(function (r) {
      const item = document.createElement('div');
      item.className = 'sum-item';
      const l = document.createElement('span');
      l.className = 'sum-item-label';
      l.textContent = r.label;
      const v = document.createElement('span');
      v.className = 'sum-item-value';
      v.textContent = r.value;
      item.appendChild(l);
      item.appendChild(v);
      sumRows.appendChild(item);
    });

    const totalText = formatRub(total, svc.isFrom);
    sumTotal.textContent = totalText;

    const servicesList = [svc.name];
    if (state.beard) servicesList.push('Оформление бороды');
    if (state.shave) servicesList.push('Королевское бритьё');

    currentMessage = [
      'Здравствуйте! Хочу записаться в барбершоп «Катана».',
      'Филиал: ' + branch.address,
      'Услуги: ' + servicesList.join(', '),
      'Удобное время: ' + state.time,
      'Ориентировочный расчёт: ' + totalText.replace(/\u00A0/g, ' ')
    ].join('\n');

    waCta.href = 'https://wa.me/79999252626?text=' + encodeURIComponent(currentMessage);

    document.querySelectorAll('input[name="branch"]').forEach(function (i) {
      i.checked = i.value === state.branch;
    });
    document.querySelectorAll('input[name="service"]').forEach(function (i) {
      i.checked = i.value === state.service;
    });
  }

  function openDialog(dlg) {
    if (dlg && typeof dlg.showModal === 'function' && !dlg.open) {
      dlg.showModal();
    }
  }

  function closeDialog(dlg) {
    if (dlg && dlg.open) {
      dlg.close();
    }
  }

  if (els.openPriceBtn) {
    els.openPriceBtn.addEventListener('click', function () {
      openDialog(els.priceDialog);
    });
  }
  if (els.openBookingBtn) {
    els.openBookingBtn.addEventListener('click', function () {
      renderBooking();
      openDialog(els.bookingDialog);
    });
  }

  document.querySelectorAll('[data-open-price]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      openDialog(els.priceDialog);
    });
  });

  document.querySelectorAll('[data-open-booking]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      const key = btn.dataset.openBooking;
      if (SERVICES[key]) state.service = key;
      renderBooking();
      openDialog(els.bookingDialog);
    });
  });

  document.querySelectorAll('[data-open-branch]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      const key = btn.dataset.openBranch;
      if (BRANCHES[key]) state.branch = key;
      renderBooking();
      openDialog(els.bookingDialog);
    });
  });

  document.querySelectorAll('[data-pick-service]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      const key = btn.dataset.pickService;
      if (SERVICES[key]) state.service = key;
      closeDialog(els.priceDialog);
      renderBooking();
      openDialog(els.bookingDialog);
    });
  });

  document.querySelectorAll('[data-close-dialog]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      closeDialog(document.getElementById(btn.dataset.closeDialog));
    });
  });

  [els.priceDialog, els.bookingDialog].forEach(function (dlg) {
    if (!dlg) return;
    dlg.addEventListener('click', function (e) {
      if (e.target === dlg) closeDialog(dlg);
    });
  });

  document.querySelectorAll('input[name="branch"]').forEach(function (i) {
    i.addEventListener('change', function () {
      if (i.checked) {
        state.branch = i.value;
        renderBooking();
      }
    });
  });
  document.querySelectorAll('input[name="service"]').forEach(function (i) {
    i.addEventListener('change', function () {
      if (i.checked) {
        state.service = i.value;
        renderBooking();
      }
    });
  });
  document.querySelectorAll('input[name="time"]').forEach(function (i) {
    i.addEventListener('change', function () {
      if (i.checked) {
        state.time = i.value;
        renderBooking();
      }
    });
  });
  addonBeard.addEventListener('change', function () {
    state.beard = addonBeard.checked;
    renderBooking();
  });
  addonShave.addEventListener('change', function () {
    state.shave = addonShave.checked;
    renderBooking();
  });

  copyBtn.addEventListener('click', function () {
    const done = function () {
      copyBtn.textContent = 'Заявка скопирована';
      clearTimeout(copyTimer);
      copyTimer = setTimeout(function () {
        copyBtn.textContent = 'Скопировать заявку';
      }, 2200);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(currentMessage).then(done).catch(function () {});
    }
  });

  // Boot sequence & QA readiness
  renderBooking();
  render(currentP, 0, 0);

  function waitImg(img) {
    if (!img || (img.complete && img.naturalWidth > 0)) return Promise.resolve();
    return new Promise(function (resolve) {
      const done = function () { resolve(); };
      img.addEventListener('load', done, { once: true });
      img.addEventListener('error', done, { once: true });
      setTimeout(done, 4000);
    });
  }

  function finishBoot() {
    if (isScreenshot && els.loader) {
      els.loader.style.display = 'none';
    } else if (els.loader) {
      els.loader.classList.add('is-done');
    }

    if (initialModal === 'booking') {
      openDialog(els.bookingDialog);
    } else if (initialModal === 'price') {
      openDialog(els.priceDialog);
    }

    // Warm-decode remaining layers asynchronously after Beat 0 boots
    if (!isScreenshot) {
      document.querySelectorAll('.stage img').forEach(function (img) {
        if (img.decode) {
          img.decode().catch(function () {});
        }
      });
    }

    requestAnimationFrame(function () {
      render(currentP, 0, 0);
      requestAnimationFrame(function () {
        document.body.id = 'screenshot-ready';
      });
    });
  }

  const criticalImgs = [els.s1Scene, els.s1Near];
  if (qaP !== null) {
    document.querySelectorAll('.stage img').forEach(function (im) {
      criticalImgs.push(im);
    });
  }

  const fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  Promise.all([fontsReady].concat(criticalImgs.map(waitImg))).then(finishBoot);
})();
