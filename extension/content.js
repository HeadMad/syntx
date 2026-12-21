// Auto-Relay content script (Syntx Workflow)
// Смотрит на страницу чата и, когда ответ завершён и поле ввода пустое,
// вводит текст продолжения и нажимает «Отправить».
//
// Правила остановки: лимит итераций, стоп-слова (STOP_HUMAN / РАБОТА ЗАВЕРШЕНА),
// выключение галочкой в поп-апе, смена вкладки/сайта.

(() => {
  const DEFAULTS = {
    enabled: false,
    origin: '',                 // https://host сайта, где разрешено работать
    prompt: 'продолжение',
    cooldownMs: 15000,
    stableMs: 8000,
    maxIterations: 40,
    iterations: 0,
    stopWords: 'STOP_HUMAN, РАБОТА ЗАВЕРШЕНА',
    inputSelector: '',
    sendSelector: '',
    stopSelector: '',
    lastSentAt: 0,
    lockAt: 0,
    status: 'idle'
  };

  let cfg = { ...DEFAULTS };
  let loaded = false;
  let lastFp = '';
  let lastChangeAt = 0;

  const save = (patch) => chrome.storage.local.set(patch);

  function setStatus(s) {
    if (cfg.status === s) return;
    cfg.status = s;
    save({ status: s });
  }

  function isVisible(el) {
    if (!el) return false;
    const r = el.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return false;
    const st = getComputedStyle(el);
    return st.visibility !== 'hidden' && st.display !== 'none' && st.opacity !== '0';
  }

  function findInput() {
    if (cfg.inputSelector) {
      const el = document.querySelector(cfg.inputSelector);
      if (isVisible(el)) return el;
    }
    const cands = [...document.querySelectorAll('textarea, [contenteditable="true"], [contenteditable=""]')]
      .filter(isVisible);
    if (!cands.length) return null;
    cands.sort((a, b) => b.getBoundingClientRect().bottom - a.getBoundingClientRect().bottom);
    return cands[0];
  }

  function findStop() {
    if (cfg.stopSelector) {
      const el = document.querySelector(cfg.stopSelector);
      if (isVisible(el)) return el;
    }
    const btns = [...document.querySelectorAll('button')].filter(isVisible);
    return btns.find((b) =>
      /stop|останов|прерв/i.test((b.getAttribute('aria-label') || '') + ' ' + (b.getAttribute('title') || '') + ' ' + b.textContent)
    ) || null;
  }

  function findSend() {
    if (cfg.sendSelector) {
      const el = document.querySelector(cfg.sendSelector);
      if (isVisible(el)) return el;
    }
    const btns = [...document.querySelectorAll('button')].filter(isVisible);
    const byLabel = btns.find((b) =>
      /send|отправ|submit/i.test((b.getAttribute('aria-label') || '') + ' ' + (b.getAttribute('title') || '') + ' ' + b.textContent)
    );
    if (byLabel) return byLabel;
    const input = findInput();
    if (input) {
      const ir = input.getBoundingClientRect();
      const near = btns
        .filter((b) => {
          const r = b.getBoundingClientRect();
          return r.bottom > ir.top - 40 && r.bottom < ir.bottom + 60 && r.right > ir.left && r.left < ir.right + 200;
        })
        .sort((a, b) => b.getBoundingClientRect().right - a.getBoundingClientRect().right);
      if (near.length) return near[0];
    }
    return btns.find((b) => b.type === 'submit') || null;
  }

  function inputText(el) {
    if (!el) return '';
    return (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') ? el.value : el.innerText;
  }

  function setInputText(el, text) {
    if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') {
      const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
      setter.call(el, text);
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    } else {
      el.focus();
      const sel = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(el);
      sel.removeAllRanges();
      sel.addRange(range);
      document.execCommand('insertText', false, text);
      el.dispatchEvent(new InputEvent('input', { bubbles: true, data: text, inputType: 'insertText' }));
    }
  }

  function bodyText() {
    return document.body ? (document.body.innerText || '') : '';
  }

  function tick() {
    if (!loaded || !cfg.enabled) return;
    if (cfg.origin && location.origin !== cfg.origin) return;
    if (cfg.iterations >= cfg.maxIterations) { setStatus('стоп: лимит итераций'); save({ enabled: false }); return; }

    const now = Date.now();
    if (now - cfg.lockAt < 4000) return; // другая вкладка уже отправляет

    const input = findInput();
    const send = findSend();
    const stop = findStop();
    if (!input || !send) { setStatus('поле ввода не найдено'); return; }

    const busy = !!stop || send.disabled || inputText(input).trim() !== '';
    if (busy) { lastFp = ''; lastChangeAt = now; setStatus('идёт ответ'); return; }

    const text = bodyText();
    const fp = text.length + ':' + text.slice(-200);
    if (fp !== lastFp) { lastFp = fp; lastChangeAt = now; setStatus('ответ дописывается'); return; }

    if (now - lastChangeAt < cfg.stableMs) return;
    if (now - cfg.lastSentAt < cfg.cooldownMs) return;

    const tail = text.slice(-1500);
    const words = (cfg.stopWords || '').split(',').map((s) => s.trim()).filter(Boolean);
    if (words.some((w) => tail.toUpperCase().includes(w.toUpperCase()))) {
      setStatus('стоп-слово: нужен человек');
      save({ enabled: false });
      return;
    }

    setInputText(input, cfg.prompt);
    save({ lockAt: Date.now() });

    setTimeout(() => {
      const s2 = findSend();
      if (!s2 || s2.disabled) { setStatus('кнопка отправки неактивна'); return; }
      s2.click();
      cfg.iterations += 1;
      cfg.lastSentAt = Date.now();
      cfg.lockAt = Date.now();
      lastFp = '';
      lastChangeAt = Date.now();
      save({ iterations: cfg.iterations, lastSentAt: cfg.lastSentAt, lockAt: cfg.lockAt, status: 'отправлено #' + cfg.iterations });
    }, 400);
  }

  function loadCfg() {
    chrome.storage.local.get(DEFAULTS, (v) => {
      cfg = { ...DEFAULTS, ...v };
      loaded = true;
    });
  }

  chrome.storage.onChanged.addListener(loadCfg);
  loadCfg();
  setInterval(tick, 2000);
})();
