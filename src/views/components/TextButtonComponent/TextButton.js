export class TextButton {
  constructor(el, options = {}) {
    if (!(el instanceof HTMLElement) || el.tagName !== 'BUTTON') {
      throw new Error('TextButton requires a <button> element.');
    }
    this.el = el;
    this.labelEl = el.querySelector('.btn__label');
    this.spinnerEl = el.querySelector('.btn__spinner');
    this._handlers = new Map();

    const variant = el.dataset.variant || options.variant || 'secondary';
    const size = el.dataset.size || options.size || 'md';
    const block = (el.dataset.block ?? '') === 'true' || !!options.block;

    this.setVariant(variant);
    this.setSize(size);
    this.setBlock(block);

    this.el.setAttribute('aria-busy', 'false');
    if (!this.labelEl) {
      const span = document.createElement('span');
      span.className = 'btn__label';
      span.textContent = this.el.textContent?.trim() || 'Button';
      this.el.textContent = '';
      this.el.appendChild(document.createElement('span')).className='btn__spinner';
      this.el.appendChild(span);
      this.labelEl = span;
      this.spinnerEl = this.el.querySelector('.btn__spinner');
    }
  }

  /**
   * Programmatically trigger a click on the button.
   * @returns {void}
   */
  click() {
    this.el.click();
  }

  /**
   * Replace the visible text label.
   * @param {string} text
   * @returns {void}
   */
  setLabel(text) {
    if (this.labelEl) this.labelEl.textContent = String(text);
  }

  /**
   * Change the visual variant.
   * @param {Variant} variant
   * @returns {void}
   */
  setVariant(variant) {
    const variants = ['primary','secondary','danger','ghost','link'];
    if (!variants.includes(variant)) {
      throw new Error(`Invalid variant "${variant}". Allowed: ${variants.join(', ')}`);
    }
    this.el.classList.remove(...variants.map(v => `btn--${v}`));
    this.el.classList.add(`btn--${variant}`);
    this.el.dataset.variant = variant;
  }

  /**
   * Change the button size.
   * @param {Size} size
   * @returns {void}
   */
  setSize(size) {
    const sizes = ['sm','md','lg'];
    if (!sizes.includes(size)) {
      throw new Error(`Invalid size "${size}". Allowed: ${sizes.join(', ')}`);
    }
    this.el.classList.remove(...sizes.map(s => `btn--${s}`));
    this.el.classList.add(`btn--${size}`);
    this.el.dataset.size = size;
  }

  /**
   * Toggle full-width layout.
   * @param {boolean} isBlock
   * @returns {void}
   */
  setBlock(isBlock) {
    this.el.classList.toggle('btn--block', !!isBlock);
    if (isBlock) this.el.dataset.block = 'true'; else delete this.el.dataset.block;
  }

  /**
   * Enable/disable the button (mirrors aria-disabled).
   * @param {boolean} isDisabled
   * @returns {void}
   */
  setDisabled(isDisabled) {
    if (isDisabled) {
      this.el.setAttribute('disabled', 'true');
      this.el.setAttribute('aria-disabled', 'true');
    } else {
      this.el.removeAttribute('disabled');
      this.el.removeAttribute('aria-disabled');
    }
  }

  /**
   * Show or hide the loading state. Optionally set a temporary loading label.
   * @param {boolean} isLoading
   * @param {string} [loadingText] - Optional text while loading
   * @returns {void}
   */
  setLoading(isLoading, loadingText) {
    this.el.classList.toggle('btn--loading', !!isLoading);
    this.el.setAttribute('aria-busy', String(!!isLoading));
    if (typeof loadingText === 'string' && this.labelEl) {
      if (isLoading) {
        this._preloadLabel = this.labelEl.textContent;
        this.labelEl.textContent = loadingText;
      } else if (this._preloadLabel != null) {
        this.labelEl.textContent = this._preloadLabel;
        this._preloadLabel = null;
      }
    }
  }

  /**
   * Add an event listener and keep a reference for cleanup.
   * @param {string} type
   * @param {EventListener} handler
   * @returns {void}
   */
  on(type, handler) {
    this.el.addEventListener(type, handler);
    const arr = this._handlers.get(type) || [];
    arr.push(handler);
    this._handlers.set(type, arr);
  }

  /**
   * Remove all listeners and references.
   * @returns {void}
   */
  destroy() {
    for (const [type, handlers] of this._handlers.entries()) {
      handlers.forEach((h) => this.el.removeEventListener(type, h));
    }
    this._handlers.clear();
  }
}
