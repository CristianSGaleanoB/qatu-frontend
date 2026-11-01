import './ProductCard.css';
import { View } from '../../../core/View.js';
import { API_BASE_URL } from '../../../services/api/apiClient.js';

import template from './ProductCard.html?raw';

export class ProductCard extends View {
    constructor(product) {
        super();
        this.product = product;
    }

    getTemplate() {
        return template;
    }

    async render(container) {
        await super.render(container);

        if (!this.product) return;

        this.element.querySelector('.product-name').textContent = this.product.name;
        this.element.querySelector('.product-price').textContent = `$${Number(this.product.price).toFixed(2)}`;
        this.element.href = `/products/${this.product.id}`;

        const image = this.element.querySelector('.product-image');
        // The deserialized object has `imageUrls` in camelCase.
        const imageUrl = this.product.imageUrls?.[0];

        let finalImageUrl;
        if (imageUrl) {
            if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
                finalImageUrl = imageUrl;
            } else {
                // Ensure we don't double slash if API_BASE_URL ends with / and imageUrl starts with /
                const baseUrl = API_BASE_URL.endsWith('/') ? API_BASE_URL.slice(0, -1) : API_BASE_URL;
                const path = imageUrl.startsWith('/') ? imageUrl : `/${imageUrl}`;
                finalImageUrl = `${baseUrl}${path}`;
            }
        } else {
            finalImageUrl = 'https://via.placeholder.com/250';
        }

        image.src = finalImageUrl;
        image.alt = this.product.name;

        this.element.addEventListener('click', (e) => {
            e.preventDefault();
            console.log(`Product card clicked. Product ID: ${this.product.id}`);
            window.router.navigate(`/products/${this.product.id}`);
        });
    }
}