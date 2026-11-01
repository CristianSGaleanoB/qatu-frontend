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

    async render(container) {
        await super.render(container);
        this.searchInput = this.element.querySelector('#search-input');

        this.searchInput.addEventListener('input', (e) => {
            this.viewModel.setQuery(e.target.value);
        });
    }
}