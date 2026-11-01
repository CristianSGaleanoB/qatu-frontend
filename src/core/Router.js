import { getCurrentUser } from '../services/api/AuthService.js';
import { DashboardView } from '../views/pages/Dashboard/DashboardView.js';

/**
 * Client-side router with protected routes and authentication guards.
 * Handles navigation, route matching, and view lifecycle management.
 */
export class Router {
    constructor() {
        this.routes = new Map();
        this.currentView = null;
        this.container = document.getElementById('app');
        this.protectedRoutes = new Set(['/setup-store', '/publish-product', '/profile']);
        this.adminRoutes = new Set(['/dashboard', '/admin/users']);

        window.addEventListener('popstate', () => this.handleRoute());
        document.addEventListener('click', (e) => {
            const link = e.target.closest('a');
            if (link && link.getAttribute('href')?.startsWith('/')) {
                e.preventDefault();
                this.navigate(link.getAttribute('href'));
            }
        });
    }

    /**
     * Registers a route with its corresponding View class.
     * @param {string} path - Route path (supports parameters with :param)
     * @param {class} ViewClass - View class to instantiate for this route
     */
    register(path, ViewClass) {
        this.routes.set(path, ViewClass);
    }

    /**
     * Navigates to the specified path and handles routing.
     * @param {string} path - Path to navigate to
     */
    navigate(path) {
        if (window.location.pathname === path) {
            return;
        }
        window.history.pushState({}, '', path);
        this.handleRoute();
    }

    /**
     * Handles the current route by matching it against registered routes.
     * Performs authentication checks and renders the appropriate view.
     */
    async handleRoute() {
        const path = window.location.pathname;
        const user = getCurrentUser();
        let params = {};

        // Admin Route Guard
        if (this.adminRoutes.has(path) && user?.role !== 'admin') {
            console.log(`Admin access to ${path} blocked. Redirecting to /unauthorized.`);
            this.navigate('/unauthorized');
            return;
        }

        // Route Guard: Check if path is protected and user is not logged in
        if (this.protectedRoutes.has(path) && !user) {
            console.log(`Access to ${path} blocked. Redirecting to /unauthorized.`);
            this.navigate('/unauthorized');
            return;
        }

        // Find matching route
        let ViewClass = null;
        for (const [routePath, view] of this.routes.entries()) {
            const routeParts = routePath.split('/');
            const pathParts = path.split('/');

            if (routeParts.length === pathParts.length) {
                let match = true;
                for (let i = 0; i < routeParts.length; i++) {
                    if (routeParts[i].startsWith(':')) {
                        params[routeParts[i].substring(1)] = pathParts[i];
                    } else if (routeParts[i] !== pathParts[i]) {
                        match = false;
                        break;
                    }
                }
                if (match) {
                    ViewClass = view;
                    break;
                }
            }
        }

        if (this.currentView) {
            if (this.currentView.viewModel && typeof this.currentView.viewModel.onDestroy === 'function') {
                await this.currentView.viewModel.onDestroy();
            }
            if (typeof this.currentView.destroy === 'function') {
                this.currentView.destroy();
            }
        }

        // Handle 404
        if (!ViewClass) {
            // Special case for dashboard to avoid showing 404 to non-admins
            if (this.adminRoutes.has(path)) {
                this.navigate('/');
                return;
            }
            ViewClass = this.routes.get('/404');
        }

        // Create and render new view
        if (ViewClass) {
            this.currentView = new ViewClass(params);
            if (this.currentView.viewModel && typeof this.currentView.viewModel.onInit === 'function') {
                // Do not await this. Let it run in the background.
                // This allows the view to render and mount, setting up subscriptions
                // before the data fetching is complete.
                this.currentView.viewModel.onInit();
            }
            this.container.innerHTML = '';
            await this.currentView.render(this.container);
            if (typeof this.currentView.onMounted === 'function') {
                this.currentView.onMounted();
            }
        } else {
            this.container.innerHTML = '<h1>404 Not Found</h1><p>No view registered for this path, and no /404 route is defined.</p>';
        }
    }
}
