export class ProgressIndicatorView {
    /**
     * @param {HTMLElement} element The container element for the progress indicator.
     */
    constructor(element) {
        this.element = element;
        this.progressBar = this.element.querySelector('.progress-indicator__bar');
        this.progressText = this.element.querySelector('.progress-indicator__text');

        if (!this.progressBar || !this.progressText) {
            throw new Error('ProgressIndicatorView: Invalid HTML structure. Missing .progress-indicator__bar or .progress-indicator__text');
        }
    }

    /**
     * Updates the progress bar and text.
     * @param {number} percentage The progress percentage (0-100).
     * @param {string} [text] Optional text to display. If not provided, shows the percentage.
     */
    updateProgress(percentage, text = '') {
        const clampedPercentage = Math.max(0, Math.min(100, percentage));

        this.element.classList.remove('success', 'error');
        this.progressBar.style.width = `${clampedPercentage}%`;
        this.element.setAttribute('aria-valuenow', clampedPercentage);

        this.progressText.textContent = text || `${Math.round(clampedPercentage)}%`;
    }

    /**
     * Sets the indicator to a success state.
     * @param {string} message The success message to display.
     */
    showSuccess(message) {
        this.element.classList.remove('error');
        this.element.classList.add('success');
        this.progressBar.style.width = '100%';
        this.element.setAttribute('aria-valuenow', 100);
        this.progressText.textContent = message;
    }

    /**
     * Sets the indicator to an error state.
     * @param {string} message The error message to display.
     */
    showError(message) {
        this.element.classList.remove('success');
        this.element.classList.add('error');
        this.progressText.textContent = message;
    }
}
