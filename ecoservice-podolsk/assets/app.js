document.addEventListener('DOMContentLoaded', () => {
  const drawer = document.getElementById('mobileDrawer');
  const openBtn = document.getElementById('openMenu');
  const closeBtn = document.getElementById('closeMenu');
  if (openBtn && drawer) {
    openBtn.addEventListener('click', () => drawer.classList.add('open'));
  }
  if (closeBtn && drawer) {
    closeBtn.addEventListener('click', () => drawer.classList.remove('open'));
  }
  if (drawer) {
    drawer.addEventListener('click', (e) => {
      if (e.target === drawer) drawer.classList.remove('open');
    });
  }

  document.querySelectorAll('.demo-strip button').forEach((btn) => {
    btn.addEventListener('click', () => {
      const strip = btn.closest('.demo-strip');
      if (strip) strip.style.display = 'none';
    });
  });

  // Dispatch calculator -> prefilled WhatsApp message
  const svc = document.getElementById('calcService');
  const dist = document.getElementById('calcDistrict');
  const vol = document.getElementById('calcVolume');
  const hose = document.getElementById('calcHose');
  const urg = document.getElementById('calcUrgency');
  const waBtn = document.getElementById('calcWaBtn');

  function syncCalc() {
    if (!svc || !dist || !vol || !hose || !urg || !waBtn) return;
    document.getElementById('sumService').textContent = svc.value;
    document.getElementById('sumDistrict').textContent = dist.value;
    document.getElementById('sumVolume').textContent = vol.value;
    document.getElementById('sumHose').textContent = hose.value;
    document.getElementById('sumUrgency').textContent = urg.value;
    const msg =
      'Здравствуйте! Хочу уточнить стоимость и время выезда «ЭКОСЕРВИС»:\n' +
      '— Услуга: ' + svc.value + '\n' +
      '— Район: ' + dist.value + '\n' +
      '— Объём: ' + vol.value + '\n' +
      '— Длина шланга: ' + hose.value + '\n' +
      '— Срочность: ' + urg.value;
    waBtn.href = 'https://wa.me/79637778686?text=' + encodeURIComponent(msg);
  }

  [svc, dist, vol, hose, urg].forEach((el) => {
    if (el) el.addEventListener('change', syncCalc);
  });
  syncCalc();
});
