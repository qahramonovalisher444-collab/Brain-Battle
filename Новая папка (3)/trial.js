(() => {
  const style = document.createElement('style');
  style.textContent = '.trial-card{display:flex;align-items:center;gap:16px;background:linear-gradient(105deg,#e8f8f0,#f7fffb);border:1px solid #d8f0e4;border-radius:14px;padding:18px 22px;margin:0 0 22px}.trial-card h3{margin:0 0 4px;font-size:17px}.trial-card p:not(.eyebrow){margin:0;color:#5b7568;font-size:12px}.trial-icon{width:39px;height:39px;border-radius:11px;background:#d6f3e3;color:#22966a;display:grid;place-items:center;font-size:20px}.trial-days{margin-left:auto;text-align:center}.trial-days strong{display:block;color:#22966a;font-size:25px}.trial-days small{color:#6b8a7b;font-size:11px}';
  document.head.appendChild(style);
  const trialKey = 'brainbattle-free-trial-v1';
  const now = Date.now();
  let trial = JSON.parse(localStorage.getItem(trialKey) || 'null');
  if (!trial || now >= trial.endsAt) {
    trial = { startedAt: now, endsAt: now + 30 * 24 * 60 * 60 * 1000 };
    localStorage.setItem(trialKey, JSON.stringify(trial));
  }
  const days = Math.max(0, Math.ceil((trial.endsAt - now) / (24 * 60 * 60 * 1000)));
  const welcome = document.querySelector('.welcome');
  if (welcome && !document.querySelector('.trial-card')) {
    welcome.insertAdjacentHTML('afterend', '<div class="trial-card"><div class="trial-icon">✦</div><div><p class="eyebrow">SIZNING TARIFINGIZ</p><h3>30 kunlik bepul sinov</h3><p id="trial-copy">Barcha admin imkoniyatlari siz uchun bepul.</p></div><div class="trial-days"><strong id="trial-days">30</strong><small>kun qoldi</small></div></div>');
  }
  const daysEl = document.querySelector('#trial-days');
  const copyEl = document.querySelector('#trial-copy');
  if (daysEl) daysEl.textContent = days;
  if (copyEl) copyEl.textContent = `Bepul foydalanish ${new Date(trial.endsAt).toLocaleDateString('uz-UZ')} gacha faol.`;
})();
