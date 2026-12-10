// Runs before the page is drawn, so the chosen theme shows with no flash of the default colours.
// Open any page with ?theme=midnight (or emerald, classic, maroon, violet) to switch and remember a theme.
(function () {
  try {
    document.documentElement.classList.add('js'); // lets the stylesheet use scroll-reveal effects only when scripts run
    var themes = ['executive', 'emerald', 'classic', 'maroon', 'violet', 'midnight'];
    // one-time reset so everyone sees the new default look; they can still pick any theme afterwards
    if (localStorage.getItem('themeVersion') !== '3') { localStorage.removeItem('theme'); localStorage.setItem('themeVersion', '3'); }
    var asked = new URLSearchParams(location.search).get('theme');
    if (asked && themes.indexOf(asked) !== -1) localStorage.setItem('theme', asked);
    var saved = localStorage.getItem('theme');
    if (saved && themes.indexOf(saved) !== -1) document.documentElement.setAttribute('data-theme', saved);
  } catch (e) { /* storage blocked: the default theme is used */ }
})();
