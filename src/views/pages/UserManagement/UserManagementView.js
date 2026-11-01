import './UserManagementView.css';
import { View } from '../../../core/View.js';
import { UserManagementViewModel } from '../../../viewmodels/pages/UserManagementViewModel.js';

/**
 * UserManagementView - Admin page for managing users
 * Displays user list with filtering, pagination, and CRUD operations
 */
import template from './UserManagementView.html?raw';

export class UserManagementView extends View {
    constructor(viewModel) {
        super(viewModel);
        this.searchTimeout = null;
    }

    getTemplate() {
        return template;
    }

    /**
     * Called after the view is mounted to the DOM
     */
    onMounted() {
        this.bindEventListeners();
        this.bindSubscriptions();

        // Initial load
        this.viewModel.loadUsers();
    }

    /**
     * Bind all event listeners
     */
    bindEventListeners() {
        // Search input with debounce
        const searchInput = this.element.querySelector('#search-input');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                clearTimeout(this.searchTimeout);
                this.searchTimeout = setTimeout(() => {
                    this.viewModel.updateFilter('search', e.target.value);
                }, 300);
            });
        }

        // Role filter
        const roleFilter = this.element.querySelector('#role-filter');
        if (roleFilter) {
            roleFilter.addEventListener('change', (e) => {
                this.viewModel.updateFilter('role', e.target.value);
            });
        }

        // Active filter
        const activeFilter = this.element.querySelector('#active-filter');
        if (activeFilter) {
            activeFilter.addEventListener('change', (e) => {
                this.viewModel.updateFilter('isActive', e.target.checked);
            });
        }

        // Edit user form
        const editForm = this.element.querySelector('#edit-user-form');
        if (editForm) {
            editForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.handleEditSubmit();
            });
        }

        // Modal close buttons
        document.addEventListener('click', (e) => {
            if (e.target.hasAttribute('data-close-modal')) {
                const modalType = e.target.getAttribute('data-close-modal');
                this.closeModal(modalType);
            }
        });

        // Event delegation for action buttons
        const usersContainer = this.element.querySelector('#users-container');
        if (usersContainer) {
            usersContainer.addEventListener('click', (e) => {
                const button = e.target.closest('[data-action]');
                if (!button) return;

                const userId = button.getAttribute('data-user-id');
                const action = button.getAttribute('data-action');

                switch (action) {
                    case 'view':
                        this.viewUser(userId);
                        break;
                    case 'edit':
                        this.editUser(userId);
                        break;
                    case 'suspend':
                        this.confirmSuspend(userId);
                        break;
                    case 'activate':
                        this.confirmActivate(userId);
                        break;
                    case 'delete':
                        this.confirmDelete(userId);
                        break;
                }
            });
        }

        // Pagination event delegation
        const paginationContainer = this.element.querySelector('#pagination-buttons');
        if (paginationContainer) {
            paginationContainer.addEventListener('click', (e) => {
                const button = e.target.closest('[data-page]');
                if (!button) return;

                const page = parseInt(button.getAttribute('data-page'));
                this.viewModel.changePage(page);
            });
        }

        // Confirm action button
        const confirmBtn = this.element.querySelector('#confirm-action-btn');
        if (confirmBtn) {
            confirmBtn.addEventListener('click', () => {
                if (this.pendingAction) {
                    const { type, userId } = this.pendingAction;
                    switch (type) {
                        case 'suspend':
                            this.viewModel.suspendUser(userId);
                            break;
                        case 'activate':
                            this.viewModel.activateUser(userId);
                            break;
                        case 'delete':
                            this.viewModel.deleteUser(userId);
                            break;
                    }
                }
                this.closeModal('confirm');
            });
        }
    }

    /**
     * Bind ViewModel subscriptions
     */
    bindSubscriptions() {
        this.viewModel.subscribe('users', () => this.renderTable());
        this.viewModel.subscribe('isLoading', () => {
            this.updateLoadingState();
            this.renderTable();
        });
        this.viewModel.subscribe('error', () => this.updateMessages());
        this.viewModel.subscribe('success', () => this.updateMessages());
        this.viewModel.subscribe('currentPage', () => this.renderTable());
        this.viewModel.subscribe('totalPages', () => this.renderPagination());
        this.viewModel.subscribe('total', () => this.renderPagination());
    }

    /**
     * Update loading state display
     */
    updateLoadingState() {
        const loadingEl = this.element.querySelector('#user-loading');
        const { isLoading } = this.viewModel.getState();

        if (loadingEl) {
            loadingEl.style.display = isLoading ? 'block' : 'none';
        }
    }

    /**
     * Update success/error messages
     */
    updateMessages() {
        const errorEl = this.element.querySelector('#user-error');
        const successEl = this.element.querySelector('#user-success');
        const { error, success } = this.viewModel.getState();

        if (errorEl) {
            if (error) {
                errorEl.textContent = error;
                errorEl.style.display = 'block';
            } else {
                errorEl.style.display = 'none';
            }
        }

        if (successEl) {
            if (success) {
                successEl.textContent = success;
                successEl.style.display = 'block';

                // Auto-hide success message after 3 seconds
                setTimeout(() => {
                    this.viewModel.clearMessages();
                    successEl.style.display = 'none';
                }, 3000);
            } else {
                successEl.style.display = 'none';
            }
        }
    }

    /**
     * Render users table
     */
    renderTable() {
        const container = this.element.querySelector('#users-container');
        if (!container) return;

        const { users, isLoading } = this.viewModel.getState();

        if (isLoading) {
            container.innerHTML = ''; // Clear table while loading
            return;
        }

        if (!users || users.length === 0) {
            container.innerHTML = this.getEmptyStateHTML();
            return;
        }

        container.innerHTML = `
      <div class="users-table">
        <table>
          <thead>
            <tr>
              <th>User</th>
              <th>Email</th>
              <th>Role</th>
              <th>Status</th>
              <th>Registered</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${users.map(user => this.getUserRowHTML(user)).join('')}
          </tbody>
        </table>
      </div>
    `;
    }

    /**
     * Get HTML for a single user row
     */
    getUserRowHTML(user) {

        const fullName = user.fullName || 'Unnamed User';
        const email = user.email || 'N/A';
        const avatar = user.photoURL || `https://ui-avatars.com/api/?name=${encodeURIComponent(fullName)}&background=random`;
        const isUserActive = user.isActive !== false;
        const registeredDate = user.createdAt ? new Date(user.createdAt).toLocaleDateString('en-US') : 'N/A';
        const role = user.role ? user.role.toLowerCase() : 'buyer';

        return `
      <tr>
        <td data-label="User">
          <div class="user-info">
            <img src="${avatar}" alt="${fullName}" class="user-avatar">
            <span class="user-name">${fullName}</span>
          </div>
        </td>
        <td data-label="Email">${email}</td>
        <td data-label="Role">
          <span class="role-badge ${role}">${this.getRoleText(role)}</span>
        </td>
        <td data-label="Status">
          <span class="status-badge ${isUserActive ? 'active' : 'inactive'}">
            ${isUserActive ? 'Active' : 'Inactive'}
          </span>
        </td>
        <td data-label="Registered">${registeredDate}</td>
        <td data-label="Actions">
          <div class="action-buttons">
            <button class="action-btn view" data-action="view" data-user-id="${user.id}">View</button>
            <button class="action-btn edit" data-action="edit" data-user-id="${user.id}">Edit</button>
            ${isUserActive
                ? `<button class="action-btn suspend" data-action="suspend" data-user-id="${user.id}">Suspend</button>`
                : `<button class="action-btn activate" data-action="activate" data-user-id="${user.id}">Activate</button>`
            }
            <button class="action-btn delete" data-action="delete" data-user-id="${user.id}">Delete</button>
          </div>
        </td>
      </tr>
    `;
    }

    /**
     * Get role text from role code
     */
    getRoleText(role) {
        const roles = {
            admin: 'Administrator',
            seller: 'Seller',
            buyer: 'Buyer'
        };
        return roles[role] || 'Unknown';
    }

    /**
     * Get empty state HTML
     */
    getEmptyStateHTML() {
        return `
      <div class="empty-state">
        <svg class="empty-state-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" 
            d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z">
          </path>
        </svg>
        <h3>No users found</h3>
        <p>Try adjusting your search or filter criteria.</p>
      </div>
    `;
    }

    /**
     * Render pagination controls
     */
    renderPagination() {
        const paginationSection = this.element.querySelector('#pagination-container');
        const paginationButtons = this.element.querySelector('#pagination-buttons');
        const { currentPage, totalPages, total, users } = this.viewModel.getState();

        if (!paginationSection || !paginationButtons) return;

        if (!users || users.length === 0) {
            paginationSection.style.display = 'none';
            return;
        }

        paginationSection.style.display = 'flex';

        // Update info
        const from = ((currentPage - 1) * 20) + 1;
        const to = Math.min(currentPage * 20, total);

        this.element.querySelector('#showing-from').textContent = from;
        this.element.querySelector('#showing-to').textContent = to;
        this.element.querySelector('#total-users').textContent = total;

        // Render buttons
        const buttons = [];

        // Previous button
        buttons.push(`
      <button class="page-btn" data-page="${currentPage - 1}" ${currentPage === 1 ? 'disabled' : ''}>
        Previous
      </button>
    `);

        // Page numbers
        const maxButtons = 5;
        let startPage = Math.max(1, currentPage - Math.floor(maxButtons / 2));
        let endPage = Math.min(totalPages, startPage + maxButtons - 1);

        if (endPage - startPage < maxButtons - 1) {
            startPage = Math.max(1, endPage - maxButtons + 1);
        }

        for (let i = startPage; i <= endPage; i++) {
            buttons.push(`
        <button class="page-btn ${i === currentPage ? 'active' : ''}" data-page="${i}">
          ${i}
        </button>
      `);
        }

        // Next button
        buttons.push(`
      <button class="page-btn" data-page="${currentPage + 1}" ${currentPage === totalPages ? 'disabled' : ''}>
        Next
      </button>
    `);

        paginationButtons.innerHTML = buttons.join('');
    }

    /**
     * View user details
     */
    async viewUser(userId) {
        try {
            await this.viewModel.loadUserDetails(userId);
            const { currentUserDetails } = this.viewModel.getState();

            if (!currentUserDetails) return;

            const content = this.element.querySelector('#view-user-content');
            if (content) {
                const fullName = currentUserDetails.fullName || 'Unnamed User';
                const avatar = currentUserDetails.photoURL || `https://ui-avatars.com/api/?name=${encodeURIComponent(fullName)}&background=random`;
                const isActive = currentUserDetails.isActive !== false;

                content.innerHTML = `
          <div class="user-detail">
            <div class="user-detail-header">
              <img src="${avatar}" alt="${fullName}" class="user-detail-avatar">
              <div class="user-detail-info">
                <h3>${fullName}</h3>
                <p>${currentUserDetails.email}</p>
              </div>
            </div>
            <div class="user-detail-grid">
              <div class="detail-item">
                <label>Role</label>
                <div class="value">${this.getRoleText(currentUserDetails.role)}</div>
              </div>
              <div class="detail-item">
                <label>Status</label>
                <div class="value">${isActive ? 'Active' : 'Inactive'}</div>
              </div>
              <div class="detail-item">
                <label>Phone</label>
                <div class="value">${currentUserDetails.phone || 'Not specified'}</div>
              </div>
              <div class="detail-item">
                <label>Registered</label>
                <div class="value">${currentUserDetails.createdAt ? new Date(currentUserDetails.createdAt).toLocaleDateString('en-US') : 'N/A'}</div>
              </div>
            </div>
          </div>
        `;
            }

            this.openModal('view-user');
        } catch (error) {
            console.error('Error viewing user:', error);
            this.viewModel.showError('Failed to load user details');
        }
    }

    /**
     * Open edit modal
     */
    async editUser(userId) {
        try {
            await this.viewModel.loadUserDetails(userId);
            const { currentUserDetails } = this.viewModel.getState();

            if (!currentUserDetails) return;

            // Populate form
            this.element.querySelector('#edit-fullName').value = currentUserDetails.fullName || '';
            this.element.querySelector('#edit-email').value = currentUserDetails.email || '';
            this.element.querySelector('#edit-role').value = currentUserDetails.role || 'buyer';
            this.element.querySelector('#edit-phone').value = currentUserDetails.phone || '';

            this.openModal('edit-user');
        } catch (error) {
            console.error('Error loading user for edit:', error);
            this.viewModel.showError('Failed to load user for editing');
        }
    }

    /**
     * Handle edit form submission
     */
    async handleEditSubmit() {
        const data = {
            fullName: this.element.querySelector('#edit-fullName').value,
            email: this.element.querySelector('#edit-email').value,
            role: this.element.querySelector('#edit-role').value,
            phone: this.element.querySelector('#edit-phone').value
        };

        const success = await this.viewModel.updateUser(data);

        if (success) {
            this.closeModal('edit-user');
        }
    }

    /**
     * Confirm suspend user
     */
    confirmSuspend(userId) {
        this.showConfirmModal(
            'Suspend User',
            'Are you sure you want to suspend this user? They will not be able to access the system.',
            async () => {
                await this.viewModel.suspendUser(userId);
                this.closeModal('confirm');
            }
        );
    }

    /**
     * Confirm activate user
     */
    confirmActivate(userId) {
        this.showConfirmModal(
            'Activate User',
            'Are you sure you want to activate this user?',
            async () => {
                await this.viewModel.activateUser(userId);
                this.closeModal('confirm');
            }
        );
    }

    /**
     * Confirm delete user
     */
    confirmDelete(userId) {
        this.showConfirmModal(
            'Delete User',
            'Are you sure you want to delete this user? This action cannot be undone.',
            async () => {
                await this.viewModel.deleteUser(userId);
                this.closeModal('confirm');
            }
        );
    }

    /**
     * Show confirmation modal
     */
    showConfirmModal(title, message, onConfirm) {
        const titleEl = this.element.querySelector('#confirm-title');
        const messageEl = this.element.querySelector('#confirm-message');
        const confirmBtn = this.element.querySelector('#confirm-action-btn');

        if (titleEl) titleEl.textContent = title;
        if (messageEl) messageEl.textContent = message;

        if (confirmBtn) {
            // Remove old event listeners by cloning
            const newBtn = confirmBtn.cloneNode(true);
            confirmBtn.parentNode.replaceChild(newBtn, confirmBtn);

            newBtn.addEventListener('click', onConfirm);
        }

        this.openModal('confirm');
    }

    /**
     * Open a modal
     */
    openModal(modalType) {
        const modal = this.element.querySelector(`#${modalType}-modal`);
        if (modal) {
            modal.style.display = 'block';
            document.body.style.overflow = 'hidden';
        }
    }

    /**
     * Close a modal
     */
    closeModal(modalType) {
        const modal = this.element.querySelector(`#${modalType}-modal`);
        if (modal) {
            modal.style.display = 'none';
            document.body.style.overflow = '';
        }
    }
}
