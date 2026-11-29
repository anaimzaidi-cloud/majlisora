// Kawalan Muzik / Music Control page (floor manager's iPad). The control panel itself lives in music-remote.js.
(function () {
  const C = window.WEDDING, lang = C.staffLang;
  document.documentElement.lang = lang;
  document.getElementById('brandSub').textContent = lang === 'en' ? 'MUSIC CONTROL' : 'KAWALAN MUZIK';
  if (API.DEMO) document.getElementById('demoTag').hidden = false;
  const key = localStorage.getItem('wedding_admin_key');
  MusicRemote.mount(document.getElementById('remote'), {
    lang,
    // Logged-in planner or a paired usher device: join the laptop's room automatically
    autoCode: async () => {
      const res = API.usherToken() ? await API.usher('musicCode') : key || API.DEMO ? await API.admin(key || 'demo', 'musicCode') : null;
      return res && res.ok ? res.code : '';
    }
  });
})();
