import { View } from '../../../core/View.js';
import './ProductImageManager.css';

import template from './ProductImageManager.html?raw';

export class ProductImageManager extends View {
    constructor(viewModel) {
        super(viewModel);
    }

    getTemplate() {
        return template;
    }

    async render(container) {
        await super.render(container);
        this.setupEventListeners();
        this.updateImageDisplay();
    }

    setupEventListeners() {
        const addImageBtn = this.element.querySelector('#add-image-btn');
        const fileInput = this.element.querySelector('#image-file-input');

        addImageBtn?.addEventListener('click', () => {
            const existingImages = this.viewModel.getState('existingImages') || [];
            const newImages = this.viewModel.getState('newImages') || [];
            const totalImages = existingImages.length + newImages.length;

            if (totalImages >= 5) {
                this.showImageError('Maximum 5 images allowed.');
                return;
            }

            fileInput?.click();
        });

        fileInput?.addEventListener('change', (event) => {
            const files = event.target.files;
            if (files && files.length > 0) {
                this.handleImageSelection(files[0]);
            }
            event.target.value = '';
        });

        this.viewModel.subscribe('existingImages', () => this.updateImageDisplay());
        this.viewModel.subscribe('newImages', () => this.updateImageDisplay());
        this.viewModel.subscribe('error', (error) => {
            if (error && error.includes('image')) {
                this.showImageError(error);
            }
        });
    }

    handleImageSelection(file) {
        this.clearImageError();
        const success = this.viewModel.addNewImage(file);

        if (!success) {
            const error = this.viewModel.getState('error');
            if (error) {
                this.showImageError(error);
            }
        }
    }

    updateImageDisplay() {
        const existingImages = this.viewModel.getState('existingImages') || [];

        const newImages = this.viewModel.getState('newImages') || [];
        const totalImages = existingImages.length + newImages.length;

        const imageCountEl = this.element.querySelector('.image-count');
        if (imageCountEl) {
            imageCountEl.textContent = `${totalImages}/5 images`;
        }
        const existingContainer = this.element.querySelector('#existing-images-container');
        if (existingContainer) {
            existingContainer.innerHTML = '';
            existingImages.forEach((image, index) => {
                // Handle both object structure {id, url} and legacy string structure
                const imageUrl = typeof image === 'string' ? image : (image.url || image.imageUrl);
                // Use ID if available, otherwise fallback to URL (though backend might not like it)
                const imageId = typeof image === 'string' ? image : (image.id || image.url || image.imageUrl);

                const fullUrl = this.getFullImageUrl(imageUrl);
                const imageItem = document.createElement('div');
                imageItem.className = 'image-item existing-image';
                imageItem.innerHTML = `
                    <img src="${fullUrl}" alt="Product image ${index + 1}">
                    <button type="button" class="remove-image-btn" data-id="${imageId}">&times;</button>
                `;

                const removeBtn = imageItem.querySelector('.remove-image-btn');
                removeBtn.addEventListener('click', () => {
                    if (confirm('Are you sure you want to delete this image?')) {
                        this.viewModel.removeExistingImage(imageId);
                    }
                });

                existingContainer.appendChild(imageItem);
            });
        }

        const newContainer = this.element.querySelector('#new-images-container');
        if (newContainer) {
            newContainer.innerHTML = '';
            newImages.forEach((file, index) => {
                const reader = new FileReader();
                reader.onload = (e) => {
                    const imageItem = document.createElement('div');
                    imageItem.className = 'image-item new-image';
                    imageItem.innerHTML = `
            <img src="${e.target.result}" alt="New image ${index + 1}">
            <button type="button" class="remove-image-btn" data-index="${index}">&times;</button>
          `;

                    const removeBtn = imageItem.querySelector('.remove-image-btn');
                    removeBtn.addEventListener('click', () => {
                        this.viewModel.removeNewImage(index);
                    });

                    newContainer.appendChild(imageItem);
                };
                reader.readAsDataURL(file);
            });
        }

        const addBtn = this.element.querySelector('#add-image-btn');
        if (addBtn) {
            addBtn.disabled = totalImages >= 5;
        }
    }

    getFullImageUrl(relativeOrAbsoluteUrl) {
        if (!relativeOrAbsoluteUrl) return '';
        if (relativeOrAbsoluteUrl.startsWith('http://') || relativeOrAbsoluteUrl.startsWith('https://')) {
            return relativeOrAbsoluteUrl;
        }
        return `http://localhost:3000${relativeOrAbsoluteUrl}`;
    }

    showImageError(message) {
        const errorEl = this.element.querySelector('#image-error-message');
        if (errorEl) {
            errorEl.textContent = message;
            errorEl.style.display = 'block';
        }
    }

    clearImageError() {
        const errorEl = this.element.querySelector('#image-error-message');
        if (errorEl) {
            errorEl.textContent = '';
            errorEl.style.display = 'none';
        }
    }
}
