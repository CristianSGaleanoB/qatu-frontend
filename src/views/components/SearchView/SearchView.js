import './SearchView.css';
import { View } from '../../../core/View.js';

import template from './SearchView.html?raw';

export class SearchView extends View {
    constructor(viewModel) {
        super(viewModel);
    }

    getTemplate() {
        return template;
    }

    clear() {
        this.searchInput.value = '';
    }

    async render(container) {
        await super.render(container);
        this.searchInput = this.element.querySelector('#search-input');

        this.searchInput.addEventListener('input', (e) => {
            this.viewModel.setQuery(e.target.value);
        });
        this.element.querySelector('.search-submit-btn').addEventListener('click', () => this.viewModel.submit());

        const sortButtons = this.element.querySelectorAll('[data-sort]');
        sortButtons.forEach((button) => {
            button.addEventListener('click', () => this.viewModel.setState('sort', button.dataset.sort));
        });
        this.viewModel.subscribe('sort', (sort) => {
            sortButtons.forEach((button) => button.classList.toggle('active', button.dataset.sort === sort));
        });
    }
}