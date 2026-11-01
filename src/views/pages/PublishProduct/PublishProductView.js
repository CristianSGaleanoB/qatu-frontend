import { View } from '../../../core/View.js';
import { ProductFormView } from '../../components/ProductFormView/ProductFormView.js';
import { PublishProductViewModel } from '../../../viewmodels/products/PublishProductViewModel.js';
import { userService } from '../../../services/api/UserService.js';
import { StoreService } from '../../../services/api/StoreService.js';
import { sellerRequestService } from '../../../services/api/SellerRequestService.js';
import './PublishProductView.css';

import template from './PublishProductView.html?raw';

export class PublishProductView extends View {
    constructor(viewModel) {
        super(viewModel);
        this.storeService = new StoreService();
    }

    getTemplate() {
        return template;
    }

    async render(container) {
        await super.render(container);

        const user = await userService.getMe();
        const mainContent = this.element.querySelector('#publish-product-main');
        mainContent.innerHTML = '<p>Loading...</p>';

        if (user && user.role === 'seller') {
            try {
                const store = await this.storeService.getMyStore();
                if (store) {
                    const productFormView = new ProductFormView(this.viewModel);
                    productFormView.render(mainContent);
                } else {
                    mainContent.innerHTML = `
                        <div class="request-seller-container">
                            <h2>Set Up Your Store First</h2>
                            <p>You are a seller, but you need to set up your store before you can publish products.</p>
                            <button id="setup-store-btn" class="btn btn-primary">Set Up Your Store</button>
                        </div>
                    `;
                    this.element.querySelector('#setup-store-btn').addEventListener('click', () => {
                        window.router.navigate('/setup-store');
                    });
                }
            } catch (error) {
                mainContent.innerHTML = `<p class="error-message">Error checking store status: ${error.message}</p>`;
            }
        } else {
            try {
                const myRequest = await sellerRequestService.getMyRequest();

                if (myRequest && myRequest.status === 'pending') {
                    mainContent.innerHTML = `
                        <div class="request-seller-container">
                            <h2>Request Sent</h2>
                            <p>Your request to become a seller has been sent successfully. Please wait for approval.</p>
                        </div>
                    `;
                } else {
                    mainContent.innerHTML = `
                        <div class="request-seller-container">
                            <h2>Become a Seller</h2>
                            <p>To publish products, you first need to become a seller.</p>
                            <button id="request-seller-btn" class="btn btn-primary">Request to be a Seller</button>
                        </div>
                    `;
                    const requestBtn = this.element.querySelector('#request-seller-btn');
                    if (requestBtn) {
                        requestBtn.addEventListener('click', async () => {
                            try {
                                requestBtn.disabled = true;
                                requestBtn.textContent = 'Requesting...';
                                await sellerRequestService.createSellerRequest({});
                                mainContent.innerHTML = `
                                    <div class="request-seller-container">
                                        <h2>Request Sent</h2>
                                        <p>Your request to become a seller has been sent successfully. Please wait for approval.</p>
                                    </div>
                                `;
                            } catch (error) {
                                console.error('Error requesting to be a seller:', error);
                                requestBtn.disabled = false;
                                requestBtn.textContent = 'Request to be a Seller';
                                const errorDiv = this.element.querySelector('[data-bind="error"]');
                                if (errorDiv) {
                                    errorDiv.textContent = 'Failed to send request. Please try again.';
                                    errorDiv.style.display = 'block';
                                }
                            }
                        });
                    }
                }
            } catch (error) {
                console.error('Error checking seller request status:', error);
                mainContent.innerHTML = `
                    <div class="request-seller-container">
                        <h2>Become a Seller</h2>
                        <p>To publish products, you first need to become a seller.</p>
                        <button id="request-seller-btn" class="btn btn-primary">Request to be a Seller</button>
                    </div>
                `;
                // Re-attach event listener for fallback case
                const requestBtn = this.element.querySelector('#request-seller-btn');
                if (requestBtn) {
                    requestBtn.addEventListener('click', async () => {
                        try {
                            requestBtn.disabled = true;
                            requestBtn.textContent = 'Requesting...';
                            await sellerRequestService.createSellerRequest({});
                            mainContent.innerHTML = `
                                    <div class="request-seller-container">
                                        <h2>Request Sent</h2>
                                        <p>Your request to become a seller has been sent successfully. Please wait for approval.</p>
                                    </div>
                                `;
                        } catch (error) {
                            console.error('Error requesting to be a seller:', error);
                            requestBtn.disabled = false;
                            requestBtn.textContent = 'Request to be a Seller';
                            const errorDiv = this.element.querySelector('[data-bind="error"]');
                            if (errorDiv) {
                                errorDiv.textContent = 'Failed to send request. Please try again.';
                                errorDiv.style.display = 'block';
                            }
                        }
                    });
                }
            }
        }
    }
}
