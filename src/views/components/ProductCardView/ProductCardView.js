import { View } from '../../../core/View.js';
import { API_BASE_URL } from '../../../services/api/apiClient.js'; // Corrected import path

import template from './ProductCardView.html?raw';

export class ProductCardView extends View {
    constructor(viewModel) {
        super(viewModel);
    }

    getTemplate() {
        return template;
    }

    async render(container, product) {
        await super.render(container);
        this.element.querySelector('.product-card-title').textContent = product.name;
        this.element.querySelector('.product-card-description').textContent = product.description;
        this.element.querySelector('.product-card-price').textContent = `$${product.price} `;

        const image = this.element.querySelector('.product-card-image img');
        if (product.images && product.images.length > 0) {
            image.src = `${API_BASE_URL}${product.images[0].imageUrl} `;
        }
    }
}
