import { View } from '../../../core/View.js';
import './ProductFormView.css';

import template from './ProductFormView.html?raw';

export class ProductFormView extends View {
  constructor(viewModel) {
    super(viewModel);
  }

  getTemplate() {
    return template;
  }

  bindData() {
    super.bindData();

    const publishButton = this.element.querySelector('[data-command="publish"]');
    if (!publishButton) return;

    const buttonTextSpan = publishButton.querySelector('.button-text');
    if (!buttonTextSpan) return;

    this.viewModel.subscribe('isLoading', (isLoading) => {
      if (isLoading) {
        publishButton.disabled = true;
        buttonTextSpan.textContent = 'Publishing...';
      } else {
        publishButton.disabled = false;
        buttonTextSpan.textContent = 'Publish Product';
      }
    });

    this.viewModel.subscribe('successMessage', (message) => {
      if (message) {
        this.resetForm();
      }
    });

    this.viewModel.subscribe('images', () => {
      this.renderPreviews();
    });

    this.viewModel.subscribe('categories', (categories) => {
      this.renderCategories(categories);
    });

    // Render initial state if available
    const initialCategories = this.viewModel.getState('categories');
    if (initialCategories && initialCategories.length > 0) {
      this.renderCategories(initialCategories);
    }
  }

  bindEvents() {
    super.bindEvents();
    this.setupImageInput();
  }

  setupImageInput() {
    const imageInput = this.element.querySelector('#images');
    if (!imageInput) return;

    imageInput.addEventListener('change', (event) => {
      const files = Array.from(event.target.files);
      if (this.viewModel.addImages) {
        this.viewModel.addImages(files);
      }
      imageInput.value = ''; // Reset input so the same file can be added again
    });
  }

  renderPreviews() {
    const previewContainer = this.element.querySelector('#image-preview-container');
    const images = this.viewModel.getState('images') || [];
    previewContainer.innerHTML = '';

    images.forEach((file, index) => {
      const previewWrapper = document.createElement('div');
      previewWrapper.className = 'image-preview';

      const img = document.createElement('img');
      img.src = URL.createObjectURL(file);
      img.onload = () => URL.revokeObjectURL(img.src); // Free memory

      const removeBtn = document.createElement('button');
      removeBtn.className = 'remove-image-btn';
      removeBtn.innerHTML = '&times;';
      removeBtn.onclick = () => {
        if (this.viewModel.removeImage) {
          this.viewModel.removeImage(index);
        }
      };

      previewWrapper.appendChild(img);
      previewWrapper.appendChild(removeBtn);
      previewContainer.appendChild(previewWrapper);
    });
  }

  renderCategories(categories) {
    const select = this.element.querySelector('#category');
    if (!select) return;

    // Keep the default option
    const defaultOption = select.querySelector('option[value=""]');
    select.innerHTML = '';
    if (defaultOption) select.appendChild(defaultOption);

    categories.forEach(category => {
      const option = document.createElement('option');
      option.value = category.id;
      option.textContent = category.name;
      select.appendChild(option);
    });
  }

  resetForm() {
    const imageInput = this.element.querySelector('#images');
    const previewContainer = this.element.querySelector('#image-preview-container');
    if (imageInput) {
      imageInput.value = '';
    }
    if (previewContainer) {
      this.renderPreviews(); // Re-render to clear previews based on cleared state
    }
  }
}
