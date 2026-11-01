import { View } from '../../../core/View.js';
import './StoreProfileView.css';

import template from './StoreProfileView.html?raw';

export class StoreProfileView extends View {
    constructor(viewModel) {
        super(viewModel);
    }

    getTemplate() {
        return template;
    }

    async render(container) {
        await super.render(container);
        this.updateUI();
    }

    updateUI() {
        if (!this.storeData) return;

        const banner = this.element.querySelector('#store-banner');
        const logo = this.element.querySelector('#store-logo');
        const name = this.element.querySelector('#store-name');
        const description = this.element.querySelector('#store-description');
        const shippingPolicy = this.element.querySelector('#shipping-policy');
        const returnPolicy = this.element.querySelector('#return-policy');

        const getFullUrl = (url) => {
            if (!url) return '';
            if (url.startsWith('http://') || url.startsWith('https://')) return url;
            return `http://localhost:3000${url}`;
        };

        if (banner) {
            if (this.storeData.bannerUrl) {
                banner.src = getFullUrl(this.storeData.bannerUrl);
                banner.style.display = 'block';
            } else {
                banner.style.display = 'none';
            }
        }

        if (logo && this.storeData.logoUrl) {
            logo.src = getFullUrl(this.storeData.logoUrl);
        }

        if (name) name.textContent = this.storeData.name;
        if (description) description.textContent = this.storeData.description || 'No description provided.';

        if (shippingPolicy) shippingPolicy.textContent = this.storeData.shippingPolicy || 'No shipping policy provided.';
        if (returnPolicy) returnPolicy.textContent = this.storeData.returnPolicy || 'No return policy provided.';
    }
}
