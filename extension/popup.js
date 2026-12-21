const DEFAULTS = {
  enabled: false,
  origin: '',
  prompt: 'продолжение',
  cooldownMs: 15000,
  stableMs: 8000,
  maxIterations: 40,
  iterations: 0,
  stopWords: 'STOP_HUMAN, РАБОТА ЗАВЕРШЕНА',
  inputSelector: '',
  sendSelector: '',
  stopSelector: '',
  status: 'idle'
};

const $ = (id) => document.getElementById(id);
let tabOrigin = '';

chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
  try { tabOrigin = new URL(tabs[0].url).origin; } catch (e) { tabOrigin = ''; }
});

function render(cfg) {
  $('enabled').checked = !!cfg.enabled;
  $('origin').textContent = cfg.origin || '(не задан)';
  $('iters').textContent = cfg.iterations;
  $('max').value = cfg.maxIterations;
  $('prompt').value = cfg.prompt;
  $('cooldown').value = Math.round(cfg.cooldownMs / 1000);
  $('stable').value = Math.round(cfg.stableMs / 1000);
  $('stopWords').value = cfg.stopWords;
  $('selIn').value = cfg.inputSelector;
  $('selSend').value = cfg.sendSelector;
  $('selStop').value = cfg.stopSelector;
  $('status').textContent = cfg.status || '—';
}

function refresh() {
  chrome.storage.local.get(DEFAULTS, (cfg) => render({ ...DEFAULTS, ...cfg }));
}

chrome.storage.local.get(DEFAULTS, (cfg) => render({ ...DEFAULTS, ...cfg }));
chrome.storage.onChanged.addListener(refresh);

$('enabled').addEventListener('change', (e) => {
  chrome.storage.local.set({ enabled: e.target.checked });
});

$('useHere').addEventListener('click', () => {
  if (!tabOrigin) return;
  chrome.storage.local.set({ origin: tabOrigin }, refresh);
});

$('reset').addEventListener('click', () => {
  chrome.storage.local.set({ iterations: 0, enabled: false, status: 'сброшено' }, refresh);
});

$('save').addEventListener('click', () => {
  chrome.storage.local.set({
    prompt: $('prompt').value,
    maxIterations: Math.max(1, +$('max').value || 40),
    cooldownMs: Math.max(1, +$('cooldown').value || 15) * 1000,
    stableMs: Math.max(1, +$('stable').value || 8) * 1000,
    stopWords: $('stopWords').value,
    inputSelector: $('selIn').value.trim(),
    sendSelector: $('selSend').value.trim(),
    stopSelector: $('selStop').value.trim()
  }, () => {
    $('saved').textContent = 'сохранено ✓';
    setTimeout(() => { $('saved').textContent = ''; }, 1500);
  });
});
