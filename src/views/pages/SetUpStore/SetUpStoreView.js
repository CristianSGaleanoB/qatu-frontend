import { View } from '../../../core/View.js';
import './SetUpStoreView.css';
import { SetUpStoreViewModel } from '../../../viewmodels/stores/SetUpStoreViewModel.js';
import { StoreFormView } from '../../components/StoreForm/StoreFormView.js';
import { StoreProfileView } from '../../components/StoreProfileView/StoreProfileView.js';

import template from './SetUpStoreView.html?raw';

export class SetUpStoreView extends View {
  constructor(viewModel) {
    super(viewModel);
    this.formView = new StoreFormView(this.viewModel);
    this.profileView = null;
  }

  getTemplate() {
    return template;
  }

  async render(container) {
    await super.render(container);

    // Initial render check
    this.updateView();

    // Subscribe to store changes
    this.viewModel.subscribe('store', (store) => {
      this.updateView();
    });

    // Initial render based on user role (only relevant if no store)
    this.updateUIForRole(this.viewModel.getState('userRole'));

    // Subscribe to userRole changes
    this.viewModel.subscribe('userRole', (newRole) => {
      this.updateUIForRole(newRole);
    });
  }

  async updateView() {
    const store = this.viewModel.getState('store');
    const container = this.element.querySelector('#store-form-container');

    if (!container) return;

    container.innerHTML = ''; // Clear container

    if (store) {
      // User has a store, show profile
      this.profileView = new StoreProfileView(store);
      await this.profileView.render(container);

      // Update titles for profile view
      const titleElement = this.element.querySelector('#setup-store-title');
      const subtitleElement = this.element.querySelector('#setup-store-subtitle');
      if (titleElement) titleElement.textContent = 'My Store Profile';
      if (subtitleElement) subtitleElement.textContent = 'Manage your store details.';

      // Hide success/error messages from form as we are in profile mode
      const successMsg = this.element.querySelector('[data-bind="successMessage"]');
      if (successMsg) successMsg.style.display = 'none';

    } else {
      // User has no store, show form
      await this.formView.render(container);

      // Ensure UI role text is correct
      this.updateUIForRole(this.viewModel.getState('userRole'));
    }
  }

  updateUIForRole(role) {
    // Only update if we are in form mode (no store)
    if (this.viewModel.getState('store')) return;

    const titleElement = this.element.querySelector('#setup-store-title');
    const subtitleElement = this.element.querySelector('#setup-store-subtitle');
    const logoBannerFields = this.element.querySelector('.logo-banner-fields');
    const policyFields = this.element.querySelector('.store-policy-fields');

    if (role === 'buyer') {
      if (titleElement) titleElement.textContent = 'Request to Become a Seller';
      if (subtitleElement) subtitleElement.textContent = 'Please provide your desired store name and description to submit your seller request.';
      // Note: StoreFormView might need to be adjusted to hide these fields via CSS or logic if they are not needed for request
      // But for now, we leave them as is or hide them via CSS injection if possible, 
      // or rely on the fact that the user said "quiero que se pueda hacer el setup con todos los campos"
      // Wait, for REQUEST, we simplified it. But if they come here manually?
      // The user said: "Recuerda, solo debe mostrar el setup store si el usuario no tiene tienda"
      // If they are a buyer, they don't have a store.
      // But we simplified the request flow.
      // If they are here as a buyer, maybe we should redirect them or show the simple request form?
      // However, the prompt says "quiero que se pueda hacer el setup con todos los campos como va usandose hasta ahora"
      // This implies for the ACTUAL setup (after approval).
      // So if role is 'seller' and no store -> Show full form.
      // If role is 'buyer' -> They shouldn't really be setting up a store yet.
      // But let's keep existing logic for safety, just ensuring profile shows if store exists.
    } else if (role === 'seller') {
      if (titleElement) titleElement.textContent = 'Set Up Your Store';
      if (subtitleElement) subtitleElement.textContent = 'Create your store profile.';
    }
  }

  bindData() {
    super.bindData();
    this.viewModel.subscribe('successMessage', (message) => {
      if (message && !this.viewModel.getState('store')) {
        this.formView.resetPreviews();
      }
    });
  }
}
