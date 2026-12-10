// HTTPSまたはlocalhostでオフライン起動を準備する。
(async () => {
  const status = document.getElementById('pwa-status');
  if (!('serviceWorker' in navigator) || !window.isSecureContext) {
    status.textContent = 'v2.1.1 · 端末内保存（オフライン起動にはHTTPSが必要）'; return;
  }
  try {
    await navigator.serviceWorker.register('./sw.js');
    await navigator.serviceWorker.ready;
    status.textContent = 'v2.1.1 · 端末内保存 · オフライン準備完了';
  } catch (e) { console.error(e); status.textContent = 'v2.1.1 · 端末内保存（オフライン準備失敗）'; }
})();
