(function () {
  let menuUid = 0;
  let labelUid = 0;
  let listenersBound = false;

  const CHECK_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><polyline points="20 6 9 17 4 12"/></svg>';
  const ARROW_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><polyline points="6 9 12 15 18 9"/></svg>';

  function cssEscape(value) {
    if (window.CSS && typeof window.CSS.escape === 'function') {
      return window.CSS.escape(value);
    }
    return String(value).replace(/([^\w-])/g, '\\$1');
  }

  function closeSelect(wrapper, restoreFocus) {
    if (!wrapper || !wrapper.classList.contains('open')) return;
    wrapper.classList.remove('open');
    const trigger = wrapper.querySelector('.ui-select__trigger');
    if (trigger) trigger.setAttribute('aria-expanded', 'false');
    const group = wrapper.closest('.filter-group');
    if (group) group.classList.remove('is-select-open');
    if (restoreFocus && trigger) trigger.focus();
  }

  function closeAll(exceptWrapper) {
    document.querySelectorAll('.ui-select.open').forEach(function (wrap) {
      if (wrap !== exceptWrapper) closeSelect(wrap, false);
    });
  }

  function openSelect(wrapper) {
    if (!wrapper || wrapper.classList.contains('open')) return;
    closeAll(wrapper);
    wrapper.classList.add('open');
    const trigger = wrapper.querySelector('.ui-select__trigger');
    if (trigger) trigger.setAttribute('aria-expanded', 'true');
    const group = wrapper.closest('.filter-group');
    if (group) group.classList.add('is-select-open');
  }

  function focusOption(wrapper, target) {
    const options = Array.from(wrapper.querySelectorAll('.ui-select__option:not(:disabled)'));
    if (!options.length) return;
    let el = null;
    if (target === 'selectedOrFirst') {
      el = options.find(function (o) { return o.classList.contains('is-selected'); }) || options[0];
    } else if (target === 'selectedOrLast') {
      el = options.find(function (o) { return o.classList.contains('is-selected'); }) || options[options.length - 1];
    } else if (target === 'first') {
      el = options[0];
    } else if (target === 'last') {
      el = options[options.length - 1];
    }
    if (el) el.focus();
  }

  function syncOptionsMarkup(wrapper, selectEl) {
    const listEl = wrapper.querySelector('.ui-select__options');
    if (!listEl) return;
    const opts = Array.from(selectEl.options || []);
    const sig = opts.map(function (o) {
      return o.value + '\0' + o.textContent + '\0' + (o.disabled ? '1' : '0');
    }).join('\x01');
    if (wrapper.dataset.optSig === sig) return;
    wrapper.dataset.optSig = sig;
    listEl.innerHTML = '';
    opts.forEach(function (opt) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ui-select__option';
      btn.setAttribute('role', 'option');
      btn.dataset.value = opt.value;
      btn.disabled = Boolean(opt.disabled);
      const textSpan = document.createElement('span');
      textSpan.textContent = opt.textContent;
      const checkSpan = document.createElement('span');
      checkSpan.className = 'ui-select__check';
      checkSpan.setAttribute('aria-hidden', 'true');
      checkSpan.innerHTML = CHECK_SVG;
      btn.appendChild(textSpan);
      btn.appendChild(checkSpan);
      listEl.appendChild(btn);
    });
  }

  function syncDisplay(wrapper, selectEl) {
    if (!wrapper || !selectEl) return;
    syncOptionsMarkup(wrapper, selectEl);
    const val = selectEl.value;
    const options = Array.from(selectEl.options || []);
    const activeOpt = options.find(function (o) { return o.value === val; }) || options[selectEl.selectedIndex] || options[0];
    const labelEl = wrapper.querySelector('.ui-select__label');
    if (labelEl) {
      labelEl.textContent = activeOpt ? activeOpt.textContent : '';
    }
    wrapper.querySelectorAll('.ui-select__option').forEach(function (btn) {
      const isSelected = btn.dataset.value === (activeOpt ? activeOpt.value : val);
      btn.classList.toggle('is-selected', isSelected);
      btn.setAttribute('aria-selected', String(isSelected));
    });
  }

  function selectOption(wrapper, optBtn) {
    const selectEl = wrapper.querySelector('.ui-select__native');
    if (!selectEl || !optBtn || optBtn.disabled) return;
    const nextValue = optBtn.dataset.value;
    const changed = selectEl.value !== nextValue;
    selectEl.value = nextValue;
    syncDisplay(wrapper, selectEl);
    closeSelect(wrapper, true);
    if (changed) {
      selectEl.dispatchEvent(new Event('change', { bubbles: true }));
    }
  }

  function bindLabel(selectEl, trigger) {
    if (selectEl.id) {
      const label = document.querySelector('label[for="' + cssEscape(selectEl.id) + '"]');
      if (label) {
        if (!label.id) {
          labelUid += 1;
          label.id = 'ui-select-label-' + labelUid;
        }
        trigger.setAttribute('aria-labelledby', label.id);
        if (label.dataset.uiSelectLabelBound !== '1') {
          label.dataset.uiSelectLabelBound = '1';
          const targetId = selectEl.id;
          label.addEventListener('click', function (e) {
            const target = document.getElementById(targetId);
            const wrap = target ? target.closest('.ui-select') : null;
            const btn = wrap ? wrap.querySelector('.ui-select__trigger') : null;
            if (!btn) return;
            e.preventDefault();
            btn.focus();
          });
        }
        return;
      }
    }
    const ariaLabel = selectEl.getAttribute('aria-label');
    if (ariaLabel) {
      trigger.setAttribute('aria-label', ariaLabel);
      return;
    }
    const ariaLabelledBy = selectEl.getAttribute('aria-labelledby');
    if (ariaLabelledBy) {
      trigger.setAttribute('aria-labelledby', ariaLabelledBy);
    }
  }

  function enhanceSelect(selectEl) {
    if (!selectEl || selectEl.dataset.uiSelectBound === '1') return;
    if (selectEl.multiple || Number(selectEl.getAttribute('size') || 0) > 1) return;

    selectEl.dataset.uiSelectBound = '1';
    selectEl.classList.add('ui-select__native');
    selectEl.setAttribute('tabindex', '-1');
    selectEl.setAttribute('aria-hidden', 'true');

    const wrapper = document.createElement('div');
    wrapper.className = 'ui-select';
    if (selectEl.id) {
      wrapper.dataset.selectId = selectEl.id;
    }

    const parent = selectEl.parentNode;
    if (parent) {
      parent.insertBefore(wrapper, selectEl);
    }
    wrapper.appendChild(selectEl);

    menuUid += 1;
    const menuId = 'ui-select-menu-' + menuUid;

    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'ui-select__trigger';
    trigger.setAttribute('aria-haspopup', 'listbox');
    trigger.setAttribute('aria-expanded', 'false');
    trigger.setAttribute('aria-controls', menuId);
    if (selectEl.disabled) {
      trigger.disabled = true;
    }

    const labelSpan = document.createElement('span');
    labelSpan.className = 'ui-select__label';
    const arrowSpan = document.createElement('span');
    arrowSpan.className = 'ui-select__arrow';
    arrowSpan.setAttribute('aria-hidden', 'true');
    arrowSpan.innerHTML = ARROW_SVG;
    trigger.appendChild(labelSpan);
    trigger.appendChild(arrowSpan);

    const menu = document.createElement('div');
    menu.className = 'ui-select__menu';
    menu.id = menuId;
    menu.setAttribute('role', 'listbox');

    const optionsBox = document.createElement('div');
    optionsBox.className = 'ui-select__options';
    menu.appendChild(optionsBox);

    wrapper.appendChild(trigger);
    wrapper.appendChild(menu);

    bindLabel(selectEl, trigger);
    syncDisplay(wrapper, selectEl);

    trigger.addEventListener('click', function () {
      if (trigger.disabled) return;
      if (wrapper.classList.contains('open')) {
        closeSelect(wrapper, false);
      } else {
        openSelect(wrapper);
      }
    });

    trigger.addEventListener('keydown', function (e) {
      if (trigger.disabled) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        openSelect(wrapper);
        focusOption(wrapper, 'selectedOrFirst');
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        openSelect(wrapper);
        focusOption(wrapper, 'selectedOrLast');
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (wrapper.classList.contains('open')) {
          closeSelect(wrapper, true);
        } else {
          openSelect(wrapper);
          focusOption(wrapper, 'selectedOrFirst');
        }
      }
    });

    menu.addEventListener('click', function (e) {
      const optBtn = e.target.closest('.ui-select__option');
      if (!optBtn) return;
      selectOption(wrapper, optBtn);
    });

    menu.addEventListener('keydown', function (e) {
      const options = Array.from(wrapper.querySelectorAll('.ui-select__option:not(:disabled)'));
      if (!options.length) return;
      const idx = options.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        const next = idx >= 0 && idx < options.length - 1 ? options[idx + 1] : options[0];
        next.focus();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        const prev = idx > 0 ? options[idx - 1] : options[options.length - 1];
        prev.focus();
      } else if (e.key === 'Home') {
        e.preventDefault();
        options[0].focus();
      } else if (e.key === 'End') {
        e.preventDefault();
        options[options.length - 1].focus();
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        const activeBtn = document.activeElement && document.activeElement.classList.contains('ui-select__option')
          ? document.activeElement
          : null;
        if (activeBtn) selectOption(wrapper, activeBtn);
      }
    });

    selectEl.addEventListener('change', function () {
      syncDisplay(wrapper, selectEl);
    });
  }

  function ensureDocumentListeners() {
    if (listenersBound) return;
    listenersBound = true;

    document.addEventListener('click', function (e) {
      document.querySelectorAll('.ui-select.open').forEach(function (wrap) {
        if (!wrap.contains(e.target)) {
          closeSelect(wrap, false);
        }
      });
    });

    document.addEventListener('keydown', function (e) {
      const openWrap = document.querySelector('.ui-select.open');
      if (!openWrap) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        closeSelect(openWrap, true);
      } else if (e.key === 'Tab') {
        const trigger = openWrap.querySelector('.ui-select__trigger');
        if (trigger && openWrap.contains(document.activeElement) && document.activeElement !== trigger) {
          trigger.focus();
        }
        closeSelect(openWrap, false);
      }
    }, true);
  }

  function init(container) {
    ensureDocumentListeners();
    if (container && container.tagName === 'SELECT') {
      enhanceSelect(container);
      return;
    }
    const scope = (container && typeof container.querySelectorAll === 'function') ? container : document;
    scope.querySelectorAll('select:not([data-ui-select-bound])').forEach(enhanceSelect);
  }

  function sync(selectEl) {
    if (!selectEl) return;
    if (selectEl.dataset.uiSelectBound !== '1') {
      enhanceSelect(selectEl);
      return;
    }
    const wrapper = selectEl.closest('.ui-select');
    if (wrapper) {
      syncDisplay(wrapper, selectEl);
    }
  }

  function syncAll(container) {
    const scope = (container && typeof container.querySelectorAll === 'function') ? container : document;
    scope.querySelectorAll('select').forEach(sync);
  }

  window.UiSelect = {
    init: init,
    sync: sync,
    syncAll: syncAll,
    closeAll: closeAll
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { init(document); });
  } else {
    init(document);
  }
})();
