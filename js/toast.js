(function () {
  function ensureContainer() {
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      container.className = 'toast-container';
      container.setAttribute('aria-live', 'polite');
      document.body.appendChild(container);
    }
    return container;
  }

  function show(message, type, duration) {
    const level = type || 'success';
    const ms = typeof duration === 'number' ? duration : 2600;
    const box = document.createElement('div');
    box.className = 'toast toast--' + level;
    box.setAttribute('role', 'status');

    const text = document.createElement('span');
    text.className = 'toast__text';
    text.textContent = String(message == null ? '' : message);

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'toast__close';
    closeBtn.setAttribute('aria-label', '關閉');
    closeBtn.textContent = '×';

    box.appendChild(text);
    box.appendChild(closeBtn);
    ensureContainer().appendChild(box);

    let timer = null;
    let remaining = ms;
    let startedAt = Date.now();

    function close() {
      if (timer) clearTimeout(timer);
      if (box.parentNode) box.parentNode.removeChild(box);
    }

    function startTimer() {
      startedAt = Date.now();
      timer = setTimeout(close, remaining);
    }

    function pauseTimer() {
      if (timer) {
        clearTimeout(timer);
        timer = null;
        remaining = Math.max(0, remaining - (Date.now() - startedAt));
      }
    }

    startTimer();
    box.addEventListener('mouseenter', pauseTimer);
    box.addEventListener('mouseleave', function () {
      if (!timer) startTimer();
    });
    closeBtn.addEventListener('click', close);

    return { close: close };
  }

  window.Toast = { show: show };
})();
