// Runs before first paint so there is no flash of the wrong theme.
try {
  var saved = localStorage.getItem('sms.theme');
  if (saved === 'light' || saved === 'dark') document.documentElement.setAttribute('data-theme', saved);
} catch (e) { /* storage blocked: follow the system setting */ }
