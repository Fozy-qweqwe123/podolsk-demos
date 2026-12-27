document.addEventListener('DOMContentLoaded', () => {
  // Persisted demo strip dismissal
  const strip = document.querySelector('.demo-strip');
  if (strip) {
    try {
      if (sessionStorage.getItem('eco_demo_strip_hidden') === '1') strip.style.display = 'none';
    } catch {}
    const closeStrip = strip.querySelector('button');
    if (closeStrip) {
      closeStrip.addEventListener('click', () => {
        strip.style.display = 'none';
        try { sessionStorage.setItem('eco_demo_strip_hidden', '1'); } catch {}
      });
    }
  }

  // Accessible click/touch dropdowns
  const navItems = Array.from(document.querySelectorAll('.nav-item')).filter((el) => el.querySelector('.dropdown'));
  function closeAllDropdowns() {
    navItems.forEach((item) => {
      item.classList.remove('open');
      const btn = item.querySelector('button.nav-link');
      if (btn) btn.setAttribute('aria-expanded', 'false');
    });
  }
  navItems.forEach((item) => {
    const btn = item.querySelector('button.nav-link');
    if (!btn) return;
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = !item.classList.contains('open');
      closeAllDropdowns();
      if (willOpen) {
        item.classList.add('open');
        btn.setAttribute('aria-expanded', 'true');
      }
    });
  });
  document.addEventListener('click', closeAllDropdowns);

  // Mobile drawer with scroll lock & Escape key
  const drawer = document.getElementById('mobileDrawer');
  const openBtn = document.getElementById('openMenu');
  const closeBtn = document.getElementById('closeMenu');
  function setDrawer(open) {
    if (!drawer) return;
    drawer.classList.toggle('open', open);
    document.body.style.overflow = open ? 'hidden' : '';
    if (openBtn) openBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (!open && openBtn) openBtn.focus();
  }
  if (openBtn) openBtn.addEventListener('click', () => setDrawer(true));
  if (closeBtn) closeBtn.addEventListener('click', () => setDrawer(false));
  if (drawer) {
    drawer.addEventListener('click', (e) => {
      if (e.target === drawer) setDrawer(false);
    });
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeAllDropdowns();
      if (drawer && drawer.classList.contains('open')) setDrawer(false);
    }
  });

  // Live price-range dispatch calculator
  const svc = document.getElementById('calcService');
  const dist = document.getElementById('calcDistrict');
  const vol = document.getElementById('calcVolume');
  const hose = document.getElementById('calcHose');
  const urg = document.getElementById('calcUrgency');
  const note = document.getElementById('calcNote');
  const waBtn = document.getElementById('calcWaBtn');
  const copyBtn = document.getElementById('calcCopyBtn');
  const priceEl = document.getElementById('sumPrice');
  const etaEl = document.getElementById('sumEta');

  const BASE_PRICES = {
    'Откачка септика / выгребной ямы': [2500, 3500],
    'Обслуживание септика (Топас и др.)': [3500, 5000],
    'Устранение засора и промывка труб': [3000, 4800],
    'Откачка автомоек, жироуловителей, ЛОС': [5000, 8500],
    'Очистка питьевого колодца': [5000, 8000],
    'Аренда / обслуживание биотуалетов': [1500, 6500],
    'Разморозка биотуалета': [2500, 4500],
  };
  const DIST_ADD = {
    'Подольск': 0,
    'Климовск': 0,
    'Щербинка': 300,
    'Домодедово': 400,
    'Чехов': 600,
    'Новая Москва / МО': 700,
  };
  const VOL_ADD = {
    'До 4 м³': 0,
    '4–8 м³': 1500,
    '8–10 м³': 2800,
    'По договору / юрлицо': -1,
  };
  const HOSE_ADD = {
    'До 15 м': 0,
    '15–30 м': 500,
    '30–40 м': 1000,
  };

  let lastMsg = '';
  function fmtRub(n) {
    return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');
  }
  function syncCalc() {
    if (!svc || !dist || !vol || !hose || !urg || !waBtn || !priceEl || !etaEl) return;
    document.getElementById('sumService').textContent = svc.value;
    document.getElementById('sumDistrict').textContent = dist.value;
    document.getElementById('sumVolume').textContent = vol.value;
    document.getElementById('sumHose').textContent = hose.value;

    const base = BASE_PRICES[svc.value] || [2500, 4000];
    const vAdd = VOL_ADD[vol.value];
    let priceLabel = '';
    if (vAdd === -1) {
      priceLabel = 'По смете / договору';
    } else {
      const add = (DIST_ADD[dist.value] || 0) + (vAdd || 0) + (HOSE_ADD[hose.value] || 0) + (urg.value === 'Срочно 24/7' ? 1000 : 0);
      priceLabel = fmtRub(base[0] + add) + ' – ' + fmtRub(base[1] + add) + '\u00a0₽';
    }
    priceEl.textContent = priceLabel;
    etaEl.textContent = urg.value === 'Срочно 24/7' ? 'Ориентир подачи: ~30–60 мин' : 'Плановый выезд в удобное окно';

    const extra = note && note.value.trim() ? '\n— Адрес / комментарий: ' + note.value.trim() : '';
    lastMsg =
      'Здравствуйте! Заявка в ООО «ЭКОСЕРВИС»:\n' +
      '— Услуга: ' + svc.value + '\n' +
      '— Район: ' + dist.value + '\n' +
      '— Объём: ' + vol.value + '\n' +
      '— Длина шланга: ' + hose.value + '\n' +
      '— Режим: ' + urg.value + '\n' +
      '— Ориентир с сайта: ' + priceLabel + extra;
    waBtn.href = 'https://wa.me/79637778686?text=' + encodeURIComponent(lastMsg);
  }

  [svc, dist, vol, hose, urg].forEach((el) => {
    if (el) el.addEventListener('change', syncCalc);
  });
  if (note) note.addEventListener('input', syncCalc);
  syncCalc();

  if (copyBtn) {
    copyBtn.addEventListener('click', () => {
      const done = () => {
        const prev = copyBtn.textContent;
        copyBtn.textContent = 'Скопировано';
        setTimeout(() => { copyBtn.textContent = prev; }, 1400);
      };
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(lastMsg).then(done).catch(done);
      } else {
        const ta = document.createElement('textarea');
        ta.value = lastMsg; ta.style.position = 'fixed'; ta.style.left = '-9999px';
        document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); done();
      }
    });
  }
});
