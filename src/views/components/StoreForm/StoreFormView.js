import { View } from '../../../core/View.js';
import './StoreFormView.css';

import template from './StoreFormView.html?raw';

export class StoreFormView extends View {
  constructor(viewModel) {
    super(viewModel);
  }

  getTemplate() {
    return template;
  }

  bindData() {
    super.bindData();

    const setUpButton = this.element.querySelector('[data-command="setUp"]');
    if (!setUpButton) return;

    const buttonTextSpan = setUpButton.querySelector('.button-text');
    if (!buttonTextSpan) return;

    this.viewModel.subscribe('isLoading', (isLoading) => {
      if (isLoading) {
        setUpButton.disabled = true;
        buttonTextSpan.textContent = 'Setting Up...';
      } else {
        setUpButton.disabled = false;
        buttonTextSpan.textContent = 'Set Up Store';
      }
    });

    this.viewModel.subscribe('logo', (file) => this.renderPreview('logo-preview-container', file, 'logo'));
    this.viewModel.subscribe('banner', (file) => this.renderPreview('banner-preview-container', file, 'banner'));
  }

  bindEvents() {
    super.bindEvents();
    this.setupFileInput('logo');
    this.setupFileInput('banner');
  }

  setupFileInput(inputId) {
    const inputElement = this.element.querySelector(`#${inputId} `);
    if (!inputElement) return;

    inputElement.addEventListener('change', (event) => {
      const file = event.target.files[0];
      if (file) {
        console.log(`File selected for ${inputId}: `, file);
        if (inputId === 'logo') {
          this.viewModel.setLogo(file);
        } else if (inputId === 'banner') {
          this.viewModel.setBanner(file);
        }
      } else {
        if (inputId === 'logo') {
          this.viewModel.setLogo(null);
        } else if (inputId === 'banner') {
          this.viewModel.setBanner(null);
        }
      }
      // Reset input value to allow re-selecting the same file
      inputElement.value = '';
    });
  }

  renderPreview(containerId, file, type) {
    const container = this.element.querySelector(`#${containerId} `);
    if (!container) return;

    container.innerHTML = '';

    if (file) {
      const previewWrapper = document.createElement('div');
      previewWrapper.className = 'image-preview';

      const img = document.createElement('img');
      img.src = URL.createObjectURL(file);
      img.onload = () => URL.revokeObjectURL(img.src);

      const removeBtn = document.createElement('button');
      removeBtn.className = 'remove-image-btn';
      removeBtn.innerHTML = '&times;';
      removeBtn.onclick = () => {
        if (type === 'logo') {
          this.viewModel.setLogo(null);
        } else if (type === 'banner') {
          this.viewModel.setBanner(null);
        }
      };

      previewWrapper.appendChild(img);
      previewWrapper.appendChild(removeBtn);
      container.appendChild(previewWrapper);
    }
  }

  resetPreviews() {
    const logoPreviewContainer = this.element.querySelector('#logo-preview-container');
    const bannerPreviewContainer = this.element.querySelector('#banner-preview-container');
    const logoInput = this.element.querySelector('#logo');
    const bannerInput = this.element.querySelector('#banner');

    if (logoPreviewContainer) {
      logoPreviewContainer.innerHTML = '';
    }
    if (bannerPreviewContainer) {
      bannerPreviewContainer.innerHTML = '';
    }
    if (logoInput) {
      logoInput.value = '';
    }
    if (bannerInput) {
      bannerInput.value = '';
    }
  }
}
