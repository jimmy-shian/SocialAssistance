(function () {
  document.documentElement.classList.remove('dark');
  try { localStorage.removeItem('color-theme'); } catch (e) {}
})();
