import './DashboardView.css';
import { View } from '../../../core/View.js';
import { DashboardViewModel } from '../../../viewmodels/pages/DashboardViewModel.js';

import template from './DashboardView.html?raw';

export class DashboardView extends View {
  constructor(viewModel) {
    super(viewModel);
  }

  getTemplate() {
    return template;
  }

  onMounted() {
    this.bindRequestEventListeners();
    this.bindCategoryEventListeners();

    this.viewModel.subscribe('requests', () => this.updateRequestList());
    this.viewModel.subscribe('isLoadingRequests', () => this.updateRequestList());
    this.viewModel.subscribe('requestsError', () => this.updateRequestList());

    this.viewModel.subscribe('categories', () => this.updateCategoryList());
    this.viewModel.subscribe('isLoadingCategories', () => this.updateCategoryList());
    this.viewModel.subscribe('categoriesError', () => this.updateCategoryList());
    this.viewModel.subscribe('categoryForm', () => this.updateCategoryFormMessages());
    this.viewModel.subscribe('categoryError', () => this.updateCategoryFormMessages());
    this.viewModel.subscribe('categorySuccess', () => this.updateCategoryFormMessages());
  }

  // -------------------------
  // Seller Requests
  // -------------------------

  bindRequestEventListeners() {
    const container = this.element.querySelector('#requests-container');
    if (!container) return;

    container.addEventListener('click', async (event) => {
      const target = event.target;
      const item = target.closest('.request-item');
      if (!item) return;

      const id = item.dataset.id;

      if (target.classList.contains('approve-btn')) {
        await this.viewModel.approveRequest(id);
      } else if (target.classList.contains('reject-btn')) {
        const reason = window.prompt('Reason for rejection (optional):') || null;
        await this.viewModel.rejectRequest(id, reason);
      }
    });
  }

  updateRequestList() {
    const container = this.element.querySelector('#requests-container');
    if (!container) return;

    const { requests, isLoadingRequests, requestsError } = this.viewModel.getState();

    if (isLoadingRequests) {
      container.innerHTML = '<p>Loading requests...</p>';
      return;
    }

    if (requestsError) {
      container.innerHTML = `<p style="color:red;">${requestsError}</p>`;
      return;
    }

    if (!requests || requests.length === 0) {
      container.innerHTML = '<p>No pending seller requests.</p>';
      return;
    }

    container.innerHTML = requests
      .map(
        (req) => `
        <div class="request-item" data-id="${req.id}">
          <p><strong>User:</strong> ${req.user?.email || req.user?.id || 'Unknown'}</p>
          <p><strong>Status:</strong> ${req.status}</p>
          <button class="approve-btn">Approve</button>
          <button class="reject-btn">Reject</button>
        </div>
      `
      )
      .join('');
  }

  // -------------------------
  // Categories
  // -------------------------

  bindCategoryEventListeners() {
    const saveBtn = this.element.querySelector('#category-save-btn');
    const resetBtn = this.element.querySelector('#category-reset-btn');
    const listContainer = this.element.querySelector('#category-list-container');

    if (saveBtn) {
      saveBtn.addEventListener('click', async () => {
        this.readFormIntoViewModel();
        await this.viewModel.saveCategory();
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        this.viewModel.resetCategoryForm();
        this.updateCategoryFormFromState();
      });
    }

    if (listContainer) {
      listContainer.addEventListener('click', (event) => {
        const target = event.target;
        const item = target.closest('li[data-id]');
        if (!item) return;

        const id = item.dataset.id;
        const { categories } = this.viewModel.getState();
        const category = categories.find((c) => c.id === id);
        if (!category) return;

        if (target.classList.contains('category-edit-btn')) {
          this.viewModel.editCategory(category);
          this.updateCategoryFormFromState();
        }
      });
    }
  }

  updateCategoryList() {
    const listContainer = this.element.querySelector('#category-list-container');
    const loadingEl = this.element.querySelector('#category-loading');

    if (!listContainer || !loadingEl) return;

    const { categories, isLoadingCategories, categoriesError } = this.viewModel.getState();

    if (isLoadingCategories) {
      loadingEl.style.display = 'block';
      listContainer.innerHTML = '';
      return;
    } else {
      loadingEl.style.display = 'none';
    }

    if (categoriesError) {
      listContainer.innerHTML = `<li style="color:red;">${categoriesError}</li>`;
      return;
    }

    if (!categories || categories.length === 0) {
      listContainer.innerHTML = '<li>No categories found.</li>';
      return;
    }

    listContainer.innerHTML = categories
      .map(
        (category) => `
        <li data-id="${category.id}">
          <strong>${category.name}</strong> (${category.slug || 'no slug'})
          <span> - ${category.description || 'No description'}</span>
          <button type="button" class="category-edit-btn">Edit</button>
        </li>
      `
      )
      .join('');
  }

  readFormIntoViewModel() {
    const idInput = this.element.querySelector('#category-id');
    const nameInput = this.element.querySelector('#category-name');
    const slugInput = this.element.querySelector('#category-slug');
    const descInput = this.element.querySelector('#category-description');
    const iconInput = this.element.querySelector('#category-icon');
    const activeInput = this.element.querySelector('#category-active');

    const id = idInput.value || null;

    if (id) {
      this.viewModel.updateCategoryFormField('id', id);
    } else {
      this.viewModel.updateCategoryFormField('id', null);
    }
    this.viewModel.updateCategoryFormField('name', nameInput.value);
    this.viewModel.updateCategoryFormField('slug', slugInput.value);
    this.viewModel.updateCategoryFormField('description', descInput.value);
    this.viewModel.updateCategoryFormField('iconUrl', iconInput.value);
    this.viewModel.updateCategoryFormField('isActive', activeInput.checked);
  }

  updateCategoryFormFromState() {
    const { categoryForm } = this.viewModel.getState();

    const idInput = this.element.querySelector('#category-id');
    const nameInput = this.element.querySelector('#category-name');
    const slugInput = this.element.querySelector('#category-slug');
    const descInput = this.element.querySelector('#category-description');
    const iconInput = this.element.querySelector('#category-icon');
    const activeInput = this.element.querySelector('#category-active');

    if (!idInput) return;

    idInput.value = categoryForm.id || '';
    nameInput.value = categoryForm.name || '';
    slugInput.value = categoryForm.slug || '';
    descInput.value = categoryForm.description || '';
    iconInput.value = categoryForm.iconUrl || '';
    activeInput.checked = categoryForm.isActive !== false;
  }

  updateCategoryFormMessages() {
    const errorEl = this.element.querySelector('#category-error');
    const successEl = this.element.querySelector('#category-success');

    if (!errorEl || !successEl) return;

    const { categoryError, categorySuccess, categoryForm } = this.viewModel.getState();

    if (categoryError) {
      errorEl.textContent = categoryError;
      errorEl.style.display = 'block';
    } else {
      errorEl.style.display = 'none';
    }

    if (categorySuccess) {
      successEl.textContent = categorySuccess;
      successEl.style.display = 'block';
    } else {
      successEl.style.display = 'none';
    }

    // Mantener inputs sincronizados 
    this.updateCategoryFormFromState();
  }
}
