import './styles/main.css';

import { Router } from './core/Router.js';
import { View } from './core/View.js';
import { ViewModel } from './core/ViewModel.js';

import './services/api/AuthService.js';
import { initializeApiTracing } from './services/api/apiTelemetry.js';

import { HomeView } from './views/pages/Home/HomeView.js';
import { PublishProductView } from './views/pages/PublishProduct/PublishProductView.js';
import { SetUpStoreView } from './views/pages/SetUpStore/SetUpStoreView.js';
import { ComponentDemoView } from './views/pages/ComponentDemo/ComponentDemoView.js';
import { ProductDetailView } from './views/pages/ProductDetails/ProductDetailView.js';
import { LoginView } from './views/pages/Login/LoginView.js';
import { RegisterView } from './views/pages/Register/RegisterView.js';
import { DashboardView } from './views/pages/Dashboard/DashboardView.js';
import { UserProfileView } from './views/pages/UserProfile/UserProfileView.js';
import { EditProductView } from './views/pages/EditProduct/EditProductView.js';
import { UserManagementView } from './views/pages/UserManagement/UserManagementView.js';
import UnauthorizedView from './views/pages/Unauthorized/UnauthorizedView.js';
import { ChatView } from './views/pages/Chat/ChatView.js';
import { ChristmasView } from './views/pages/Christmas/ChristmasView.js';

import { HeaderView } from './views/components/HeaderView/HeaderView.js';
import './views/components/ChristmasMode/ChristmasMode.css';
import { ChristmasMode } from './views/components/ChristmasMode/ChristmasMode.js';

void initializeApiTracing();

// --- Placeholder Pages for Routing ---

// NotFoundPage
/**
 * 404 Not Found page component.
 */
class NotFoundPage extends View {
    constructor() {
        super();
    }

    getTemplate() {
        return `
            <div style="text-align: center; padding: 50px;">
                <h1>404 - Page Not Found</h1>
                <p>The page you are looking for does not exist.</p>
                <nav>
                    <a href="/" style="margin: 0 10px;">Home</a>
                </nav>
            </div>
        `;
    }
}

document.addEventListener('DOMContentLoaded', async () => {
    const router = new Router();
    window.router = router;

    const headerContainer = document.createElement('div');
    document.body.prepend(headerContainer);
    const header = new HeaderView();
    await header.render(headerContainer);
    header.initialize();

    new ChristmasMode().mount();

    router.register('/', HomeView);
    router.register('/publish-product', PublishProductView);
    router.register('/setup-store', SetUpStoreView);
    router.register('/demo', ComponentDemoView);
    router.register('/products/:id', ProductDetailView);
    router.register('/products/:id/edit', EditProductView);
    router.register('/login', LoginView);
    router.register('/register', RegisterView);
    router.register('/profile', UserProfileView);
    router.register('/dashboard', DashboardView);
    router.register('/admin/users', UserManagementView);
    router.register('/unauthorized', UnauthorizedView);
    router.register('/chat', ChatView);
    router.register('/christmas', ChristmasView);
    router.register('/404', NotFoundPage);

    router.handleRoute();
});
