import './ProductDetailView.css';
import './ProductRatings.css';
import {View} from '../../../core/View.js';
import {ProductDetailViewModel} from '../../../viewmodels/products/ProductDetailViewModel.js';
import {HeaderView} from '../../components/HeaderView/HeaderView.js';
import {getCurrentUser} from '../../../services/api/AuthService.js';
import {conversationService} from '../../../services/api/ConversationService.js';

export class ProductDetailView extends View {
    constructor(params) {
        super(new ProductDetailViewModel());
        this.productId = params.id;
        this.headerView = new HeaderView();
    }

    async render(container) {
        container.innerHTML = '';

        const headerContainer = document.createElement('div');
        container.appendChild(headerContainer);
        await this.headerView.render(headerContainer);
        this.headerView.initialize();


        const productContainer = document.createElement('div');
        productContainer.id = 'product-container';
        container.appendChild(productContainer);

        const ratingsContainer = document.createElement('div');
        ratingsContainer.id = 'product-ratings-container';
        container.appendChild(ratingsContainer);

        this.viewModel.subscribe('product', (product) => {
            this.renderProduct(product);
        });

        this.viewModel.subscribe('isLoading', (isLoading) => {
            if (isLoading) {
                productContainer.innerHTML = '<p>Loading...</p>';
            }
        });

        this.viewModel.subscribe('error', (error) => {
            if (error) {
                productContainer.innerHTML = `<p>Error: ${error}</p>`;
            }
        });

        this.viewModel.subscribe('ratings', (ratings) => this.renderRatings(ratings));
        this.viewModel.subscribe('areRatingsLoading', (isLoading) => {
            if (isLoading) {
                this.renderRatings(null, isLoading, null);
            }
        });
        this.viewModel.subscribe('ratingsError', (error) => {
            if (error) {
                this.renderRatings(null, false, error);
            }
        });

        await this.viewModel.fetchProduct(this.productId);
    }

    renderProduct(product) {
        const productContainer = document.getElementById('product-container');

        if (!product) {
            productContainer.innerHTML = '<p>Product not found.</p>';
            return;
        }

        const getFullUrl = (relativeOrAbsoluteUrl) => {
            if (!relativeOrAbsoluteUrl) return '';
            if (relativeOrAbsoluteUrl.startsWith('http://') || relativeOrAbsoluteUrl.startsWith('https://')) {
                return relativeOrAbsoluteUrl;
            }
            return `http://localhost:3000${relativeOrAbsoluteUrl}`;
        };

        const imageUrls = product['imageUrls'] || [];
        const primaryImageUrl = imageUrls[0];
        const otherImageUrls = imageUrls.slice(1);
        const currentUser = getCurrentUser();

        // Check for ownership using both camelCase and snake_case
        // Backend might return seller_id or sellerId depending on serializer
        const storeOwnerId = product.store?.sellerId || product.store?.seller_id;
        const isOwner = currentUser && product.store && storeOwnerId === currentUser.id;

        const template = `
            <div class="product-detail-container">
                <div class="product-detail-card">
                    <div class="product-gallery">
                        <div class="main-image">
                            <img src="${primaryImageUrl ? getFullUrl(primaryImageUrl) : 'https://via.placeholder.com/400'}" alt="${product.name}">
                        </div>
                        <div class="thumbnail-images">
                            ${otherImageUrls.map(url => `<img src="${getFullUrl(url)}" alt="${product.name}">`).join('')}
                        </div>
                    </div>
                    <div class="product-info">
                        <h1 class="product-name">${product.name}</h1>
                        <p class="product-price">${Number(product.price).toFixed(2)}</p>
                        <p class="product-description">${product.description}</p>
                        <p class="product-stock">Stock: ${product.stock}</p>
                        <div class="seller-info">
                            <img class="store-logo" src="${product.store && product.store['logoUrl'] ? getFullUrl(product.store['logoUrl']) : 'https://via.placeholder.com/50'}" alt="${product.store ? product.store.name : 'Store'}">
                            <span class="store-name">${product.store ? product.store.name : 'Store Name'}</span>
                        </div>
                        <div class="product-actions">
                            ${isOwner ? `
                                <button class="edit-product-btn">
                                    <span>✏️</span> Edit Product
                                </button>
                                <button class="toggle-status-btn" style="margin-left: 10px; background-color: ${product.status === 'paused' ? '#10b981' : '#f59e0b'}; color: white; border: none; padding: 0.5rem 1rem; border-radius: 4px; cursor: pointer;">
                                    ${product.status === 'paused' ? 'Activate' : 'Pause'}
                                </button>
                            ` : `
                                <button class="contact-with-customer-btn">Contact with the customer</button>
                            `}
                        </div>
                    </div>
                </div>
            </div>
        `;
        productContainer.innerHTML = template;

        if (isOwner) {
            const editButton = productContainer.querySelector('.edit-product-btn');
            if (editButton) {
                editButton.addEventListener('click', () => {
                    window.router.navigate(`/products/${product.id}/edit`);
                });
            }

            const toggleButton = productContainer.querySelector('.toggle-status-btn');
            if (toggleButton) {
                toggleButton.addEventListener('click', () => {
                    this.viewModel.toggleProductStatus(product.id, product.status || 'active');
                });
            }
        } else {
            const contactButton = productContainer.querySelector('.contact-with-customer-btn');
            if (contactButton) {
                contactButton.addEventListener('click', async () => {
                    const user = getCurrentUser();
                    if (!user) {
                        window.router.navigate('/register');
                        return;
                    }

                    try {
                        contactButton.disabled = true;
                        contactButton.textContent = 'Starting conversation...';

                        const conversation = await this.startConversation(product.id);

                        window.router.navigate('/chat');

                        setTimeout(() => {
                            if (window.chatView) {
                                window.chatView.openConversation(conversation.id);
                            }
                        }, 100);

                    } catch (error) {
                        console.error('Error starting conversation:', error);
                        alert('Failed to start conversation. Please try again.');
                    } finally {
                        contactButton.disabled = false;
                        contactButton.textContent = 'Contact Seller';
                    }
                });
            }
        }
    }

    renderRatings(ratings, isLoading, error) {
        const ratingsContainer = document.getElementById('product-ratings-container');
        if (!ratingsContainer) return;

        if (isLoading) {
            ratingsContainer.innerHTML = '<div class="ratings-loading">Loading ratings...</div>';
            return;
        }

        if (error) {
            ratingsContainer.innerHTML = `<div class="ratings-error">Error loading ratings: ${error}</div>`;
            return;
        }

        if (!ratings || ratings.length === 0) {
            ratingsContainer.innerHTML = '<div class="no-ratings">No reviews for this product yet.</div>';
            return;
        }

        const ratingsHtml = ratings.map(rating => `
            <div class="rating-item">
                <div class="rating-avatar">
                    <img src="${rating.buyer?.profilePictureUrl || 'https://via.placeholder.com/40'}" alt="${rating.buyer?.fullName || 'User'}">
                </div>
                <div class="rating-content">
                    <div class="rating-header">
                        <span class="buyer-name">${rating.buyer?.fullName || 'Anonymous'}</span>
                        <span class="rating-date">${new Date(rating.createdAt).toLocaleDateString()}</span>
                    </div>
                    <div class="star-rating">
                        ${'★'.repeat(rating.rating)}${'☆'.repeat(5 - rating.rating)}
                    </div>
                    <p class="rating-comment">${rating.comment || ''}</p>
                </div>
            </div>
        `).join('');

        ratingsContainer.innerHTML = `
            <div class="product-ratings-container">
                <h2>Ratings & Reviews</h2>
                <div class="ratings-list">
                    ${ratingsHtml}
                </div>
            </div>
        `;
    }

    async startConversation(productId) {
        try {
            return await conversationService.startConversation(productId);
        } catch (error) {
            console.error('Error starting conversation:', error);
            throw error;
        }
    }
}