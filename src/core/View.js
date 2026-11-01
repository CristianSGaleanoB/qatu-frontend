/**
 * Base class for all views in the MVVM architecture.
 * Handles template rendering, data binding, and event handling.
 */
export class View {
    constructor(viewModel) {
        this.viewModel = viewModel;
        this.element = null;
        this.bindings = [];
        this.templateUrl = null;
    }

    /**
     * Renders the view by fetching template and setting up bindings.
     * @param {HTMLElement} container - Container element to render into
     */
    async render(container) {
        this.container = container;
        let template;
        if (this.templateUrl) {
            const response = await fetch(this.templateUrl);
            if (!response.ok) {
                throw new Error(`Failed to fetch template from ${this.templateUrl}`);
            }
            template = await response.text();
        } else {
            template = await this.getTemplate();
        }

        container.innerHTML = template;
        this.element = Array.from(container.children).find(el => el.tagName !== 'SCRIPT');

        this.bindData();
        this.bindEvents();
    }

    /**
     * Gets the template HTML for this view.
     * Must be implemented by subclasses if no templateUrl is provided.
     * @returns {string} Template HTML
     */
    getTemplate() {
        if (!this.templateUrl) {
            throw new Error('getTemplate() must be implemented or a templateUrl must be provided');
        }
        return '';
    }

    /**
     * Binds DOM events to ViewModel commands using data-command attributes.
     * Supports custom event types via data-event attribute.
     */
    bindEvents() {
        if (!this.element) {
            console.warn('[View] No element found to bind events to');
            return;
        }
        const commandElements = this.element.querySelectorAll('[data-command]');
        console.log(`[View] Found ${commandElements.length} elements with data-command in ${this.constructor.name}`);

        commandElements.forEach(el => {
            const commandName = el.dataset.command;
            const eventType = el.dataset.event || 'click';
            console.log(`[View] Binding '${eventType}' for command '${commandName}'`);

            el.addEventListener(eventType, (e) => {
                e.preventDefault();
                console.log(`[View] Event '${eventType}' triggered for command '${commandName}'`);
                if (this.viewModel.commands[commandName]) {
                    this.viewModel.executeCommand(commandName, e);
                } else {
                    console.warn(`[View] Command '${commandName}' not found in ViewModel`);
                }
            });
        });
    }

    /**
     * Binds ViewModel state to DOM elements using data-bind attributes.
     * Supports one-way and two-way binding modes.
     */
    bindData() {
        if (!this.element) return;
        const bindElements = this.element.querySelectorAll('[data-bind]');

        bindElements.forEach(el => {
            const bindKey = el.dataset.bind;
            const [mainKey, ...nestedKeys] = bindKey.split('.');

            const updateView = (state) => {
                let newValue;
                if (nestedKeys.length > 0) {
                    newValue = nestedKeys.reduce((obj, key) => obj?.[key], state[mainKey]);
                } else {
                    newValue = state[mainKey];
                }

                if (el.tagName === 'IMG') {
                    if (newValue) el.src = newValue;
                } else if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
                    if (el.value !== newValue) {
                        el.value = newValue || '';
                    }
                } else {
                    el.textContent = newValue || '';
                }
            };

            // Subscribe to changes in the main object (e.g., 'user')
            this.viewModel.subscribe(mainKey, (newState) => {
                const updatedState = { ...this.viewModel.getState(), [mainKey]: newState };
                updateView(updatedState);
            });

            // Initial update
            updateView(this.viewModel.getState());

            if (el.dataset.bindMode === 'two-way' && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA')) {
                el.addEventListener('input', (e) => {
                    if (nestedKeys.length > 0) {
                        const stateToUpdate = { ...this.viewModel.getState(mainKey) };
                        let current = stateToUpdate;
                        nestedKeys.slice(0, -1).forEach(key => {
                            if (!current[key]) current[key] = {};
                            current = current[key];
                        });
                        current[nestedKeys.slice(-1)[0]] = e.target.value;
                        this.viewModel.setState(mainKey, stateToUpdate);

                    } else {
                        this.viewModel.setState(mainKey, e.target.value);
                    }
                });
            }
        });
    }

    /**
     * Cleans up resources and removes the view from DOM.
     * Unsubscribes from all bindings and removes the element.
     */
    destroy() {
        this.bindings.forEach(binding => binding.unsubscribe());
        if (this.element) {
            this.element.remove();
        }
    }
}
