import { View } from '../../../core/View.js';
import { EditProductViewModel } from '../../../viewmodels/products/EditProductViewModel.js';
import { ProductFormView } from '../../components/ProductFormView/ProductFormView.js';
import { ProductImageManager } from '../../components/ProductImageManager/ProductImageManager.js';
import './EditProductView.css';

import template from './EditProductView.html?raw';

export class EditProductView extends View {
  constructor(viewModel) {
    super(viewModel);
  }

  getTemplate() {
    return template;
  }

  async render(container) {
    await super.render(container);

    const path = window.location.pathname;
    const segments = path.split('/').filter(Boolean);
    const productId = segments.length >= 2 ? segments[1] : null;

    if (!productId) {
      const errorEl = this.element.querySelector('#edit-product-error');
      errorEl.textContent = 'Invalid product id in URL.';
      errorEl.style.display = 'block';
      return;
    }

    const loadingEl = this.element.querySelector('#edit-product-loading');
    const errorEl = this.element.querySelector('#edit-product-error');
    const successEl = this.element.querySelector('#edit-product-success');

    loadingEl.style.display = 'block';
    errorEl.style.display = 'none';
    successEl.style.display = 'none';

    await this.viewModel.loadProduct(productId);

    const { error } = this.viewModel.getState();
    loadingEl.style.display = 'none';

    if (error) {
      errorEl.textContent = error;
      errorEl.style.display = 'block';

      if (error.includes('permission') || error.includes('not found')) {
        const backBtn = document.createElement('button');
        backBtn.textContent = 'Go Back to Products';
        backBtn.className = 'back-button';
        backBtn.addEventListener('click', () => {
          window.router.navigate('/');
        });
        errorEl.appendChild(backBtn);
      }
      return;
    }

    const formContainer = this.element.querySelector('#edit-product-form-container');
    this.productFormView = new ProductFormView(this.viewModel);
    await this.productFormView.render(formContainer);

    const imageManagerContainer = this.element.querySelector('#edit-product-image-manager');
    this.imageManager = new ProductImageManager(this.viewModel);
    await this.imageManager.render(imageManagerContainer);

    const publishButton = this.productFormView.element.querySelector('[data-command="publish"]');
    if (publishButton) {
      const buttonTextSpan = publishButton.querySelector('.button-text');
      if (buttonTextSpan) {
        buttonTextSpan.textContent = 'Save Changes';
      }

      publishButton.removeAttribute('data-command');

      publishButton.addEventListener('click', async () => {
        await this.handleSave(errorEl, successEl, publishButton);
      });
    }

    this.addCancelButton(formContainer);

    this.viewModel.subscribe('isSaving', (isSaving) => {
      if (publishButton) {
        publishButton.disabled = isSaving;
        const buttonText = publishButton.querySelector('.button-text');
        if (buttonText) {
          buttonText.textContent = isSaving ? 'Saving...' : 'Save Changes';
        }
      }
    });

    this.updateSaveButtonState();
    this.viewModel.subscribe('name', () => this.updateSaveButtonState());
    this.viewModel.subscribe('description', () => this.updateSaveButtonState());
    this.viewModel.subscribe('price', () => this.updateSaveButtonState());
    this.viewModel.subscribe('stock', () => this.updateSaveButtonState());
    this.viewModel.subscribe('newImages', () => this.updateSaveButtonState());
  }

  async handleSave(errorEl, successEl, saveButton) {
    errorEl.style.display = 'none';
    successEl.style.display = 'none';

    await this.viewModel.saveChanges();
    const { error: err, successMessage, id } = this.viewModel.getState();

    if (err) {
      errorEl.textContent = err;
      errorEl.style.display = 'block';
      errorEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else if (successMessage) {
      successEl.textContent = successMessage;
      successEl.style.display = 'block';
      successEl.scrollIntoView({ behavior: 'smooth', block: 'center' });

      setTimeout(() => {
        successEl.style.display = 'none';
        if (id) {
          window.router.navigate(`/products/${id}`);
        }
      }, 1500);
    }
  }

  addCancelButton(formContainer) {
    const form = formContainer.querySelector('.product-form');
    if (!form) return;

    const buttonContainer = document.createElement('div');
    buttonContainer.className = 'button-group';

    const cancelButton = document.createElement('button');
    cancelButton.textContent = 'Cancel';
    cancelButton.type = 'button';
    cancelButton.className = 'cancel-button';

    cancelButton.addEventListener('click', () => {
      const hasChanges = this.viewModel.hasChanges();
      if (hasChanges) {
        if (confirm('You have unsaved changes. Are you sure you want to cancel?')) {
          const productId = this.viewModel.getState('id');
          window.router.navigate(`/products/${productId}`);
        }
      } else {
        const productId = this.viewModel.getState('id');
        window.router.navigate(`/products/${productId}`);
      }
    });

    const existingSaveBtn = form.querySelector('[data-command="publish"]') || form.querySelector('.button-text')?.parentElement;
    if (existingSaveBtn) {
      buttonContainer.appendChild(existingSaveBtn);
      buttonContainer.appendChild(cancelButton);
      form.appendChild(buttonContainer);
    }
  }

  updateSaveButtonState() {
    const hasChanges = this.viewModel.hasChanges();
    const saveButton = this.element.querySelector('.button-text')?.parentElement;

    if (saveButton && !this.viewModel.getState('isSaving')) {
      saveButton.disabled = !hasChanges;
      saveButton.style.opacity = hasChanges ? '1' : '0.6';
    }
  }
}
