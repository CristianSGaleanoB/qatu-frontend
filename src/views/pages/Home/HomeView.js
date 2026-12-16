import './HomeView.css';
import '../../components/HowToBuy/HowToBuy.css';
import { View } from '../../../core/View.js';
import { HomeViewModel } from '../../../viewmodels/pages/HomeViewModel.js';
import { SearchView } from '../../components/SearchView/SearchView.js';
import { ProductCard } from '../../components/ProductCard/ProductCard.js';
import { HowToBuy } from '../../components/HowToBuy/HowToBuy.js';

import template from './HomeView.html?raw';
import { ProductService } from '../../../services/api/ProductService.js';
import { CategoryService } from '../../../services/api/CategoryService.js';

export class HomeView extends View {
    constructor() {
        super();
        this.viewModel = new HomeViewModel();
        this.productService = new ProductService();
        this.categoryService = new CategoryService();
    }

    async render(container) {
        await super.render(container);

        this.searchView = new SearchView(this.viewModel.searchViewModel);
        const searchContainer = container.querySelector('#search-view-container');
        this.searchView.render(searchContainer);

        new HowToBuy().mount(container.querySelector('#how-to-buy'));

        this.bindUI(container);
        this.subscribeToStateChanges();
    }

    getTemplate() {
        return template;
    }

    bindUI(container) {
        const homeContainer = container.querySelector('#home-container');
        this.productListContainer = homeContainer.querySelector('#product-list-container');
        this.loadingIndicator = homeContainer.querySelector('#loading-indicator');
        this.noResults = homeContainer.querySelector('#no-results');
        this.categoryFilters = homeContainer.querySelector('#category-filters');
        this.renderCategories();

        homeContainer.querySelector('#clear-filters').addEventListener('click', () => {
            this.searchView.clear();
            this.viewModel.clearFilters();
        });
    }

    subscribeToStateChanges() {
        this.viewModel.subscribe('isLoading', (isLoading) => {
            this.loadingIndicator.style.display = isLoading ? 'flex' : 'none';
        });

        this.viewModel.subscribe('noResults', (noResults) => {
            this.noResults.classList.toggle('hidden', !noResults);
        });

        this.viewModel.subscribe('categories', () => this.renderCategories());
        this.viewModel.subscribe('categoryId', () => this.renderCategories());

        this.viewModel.subscribe('products', (products) => {
            this.renderProductCards(products || []);
        });
    }

    renderCategories() {
        const { categories, categoryId } = this.viewModel.getState();
        const options = [{ id: null, name: 'Todos' }, ...categories];
        this.categoryFilters.replaceChildren(...options.map(({ id, name }) => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'category-pill';
            button.classList.toggle('active', id === categoryId);
            button.textContent = name;
            button.addEventListener('click', () => this.viewModel.selectCategory(id));
            return button;
        }));
    }

    renderProductCards(products) {
        this.productListContainer.innerHTML = '';
        if (products.length > 0) {
            products.forEach(product => {
                const productCardContainer = document.createElement('div');
                this.productListContainer.appendChild(productCardContainer);
                new ProductCard(product).render(productCardContainer);
            });
        }
    }
}