import './NewUserProfileView.css';
import { View } from '../../../core/View.js';
import { UserProfileViewModel } from '../../../viewmodels/pages/UserProfileViewModel.js';
import { ProductCard } from '../../components/ProductCard/ProductCard.js';
import { EditProfileModal } from '../../components/EditProfileModal/EditProfileModal.js';

import template from './UserProfileView.html?raw';

export class UserProfileView extends View {
  constructor(viewModel) {
    super(viewModel);
  }

  getTemplate() {
    return template;
  }

  async onMounted() {
    this.profileSkeleton = this.element.querySelector('#profile-skeleton');
    this.profileContent = this.element.querySelector('#profile-content');
    this.productsGrid = this.element.querySelector('#user-products-grid');
    this.loadingIndicator = this.element.querySelector('#loading-indicator');
    this.errorMessage = this.element.querySelector('#error-message');
    this.editProfileBtn = this.element.querySelector('.edit-profile-btn');

    this.viewModel.subscribe('isLoading', (isLoading) => {
      if (isLoading) {
        this.profileSkeleton.style.display = 'block';
        this.profileContent.style.display = 'none';
      } else {
        this.profileSkeleton.style.display = 'none';
        this.profileContent.style.display = 'block';
      }
      this.loadingIndicator.style.display = isLoading ? 'block' : 'none';
    });

    this.viewModel.subscribe('error', (error) => {
      this.errorMessage.style.display = error ? 'block' : 'none';
      this.errorMessage.textContent = error;
    });

    this.viewModel.subscribe('products', (products) => {
      this.renderProducts(products);
    });

    this.viewModel.subscribe('user', () => {
      this.updateUI();
    });

    this.viewModel.subscribe('full_name', (newValue) => {
      console.log('full_name changed to:', newValue);
      this.updateUI();
    });

    this.viewModel.subscribe('email', () => {
      this.updateUI();
    });

    this.viewModel.subscribe('phone', () => {
      this.updateUI();
    });

    this.viewModel.subscribe('address', () => {
      this.updateUI();
    });

    this.viewModel.subscribe('avatar', () => {
      this.updateUI();
    });

    if (this.editProfileBtn) {
      this.editProfileBtn.addEventListener('click', () => {
        const currentUser = this.viewModel.state.user;
        this.openEditModal(currentUser);
      });
    }

    this.updateUI();
  }

  renderProducts(products) {
    this.productsGrid.innerHTML = '';

    if (products && products.length > 0) {
      products.forEach(product => {
        const productCardContainer = document.createElement('div');
        productCardContainer.className = 'product-card-wrapper';
        this.productsGrid.appendChild(productCardContainer);

        const card = new ProductCard(product);
        card.render(productCardContainer);

        // Add Management Controls
        const controls = document.createElement('div');
        controls.className = 'product-controls';
        controls.style.marginTop = '0.5rem';
        controls.style.display = 'flex';
        controls.style.justifyContent = 'space-between';
        controls.style.alignItems = 'center';
        controls.style.padding = '0 0.5rem';

        const statusBadge = document.createElement('span');
        const status = product.status || 'active';
        statusBadge.textContent = status;
        statusBadge.style.padding = '0.25rem 0.5rem';
        statusBadge.style.borderRadius = '4px';
        statusBadge.style.fontSize = '0.8rem';
        statusBadge.style.fontWeight = 'bold';
        statusBadge.style.textTransform = 'uppercase';

        if (status === 'paused') {
          statusBadge.style.backgroundColor = '#fef3c7';
          statusBadge.style.color = '#d97706';
        } else {
          statusBadge.style.backgroundColor = '#d1fae5';
          statusBadge.style.color = '#059669';
        }

        const toggleBtn = document.createElement('button');
        toggleBtn.textContent = status === 'paused' ? 'Activate' : 'Pause';
        toggleBtn.style.padding = '0.25rem 0.75rem';
        toggleBtn.style.cursor = 'pointer';
        toggleBtn.style.border = 'none';
        toggleBtn.style.borderRadius = '4px';
        toggleBtn.style.fontSize = '0.8rem';
        toggleBtn.style.fontWeight = '600';

        if (status === 'paused') {
          toggleBtn.style.backgroundColor = '#10b981';
          toggleBtn.style.color = 'white';
        } else {
          toggleBtn.style.backgroundColor = '#f59e0b';
          toggleBtn.style.color = 'white';
        }

        toggleBtn.onclick = (e) => {
          e.stopPropagation(); // Prevent card click
          this.viewModel.toggleProductStatus(product.id, status);
        };

        controls.appendChild(statusBadge);
        controls.appendChild(toggleBtn);

        productCardContainer.appendChild(controls);
      });
    } else {
      this.productsGrid.innerHTML = '<p>No products found.</p>';
    }
  }

  async openEditModal(user) {
    const existingContainer = document.getElementById('edit-profile-modal-container');
    if (existingContainer) {
      existingContainer.remove();
    }

    const modalContainer = document.createElement('div');
    modalContainer.id = 'edit-profile-modal-container';
    document.body.appendChild(modalContainer);

    this.editModal = new EditProfileModal(user);

    this.editModal.onSave = async (updates) => {
      try {
        const updatedUser = await this.viewModel.updateProfile(updates);
        this.editModal = null;
        return updatedUser;
      } catch (error) {
        throw error;
      }
    };

    try {
      await this.editModal.render(modalContainer);
    } catch (error) {
      console.error('Error rendering modal:', error);
      modalContainer.remove();
      this.editModal = null;
      throw error;
    }
  }

  updateUI() {
    const state = this.viewModel.state;

    const avatar = this.element.querySelector('[data-bind="avatar"]');
    const fullName = this.element.querySelector('[data-bind="full_name"]');
    const email = this.element.querySelector('[data-bind="email"]');
    const phone = this.element.querySelector('[data-bind="phone"]');
    const address = this.element.querySelector('[data-bind="address"]');
    const role = this.element.querySelector('[data-bind="role"]');

    if (avatar && state.avatar) {
      avatar.src = state.avatar;
    }
    if (fullName) {
      fullName.textContent = state.full_name || 'Not provided';
    }
    if (email && state.email) {
      email.textContent = state.email;
    }
    if (phone) {
      phone.textContent = state.phone || 'Not provided';
      phone.className = state.phone ? 'value' : 'value empty-state';
    }
    if (address) {
      address.textContent = state.address || 'Not provided';
      address.className = state.address ? 'value' : 'value empty-state';
    }
    if (role && state.role) {
      role.textContent = state.role;
    }
  }
}
