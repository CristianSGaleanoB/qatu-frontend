/**
 * Admin User Management - Vanilla JavaScript
 * Handles user CRUD operations, authentication, filtering, and pagination
 */

// ============================================================================
// CONFIGURATION & STATE
// ============================================================================

const API_BASE_URL = '/api'; // Adjust based on your backend URL
const ITEMS_PER_PAGE = 20;
const SEARCH_DEBOUNCE_MS = 300;

// Application state
const state = {
    currentUser: null,
    authToken: null,
    users: [],
    currentPage: 1,
    totalPages: 1,
    totalUsers: 0,
    filters: {
        search: '',
        role: '',
        isActive: false
    },
    searchTimeout: null,
    currentEditingUserId: null
};

// ============================================================================
// INITIALIZATION
// ============================================================================

/**
 * Initialize the application when DOM is ready
 */
document.addEventListener('DOMContentLoaded', async () => {
    try {
        // Wait for Firebase to initialize
        await initFirebase();

        // Check authentication and authorization
        await checkAuth();

        // Set up event listeners
        setupEventListeners();

        // Load initial user data
        await loadUsers();

    } catch (error) {
        console.error('Initialization error:', error);
        showToast('Error al inicializar la aplicación', 'error');
        redirectToLogin();
    }
});

/**
 * Initialize Firebase configuration
 */
async function initFirebase() {
    // Check if Firebase is already initialized
    if (!firebase.apps.length) {
        // Initialize Firebase with your config
        // You should replace this with your actual Firebase config
        const firebaseConfig = {
            apiKey: "YOUR_API_KEY",
            authDomain: "YOUR_AUTH_DOMAIN",
            projectId: "YOUR_PROJECT_ID",
            storageBucket: "YOUR_STORAGE_BUCKET",
            messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
            appId: "YOUR_APP_ID"
        };
        firebase.initializeApp(firebaseConfig);
    }

    // Wait for auth state to be ready
    return new Promise((resolve, reject) => {
        const unsubscribe = firebase.auth().onAuthStateChanged(user => {
            unsubscribe();
            resolve();
        });

        setTimeout(() => reject(new Error('Firebase auth timeout')), 5000);
    });
}

/**
 * Check if user is authenticated and authorized as admin
 */
async function checkAuth() {
    // Try to get token from Firebase Auth
    const user = firebase.auth().currentUser;

    if (!user) {
        // Try to get from localStorage as fallback
        const storedToken = localStorage.getItem('firebaseToken');
        if (!storedToken) {
            alert('Acceso denegado: No estás autenticado');
            redirectToLogin();
            return;
        }
        state.authToken = storedToken;
    } else {
        state.authToken = await user.getIdToken();
    }

    // Verify user role from backend or token claims
    try {
        const userProfile = await fetchWithAuth('/api/auth/profile');

        if (userProfile.role !== 'admin') {
            alert('Acceso denegado: No tienes permisos de administrador');
            redirectToLogin();
            return;
        }

        state.currentUser = userProfile;
        updateHeader();

    } catch (error) {
        console.error('Auth check error:', error);
        alert('Acceso denegado');
        redirectToLogin();
    }
}

/**
 * Update header with current user info
 */
function updateHeader() {
    if (state.currentUser) {
        const nameElement = document.getElementById('currentUserName');
        nameElement.textContent = `${state.currentUser.firstName} ${state.currentUser.lastName}`;
    }
}

/**
 * Redirect to login page
 */
function redirectToLogin() {
    window.location.href = '/login.html';
}

// ============================================================================
// EVENT LISTENERS
// ============================================================================

/**
 * Set up all event listeners
 */
function setupEventListeners() {
    // Search input with debounce
    document.getElementById('searchInput').addEventListener('input', (e) => {
        clearTimeout(state.searchTimeout);
        state.searchTimeout = setTimeout(() => {
            state.filters.search = e.target.value;
            state.currentPage = 1;
            loadUsers();
        }, SEARCH_DEBOUNCE_MS);
    });

    // Role filter
    document.getElementById('roleFilter').addEventListener('change', (e) => {
        state.filters.role = e.target.value;
        state.currentPage = 1;
        loadUsers();
    });

    // Active status filter
    document.getElementById('activeFilter').addEventListener('change', (e) => {
        state.filters.isActive = e.target.checked;
        state.currentPage = 1;
        loadUsers();
    });

    // Logout button
    document.getElementById('logoutBtn').addEventListener('click', async () => {
        await firebase.auth().signOut();
        localStorage.removeItem('firebaseToken');
        redirectToLogin();
    });

    // Edit form submission
    document.getElementById('editUserForm').addEventListener('submit', handleEditSubmit);

    // Confirm modal buttons
    document.getElementById('confirmCancelBtn').addEventListener('click', () => {
        document.getElementById('confirmModal').close();
    });
}

// ============================================================================
// API FUNCTIONS
// ============================================================================

/**
 * Make authenticated fetch request
 * @param {string} endpoint - API endpoint
 * @param {object} options - Fetch options
 * @returns {Promise<any>} Response data
 */
async function fetchWithAuth(endpoint, options = {}) {
    const url = endpoint.startsWith('http') ? endpoint : `${API_BASE_URL}${endpoint}`;

    const headers = {
        'Authorization': `Bearer ${state.authToken}`,
        ...options.headers
    };

    // Don't set Content-Type for FormData
    if (options.body && !(options.body instanceof FormData)) {
        headers['Content-Type'] = 'application/json';
    }

    const response = await fetch(url, {
        ...options,
        headers
    });

    if (!response.ok) {
        const error = await response.json().catch(() => ({ message: 'Request failed' }));
        throw new Error(error.message || `HTTP ${response.status}`);
    }

    return response.json();
}

/**
 * Load users from API with current filters and pagination
 */
async function loadUsers() {
    try {
        showLoading(true);
        hideEmptyState();
        hideTable();

        // Build query parameters
        const params = new URLSearchParams({
            page: state.currentPage,
            limit: ITEMS_PER_PAGE
        });

        if (state.filters.search) {
            params.append('search', state.filters.search);
        }

        if (state.filters.role) {
            params.append('role', state.filters.role);
        }

        if (state.filters.isActive) {
            params.append('isActive', 'true');
        }

        // Fetch users
        const response = await fetchWithAuth(`/admin/users?${params.toString()}`);

        // Update state
        state.users = response.data || [];
        state.totalUsers = response.meta?.total || 0;
        state.totalPages = response.meta?.totalPages || 1;
        state.currentPage = response.meta?.page || 1;

        // Render results
        if (state.users.length === 0) {
            showEmptyState();
        } else {
            renderTable();
            renderPagination();
            showTable();
        }

    } catch (error) {
        console.error('Load users error:', error);
        showToast('Error al cargar usuarios: ' + error.message, 'error');
        showEmptyState();
    } finally {
        showLoading(false);
    }
}

/**
 * Get single user details
 * @param {string} userId - User ID
 * @returns {Promise<object>} User data
 */
async function getUser(userId) {
    return fetchWithAuth(`/admin/users/${userId}`);
}

/**
 * Update user
 * @param {string} userId - User ID
 * @param {object} data - Updated user data
 * @returns {Promise<object>} Updated user
 */
async function updateUser(userId, data) {
    return fetchWithAuth(`/admin/users/${userId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
    });
}

/**
 * Suspend user
 * @param {string} userId - User ID
 */
async function suspendUser(userId) {
    return fetchWithAuth(`/admin/users/${userId}/suspend`, {
        method: 'POST'
    });
}

/**
 * Activate user
 * @param {string} userId - User ID
 */
async function activateUser(userId) {
    return fetchWithAuth(`/admin/users/${userId}/activate`, {
        method: 'POST'
    });
}

/**
 * Delete user
 * @param {string} userId - User ID
 */
async function deleteUser(userId) {
    return fetchWithAuth(`/admin/users/${userId}`, {
        method: 'DELETE'
    });
}

// ============================================================================
// RENDERING FUNCTIONS
// ============================================================================

/**
 * Render users table
 */
function renderTable() {
    const tbody = document.getElementById('tableBody');
    tbody.innerHTML = '';

    state.users.forEach(user => {
        const row = createUserRow(user);
        tbody.appendChild(row);
    });

    // Update showing info
    const from = (state.currentPage - 1) * ITEMS_PER_PAGE + 1;
    const to = Math.min(state.currentPage * ITEMS_PER_PAGE, state.totalUsers);

    document.getElementById('showingFrom').textContent = from;
    document.getElementById('showingTo').textContent = to;
    document.getElementById('totalUsers').textContent = state.totalUsers;
}

/**
 * Create a table row for a user
 * @param {object} user - User data
 * @returns {HTMLElement} Table row element
 */
function createUserRow(user) {
    const tr = document.createElement('tr');
    tr.className = 'hover:bg-gray-50 transition';

    // Extract user data
    const fullName = `${user.firstName || ''} ${user.lastName || ''}`.trim();
    const photoUrl = user.photoURL || `https://ui-avatars.com/api/?name=${encodeURIComponent(fullName)}&background=random`;
    const isActive = user.isActive !== false; // Default to true if not specified
    const createdAt = user.createdAt ? new Date(user.createdAt).toLocaleDateString('es-ES') : 'N/A';

    tr.innerHTML = `
        <td class="px-6 py-4 whitespace-nowrap">
            <div class="flex items-center">
                <img class="h-10 w-10 rounded-full object-cover" src="${photoUrl}" alt="${fullName}">
                <div class="ml-4">
                    <div class="text-sm font-medium text-gray-900">${fullName}</div>
                </div>
            </div>
        </td>
        <td class="px-6 py-4 whitespace-nowrap">
            <div class="text-sm text-gray-900">${user.email || 'N/A'}</div>
        </td>
        <td class="px-6 py-4 whitespace-nowrap">
            ${getRoleBadge(user.role)}
        </td>
        <td class="px-6 py-4 whitespace-nowrap">
            ${getStatusBadge(isActive)}
        </td>
        <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
            ${createdAt}
        </td>
        <td class="px-6 py-4 whitespace-nowrap text-sm space-x-2">
            <button onclick="viewUser('${user.id}')" class="text-blue-600 hover:text-blue-900 font-medium">Ver</button>
            <button onclick="editUser('${user.id}')" class="text-indigo-600 hover:text-indigo-900 font-medium">Editar</button>
            ${isActive
            ? `<button onclick="confirmSuspend('${user.id}')" class="text-orange-600 hover:text-orange-900 font-medium">Suspender</button>`
            : `<button onclick="confirmActivate('${user.id}')" class="text-green-600 hover:text-green-900 font-medium">Activar</button>`
        }
            <button onclick="confirmDelete('${user.id}')" class="text-red-600 hover:text-red-900 font-medium">Eliminar</button>
        </td>
    `;

    return tr;
}

/**
 * Get role badge HTML
 * @param {string} role - User role
 * @returns {string} Badge HTML
 */
function getRoleBadge(role) {
    const badges = {
        admin: '<span class="px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-purple-100 text-purple-800">Administrador</span>',
        seller: '<span class="px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-blue-100 text-blue-800">Vendedor</span>',
        buyer: '<span class="px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">Comprador</span>'
    };

    return badges[role] || '<span class="px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-gray-100 text-gray-800">Desconocido</span>';
}

/**
 * Get status badge HTML
 * @param {boolean} isActive - Active status
 * @returns {string} Badge HTML
 */
function getStatusBadge(isActive) {
    return isActive
        ? '<span class="px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">Activo</span>'
        : '<span class="px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-red-100 text-red-800">Inactivo</span>';
}

/**
 * Render pagination controls
 */
function renderPagination() {
    const container = document.getElementById('paginationContainer');
    container.innerHTML = '';

    // Previous button
    const prevBtn = document.createElement('button');
    prevBtn.textContent = 'Anterior';
    prevBtn.className = `px-4 py-2 text-sm font-medium rounded-lg ${state.currentPage === 1
            ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
            : 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-300'
        }`;
    prevBtn.disabled = state.currentPage === 1;
    prevBtn.addEventListener('click', () => {
        if (state.currentPage > 1) {
            state.currentPage--;
            loadUsers();
        }
    });
    container.appendChild(prevBtn);

    // Page numbers
    const maxButtons = 5;
    let startPage = Math.max(1, state.currentPage - Math.floor(maxButtons / 2));
    let endPage = Math.min(state.totalPages, startPage + maxButtons - 1);

    if (endPage - startPage < maxButtons - 1) {
        startPage = Math.max(1, endPage - maxButtons + 1);
    }

    for (let i = startPage; i <= endPage; i++) {
        const pageBtn = document.createElement('button');
        pageBtn.textContent = i;
        pageBtn.className = `px-4 py-2 text-sm font-medium rounded-lg ${i === state.currentPage
                ? 'bg-blue-600 text-white'
                : 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-300'
            }`;
        pageBtn.addEventListener('click', () => {
            state.currentPage = i;
            loadUsers();
        });
        container.appendChild(pageBtn);
    }

    // Next button
    const nextBtn = document.createElement('button');
    nextBtn.textContent = 'Siguiente';
    nextBtn.className = `px-4 py-2 text-sm font-medium rounded-lg ${state.currentPage === state.totalPages
            ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
            : 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-300'
        }`;
    nextBtn.disabled = state.currentPage === state.totalPages;
    nextBtn.addEventListener('click', () => {
        if (state.currentPage < state.totalPages) {
            state.currentPage++;
            loadUsers();
        }
    });
    container.appendChild(nextBtn);
}

// ============================================================================
// MODAL FUNCTIONS
// ============================================================================

/**
 * View user details
 * @param {string} userId - User ID
 */
window.viewUser = async function (userId) {
    try {
        const response = await getUser(userId);
        const user = response.data || response;

        const fullName = `${user.firstName || ''} ${user.lastName || ''}`.trim();
        const photoUrl = user.photoURL || `https://ui-avatars.com/api/?name=${encodeURIComponent(fullName)}&background=random`;
        const isActive = user.isActive !== false;

        const content = document.getElementById('viewUserContent');
        content.innerHTML = `
            <div class="space-y-4">
                <div class="flex items-center gap-4">
                    <img src="${photoUrl}" alt="${fullName}" class="w-20 h-20 rounded-full object-cover">
                    <div>
                        <h3 class="text-xl font-bold text-gray-900">${fullName}</h3>
                        <p class="text-gray-600">${user.email}</p>
                    </div>
                </div>
                
                <div class="grid grid-cols-2 gap-4 pt-4 border-t border-gray-200">
                    <div>
                        <p class="text-sm text-gray-500">Rol</p>
                        <p class="font-medium mt-1">${getRoleText(user.role)}</p>
                    </div>
                    <div>
                        <p class="text-sm text-gray-500">Estado</p>
                        <p class="font-medium mt-1">${isActive ? 'Activo' : 'Inactivo'}</p>
                    </div>
                    <div>
                        <p class="text-sm text-gray-500">Teléfono</p>
                        <p class="font-medium mt-1">${user.phone || 'No especificado'}</p>
                    </div>
                    <div>
                        <p class="text-sm text-gray-500">Fecha de Registro</p>
                        <p class="font-medium mt-1">${user.createdAt ? new Date(user.createdAt).toLocaleDateString('es-ES') : 'N/A'}</p>
                    </div>
                </div>
            </div>
        `;

        document.getElementById('viewUserModal').showModal();

    } catch (error) {
        console.error('View user error:', error);
        showToast('Error al cargar detalles del usuario', 'error');
    }
};

/**
 * Edit user
 * @param {string} userId - User ID
 */
window.editUser = async function (userId) {
    try {
        // Check if trying to edit own account
        if (state.currentUser && userId === state.currentUser.id) {
            showToast('No puedes modificar tu propia cuenta', 'warning');
            return;
        }

        const response = await getUser(userId);
        const user = response.data || response;

        state.currentEditingUserId = userId;

        // Populate form
        document.getElementById('editFirstName').value = user.firstName || '';
        document.getElementById('editLastName').value = user.lastName || '';
        document.getElementById('editEmail').value = user.email || '';
        document.getElementById('editRole').value = user.role || 'buyer';
        document.getElementById('editPhone').value = user.phone || '';

        document.getElementById('editUserModal').showModal();

    } catch (error) {
        console.error('Edit user error:', error);
        showToast('Error al cargar usuario para edición', 'error');
    }
};

/**
 * Handle edit form submission
 * @param {Event} e - Submit event
 */
async function handleEditSubmit(e) {
    e.preventDefault();

    const userId = state.currentEditingUserId;
    if (!userId) return;

    try {
        const data = {
            firstName: document.getElementById('editFirstName').value,
            lastName: document.getElementById('editLastName').value,
            email: document.getElementById('editEmail').value,
            role: document.getElementById('editRole').value,
            phone: document.getElementById('editPhone').value
        };

        await updateUser(userId, data);

        document.getElementById('editUserModal').close();
        showToast('Usuario actualizado correctamente', 'success');

        // Reload current page
        await loadUsers();

    } catch (error) {
        console.error('Update user error:', error);
        showToast('Error al actualizar usuario: ' + error.message, 'error');
    }
}

/**
 * Confirm suspend user
 * @param {string} userId - User ID
 */
window.confirmSuspend = function (userId) {
    showConfirmModal(
        'Suspender Usuario',
        '¿Estás seguro de que deseas suspender este usuario? No podrá acceder al sistema.',
        async () => {
            try {
                await suspendUser(userId);
                showToast('Usuario suspendido correctamente', 'success');
                await loadUsers();
            } catch (error) {
                console.error('Suspend user error:', error);
                showToast('Error al suspender usuario: ' + error.message, 'error');
            }
        }
    );
};

/**
 * Confirm activate user
 * @param {string} userId - User ID
 */
window.confirmActivate = function (userId) {
    showConfirmModal(
        'Activar Usuario',
        '¿Estás seguro de que deseas activar este usuario?',
        async () => {
            try {
                await activateUser(userId);
                showToast('Usuario activado correctamente', 'success');
                await loadUsers();
            } catch (error) {
                console.error('Activate user error:', error);
                showToast('Error al activar usuario: ' + error.message, 'error');
            }
        }
    );
};

/**
 * Confirm delete user
 * @param {string} userId - User ID
 */
window.confirmDelete = function (userId) {
    // Check if trying to delete own account
    if (state.currentUser && userId === state.currentUser.id) {
        showToast('No puedes modificar tu propia cuenta', 'warning');
        return;
    }

    showConfirmModal(
        'Eliminar Usuario',
        '¿Estás seguro de que deseas eliminar este usuario? Esta acción no se puede deshacer.',
        async () => {
            try {
                await deleteUser(userId);
                showToast('Usuario eliminado correctamente', 'success');
                await loadUsers();
            } catch (error) {
                console.error('Delete user error:', error);

                // Check for specific error messages
                if (error.message.includes('último administrador') || error.message.includes('last admin')) {
                    showToast('No se puede eliminar el último administrador', 'error');
                } else {
                    showToast('Error al eliminar usuario: ' + error.message, 'error');
                }
            }
        },
        'bg-red-600 hover:bg-red-700'
    );
};

/**
 * Show confirmation modal
 * @param {string} title - Modal title
 * @param {string} message - Modal message
 * @param {Function} onConfirm - Callback on confirm
 * @param {string} buttonClass - CSS class for confirm button
 */
function showConfirmModal(title, message, onConfirm, buttonClass = 'bg-blue-600 hover:bg-blue-700') {
    document.getElementById('confirmTitle').textContent = title;
    document.getElementById('confirmMessage').textContent = message;

    const confirmBtn = document.getElementById('confirmActionBtn');
    confirmBtn.className = `px-4 py-2 text-white rounded-lg transition ${buttonClass}`;

    // Remove old event listeners by cloning
    const newBtn = confirmBtn.cloneNode(true);
    confirmBtn.parentNode.replaceChild(newBtn, confirmBtn);

    newBtn.addEventListener('click', async () => {
        document.getElementById('confirmModal').close();
        await onConfirm();
    });

    document.getElementById('confirmModal').showModal();
}

// ============================================================================
// UI STATE FUNCTIONS
// ============================================================================

/**
 * Show/hide loading state
 * @param {boolean} show - Show loading
 */
function showLoading(show) {
    document.getElementById('loadingState').classList.toggle('hidden', !show);
}

/**
 * Show empty state
 */
function showEmptyState() {
    document.getElementById('emptyState').classList.remove('hidden');
}

/**
 * Hide empty state
 */
function hideEmptyState() {
    document.getElementById('emptyState').classList.add('hidden');
}

/**
 * Show table
 */
function showTable() {
    document.getElementById('tableContainer').classList.remove('hidden');
}

/**
 * Hide table
 */
function hideTable() {
    document.getElementById('tableContainer').classList.add('hidden');
}

/**
 * Show toast notification
 * @param {string} message - Toast message
 * @param {string} type - Toast type (success, error, warning, info)
 */
function showToast(message, type = 'info') {
    const container = document.getElementById('toastContainer');

    const toast = document.createElement('div');
    toast.className = `toast-notification transform transition-all duration-300 ease-in-out ${getToastClass(type)}`;

    toast.innerHTML = `
        <div class="flex items-center gap-3 px-6 py-4 rounded-lg shadow-lg ${getToastBgClass(type)}">
            ${getToastIcon(type)}
            <p class="text-sm font-medium text-white">${message}</p>
        </div>
    `;

    container.appendChild(toast);

    // Animate in
    setTimeout(() => toast.classList.add('show'), 10);

    // Auto remove after 4 seconds
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 4000);
}

/**
 * Get toast CSS class based on type
 * @param {string} type - Toast type
 * @returns {string} CSS class
 */
function getToastClass(type) {
    return 'opacity-0 translate-x-full';
}

/**
 * Get toast background class
 * @param {string} type - Toast type
 * @returns {string} Background class
 */
function getToastBgClass(type) {
    const classes = {
        success: 'bg-green-600',
        error: 'bg-red-600',
        warning: 'bg-orange-600',
        info: 'bg-blue-600'
    };
    return classes[type] || classes.info;
}

/**
 * Get toast icon SVG
 * @param {string} type - Toast type
 * @returns {string} Icon HTML
 */
function getToastIcon(type) {
    const icons = {
        success: '<svg class="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path></svg>',
        error: '<svg class="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>',
        warning: '<svg class="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>',
        info: '<svg class="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>'
    };
    return icons[type] || icons.info;
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Get readable role text
 * @param {string} role - Role code
 * @returns {string} Readable role
 */
function getRoleText(role) {
    const roles = {
        admin: 'Administrador',
        seller: 'Vendedor',
        buyer: 'Comprador'
    };
    return roles[role] || 'Desconocido';
}
