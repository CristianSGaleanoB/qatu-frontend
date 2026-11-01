import { View } from '../../../core/View.js';
import './EditProfileModal.css';

export class EditProfileModal extends View {
  constructor(userData = {}) {
    super(null);
    this.userData = userData;
    this.isOpen = false;
    this.templateId = 'edit-profile-template';
  }

  async render(container) {
    const modalHtml = await this.getModalHtml();
    container.innerHTML = modalHtml;

    this.element = container.querySelector('#edit-profile-overlay');
    if (!this.element) {
      throw new Error('Modal element not found after rendering');
    }

    this.setupEventListeners();
    this.populateForm();

    setTimeout(() => {
      this.show();
    }, 50);
  }

  async getModalHtml() {
    const response = await fetch('/src/views/components/EditProfileModal/EditProfileModal.html');
    const html = await response.text();

    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = html;

    const templateElement = tempDiv.querySelector('template');
    if (templateElement) {
      const modalDiv = document.createElement('div');
      modalDiv.appendChild(templateElement.content.cloneNode(true));
      const modalElement = modalDiv.querySelector('#edit-profile-overlay');

      if (modalElement) {
        return modalElement.outerHTML;
      }
    }

    throw new Error('Modal template not found');
  }

  setupEventListeners() {
    this.closeBtn = this.element.querySelector('#close-modal');
    this.cancelBtn = this.element.querySelector('#cancel-btn');
    this.form = this.element.querySelector('#edit-profile-form');
    this.loadingIndicator = this.element.querySelector('#loading-indicator');
    this.errorMessage = this.element.querySelector('#error-message');
    this.successMessage = this.element.querySelector('#success-message');
    this.profilePictureInput = this.element.querySelector('#profilePictureUrl');
    this.previewImage = this.element.querySelector('#preview-image');

    if (this.closeBtn) {
      this.closeBtn.addEventListener('click', () => this.close());
    }

    if (this.cancelBtn) {
      this.cancelBtn.addEventListener('click', () => this.close());
    }

    this.element.addEventListener('click', (e) => {
      if (e.target === this.element) {
        this.close();
      }
    });

    if (this.form) {
      this.form.addEventListener('submit', (e) => {
        e.preventDefault();
        this.handleSubmit();
      });
    }

    if (this.profilePictureInput) {
      this.profilePictureInput.addEventListener('input', () => {
        this.previewProfileImage();
      });
    }

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.isOpen) {
        this.close();
      }
    });
  }

  populateForm() {
    const fullNameInput = this.element.querySelector('#fullName');
    const emailInput = this.element.querySelector('#email');
    const phoneInput = this.element.querySelector('#phone');
    const addressInput = this.element.querySelector('#address');
    const profilePictureInput = this.element.querySelector('#profilePictureUrl');

    fullNameInput.value = this.userData.fullName || '';
    emailInput.value = this.userData.email || '';
    phoneInput.value = this.userData.phone || '';
    addressInput.value = this.userData.address || '';
    profilePictureInput.value = this.userData.profilePictureUrl || '';

    this.previewProfileImage();
  }

  previewProfileImage() {
    const url = this.profilePictureInput.value.trim();
    const previewContainer = this.element.querySelector('#preview-image');

    if (url && this.isValidUrl(url)) {
      const img = new Image();
      img.onload = () => {
        previewContainer.innerHTML = `<img src="${url}" alt="Profile Preview">`;
      };
      img.onerror = () => {
        previewContainer.innerHTML = `
          <svg class="preview-placeholder" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path>
            <circle cx="12" cy="13" r="4"></circle>
          </svg>
        `;
      };
      img.src = url;
    } else {
      previewContainer.innerHTML = `
        <svg class="preview-placeholder" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path>
          <circle cx="12" cy="13" r="4"></circle>
        </svg>
      `;
    }
  }

  isValidUrl(string) {
    try {
      new URL(string);
      return true;
    } catch (_) {
      return false;
    }
  }

  async handleSubmit() {
    const formData = new FormData(this.form);
    const updates = {
      fullName: formData.get('fullName'),
      phone: formData.get('phone'),
      address: formData.get('address'),
      profilePictureUrl: formData.get('profilePictureUrl')
    };

    this.hideMessages();
    this.showLoading(true);

    try {
      await this.onSave(updates);
      this.showSuccess('Profile updated successfully!');
      setTimeout(() => this.close(), 1500);
    } catch (error) {
      this.showError(error.message || 'Failed to update profile');
    } finally {
      this.showLoading(false);
    }
  }

  show() {
    if (this.element) {
      this.element.style.display = 'flex';
      this.isOpen = true;
      document.body.style.overflow = 'hidden';

      this.showLoading(false);
    }
  }

  close() {
    if (this.element) {
      this.element.style.display = 'none';
      this.isOpen = false;
      document.body.style.overflow = 'auto';
      this.remove();
    }
  }

  remove() {
    if (this.element && this.element.parentNode) {
      this.element.parentNode.removeChild(this.element);
    }
    this.element = null;
  }

  showLoading(show) {
    if (this.loadingIndicator) {
      this.loadingIndicator.style.display = show ? 'flex' : 'none';
    }
    if (this.form) {
      this.form.style.display = show ? 'none' : 'flex';
    }
  }

  showError(message) {
    this.errorMessage.textContent = message;
    this.errorMessage.style.display = 'block';
  }

  showSuccess(message) {
    this.successMessage.textContent = message;
    this.successMessage.style.display = 'block';
    setTimeout(() => {
      this.successMessage.style.display = 'none';
    }, 3000);
  }

  showError(message) {
    this.errorMessage.textContent = message;
    this.errorMessage.style.display = 'block';
    setTimeout(() => {
      this.errorMessage.style.display = 'none';
    }, 5000);
  }

  hideMessages() {
    this.errorMessage.style.display = 'none';
    this.successMessage.style.display = 'none';
  }

  onSave(updates) {
    return Promise.resolve();
  }
}