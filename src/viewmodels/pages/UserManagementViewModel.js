import { ViewModel } from '../../core/ViewModel.js';
import { getCurrentUser } from '../../services/api/AuthService.js';
import { API_BASE_URL } from '../../services/api/apiClient.js';
import { fetchApi } from '../../services/api/apiTelemetry.js';
import { getCurrentUserToken } from '../../services/auth/TokenService.js';

/**
 * UserManagementViewModel - Manages user CRUD operations and state
 * Handles API calls, filtering, pagination, and data management for admin user management
 */
export class UserManagementViewModel extends ViewModel {
    constructor() {
        super();
        this.state = {
            users: [],
            currentUserDetails: null,
            isLoading: false,
            error: null,
            success: null,
            currentPage: 1,
            totalPages: 1,
            total: 0,
            filters: {
                search: '',
                role: '',
                isActive: true
            }
        };

        this.API_BASE_URL = API_BASE_URL;
        this.ITEMS_PER_PAGE = 20;
    }

    /**
     * Get authentication token
     */
    async getAuthToken() {
        const token = await getCurrentUserToken();
        if (!token) {
            throw new Error('Not authenticated');
        }
        return token;
    }

    /**
     * Make authenticated API request
     */
    async fetchWithAuth(endpoint, options = {}) {
        try {
            const token = await this.getAuthToken();

            const headers = {
                'Authorization': `Bearer ${token}`,
                ...options.headers
            };

            if (options.body && !(options.body instanceof FormData)) {
                headers['Content-Type'] = 'application/json';
            }

            const response = await fetchApi(`${this.API_BASE_URL}${endpoint}`, {
                ...options,
                headers
            });

            if (!response.ok) {
                const error = await response.json().catch(() => ({ message: 'Request failed' }));
                throw new Error(error.message || `HTTP ${response.status}`);
            }

            if (response.status === 204) {
                return null;
            }

            return response.json();
        } catch (error) {
            console.error('API Error:', error);
            throw error;
        }
    }

    /**
     * Load users with current filters and pagination
     */
    async loadUsers() {
        try {
            this.setState('isLoading', true);
            this.setState('error', null);

            const { currentPage, filters } = this.getState();

            // Build query parameters
            const params = new URLSearchParams({
                page: currentPage,
                limit: this.ITEMS_PER_PAGE
            });

            if (filters.search) {
                params.append('search', filters.search);
            }

            if (filters.role) {
                params.append('role', filters.role);
            }

            if (filters.isActive) {
                params.append('isActive', 'true');
            }

            const response = await this.fetchWithAuth(`/admin/users?${params.toString()}`);


            const users = (response.data || []).map(user => {
                if (user.attributes) {
                    return {
                        id: user.id,
                        ...user.attributes,
                        fullName: user.attributes.fullName || ` `
                    };
                }
                return user;
            });

            this.setState('users', users);
            this.setState('total', response.meta?.total || 0);
            this.setState('totalPages', response.meta?.totalPages || 1);
            this.setState('currentPage', response.meta?.page || 1);

        } catch (error) {
            console.error('Load users error:', error);
            this.setState('error', error.message || 'Failed to load users');
            this.setState('users', []);
        } finally {
            this.setState('isLoading', false);
        }
    }

    /**
     * Update filter and reload users
     */
    async updateFilter(filterName, value) {
        const { filters } = this.getState();
        filters[filterName] = value;

        this.setState('filters', filters);
        this.setState('currentPage', 1);

        await this.loadUsers();
    }

    /**
     * Change page
     */
    async changePage(page) {
        const { totalPages } = this.getState();

        if (page < 1 || page > totalPages) return;

        this.setState('currentPage', page);
        await this.loadUsers();
    }

    /**
     * Load user details
     */
    async loadUserDetails(userId) {
        try {
            this.setState('isLoading', true);
            this.setState('error', null);

            const response = await this.fetchWithAuth(`/admin/users/${userId}`);
            let userData = response.data || response;


            if (userData.attributes) {
                userData = {
                    id: userData.id,
                    ...userData.attributes,
                    fullName: userData.attributes.fullName || `${userData.attributes.firstName || ''} ${userData.attributes.lastName || ''}`.trim()
                };
            }
            this.setState('currentUserDetails', userData);

        } catch (error) {
            this.setState('error', error.message || 'Failed to load user details');
        } finally {
            this.setState('isLoading', false);
        }
    }

    /**
     * Update user
     */
    async updateUser(data) {
        try {
            const { currentUserDetails } = this.getState();
            if (!currentUserDetails) {
                throw new Error('No user selected');
            }


            const currentUser = getCurrentUser();
            if (currentUser && currentUserDetails.id === currentUser.id) {
                this.setState('error', 'You cannot modify your own account');
                return false;
            }

            this.setState('isLoading', true);
            this.setState('error', null);
            this.setState('success', null);

            const payload = {
                data: {
                    type: 'user',
                    id: currentUserDetails.id,
                    attributes: data
                }
            };

            const response = await this.fetchWithAuth(`/admin/users/${currentUserDetails.id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            this.setState('success', 'User updated successfully');
            await this.loadUsers();

            return true;

        } catch (error) {
            console.error('Update user error:', error);
            this.setState('error', error.message || 'Failed to update user');
            return false;
        } finally {
            this.setState('isLoading', false);
        }
    }

    /**
     * Suspend user
     */
    async suspendUser(userId) {
        try {
            this.setState('isLoading', true);
            this.setState('error', null);
            this.setState('success', null);

            await this.fetchWithAuth(`/admin/users/${userId}/suspend`, {
                method: 'POST'
            });

            this.setState('success', 'User suspended successfully');
            await this.loadUsers();

        } catch (error) {
            console.error('Suspend user error:', error);
            this.setState('error', error.message || 'Failed to suspend user');
        } finally {
            this.setState('isLoading', false);
        }
    }

    /**
     * Activate user
     */
    async activateUser(userId) {
        try {
            this.setState('isLoading', true);
            this.setState('error', null);
            this.setState('success', null);

            await this.fetchWithAuth(`/admin/users/${userId}/activate`, {
                method: 'POST'
            });

            this.setState('success', 'User activated successfully');
            await this.loadUsers();

        } catch (error) {
            console.error('Activate user error:', error);
            this.setState('error', error.message || 'Failed to activate user');
        } finally {
            this.setState('isLoading', false);
        }
    }

    /**
     * Delete user
     */
    async deleteUser(userId) {
        try {
            const currentUser = getCurrentUser();
            if (currentUser && userId === currentUser.id) {
                this.setState('error', 'You cannot modify your own account');
                return;
            }

            this.setState('isLoading', true);
            this.setState('error', null);
            this.setState('success', null);

            const response = await this.fetchWithAuth(`/admin/users/${userId}`, {
                method: 'DELETE'
            });
            this.setState('success', 'User deleted successfully');
            await this.loadUsers();

        } catch (error) {
            console.error('Delete user error:', error);

            const errorMessage = error.message || 'Failed to delete user';

            if (errorMessage.includes('último administrador') ||
                errorMessage.includes('last admin') ||
                errorMessage.includes('cannot delete')) {
                this.setState('error', 'Cannot delete the last administrator');
            } else {
                this.setState('error', errorMessage);
            }
        } finally {
            this.setState('isLoading', false);
        }
    }

    /**
     * Clear messages
     */
    clearMessages() {
        this.setState('error', null);
        this.setState('success', null);
    }

    /**
     * Show error message
     */
    showError(message) {
        this.setState('error', message);
        this.setState('success', null);
    }

    /**
     * Show success message
     */
    showSuccess(message) {
        this.setState('success', message);
        this.setState('error', null);
    }
}
