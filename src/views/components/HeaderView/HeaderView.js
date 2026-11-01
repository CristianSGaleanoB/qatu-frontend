import './HeaderView.css';
import { View } from '../../../core/View.js';
import { subscribe, signOutUser, getCurrentUser } from '../../../services/api/AuthService.js';
import { conversationService } from '../../../services/api/ConversationService.js';
import { StoreService } from '../../../services/api/StoreService.js';
import { HeaderViewModel } from './HeaderViewModel.js';

import template from './HeaderView.html?raw';

export class HeaderView extends View {
    constructor() {
        super(new HeaderViewModel());
        this.unsubscribeAuth = null;
        this.storeService = new StoreService();
    }

    getTemplate() {
        return template;
    }

    initialize() {
        // Subscribe to auth changes to automatically update the header
        this.unsubscribeAuth = subscribe((user) => {
            this.updateHeader(user);
        });

        setTimeout(() => this.updateHeader(getCurrentUser()), 0);
    }

    destroy() {
        if (this.unsubscribeAuth) {
            this.unsubscribeAuth();
        }
        super.destroy();
    }

    async updateHeader(user) {
        if (!this.element) return;

        const navLinksContainer = this.element.querySelector('#nav-links-container');
        const authSection = this.element.querySelector('#auth-section');

        if (!navLinksContainer || !authSection) {
            return;
        }

        // Clear previous content
        navLinksContainer.innerHTML = '';
        authSection.innerHTML = '';

        let navLinks = [];

        console.log('HeaderView: updateHeader called with user:', user);

        if (user) {
            // --- LOGGED-IN USER (BUYER, SELLER, ADMIN) ---
            let storeLinkText = 'Setup Store';

            if (user.role === 'seller') {
                try {
                    const store = await this.storeService.getMyStore();
                    if (store) {
                        storeLinkText = 'Store';
                    }
                } catch (error) {
                    console.error('Error checking store status:', error);
                }
            }

            const baseLinks = [
                { text: 'Home', href: '/' },
                { text: 'Merry Christmas', href: '/christmas' },
                { text: 'Publish Product', href: '/publish-product' },
                { text: storeLinkText, href: '/setup-store' },
                { text: 'Messages', href: '/chat', badge: true },
            ];

            if (user.role === 'admin') {
                navLinks = [...baseLinks, { text: 'Dashboard', href: '/dashboard' }];
            } else {
                navLinks = baseLinks;
            }

            authSection.innerHTML = `
                <a href="/profile" class="nav-link profile-icon" aria-label="User Profile" style="display: flex; align-items: center; gap: 8px; color: var(--color-text-primary);">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" style="min-width: 24px; min-height: 24px; width: 24px; height: 24px; fill: currentColor;">
                        <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
                    </svg>
                    <span style="font-weight: 500;">Perfil</span>
                </a>
                <button id="logout-button" class="btn-logout">Logout</button>
            `;

            const logoutButton = authSection.querySelector('#logout-button');
            if (logoutButton) {
                logoutButton.addEventListener('click', async () => {
                    const result = await signOutUser();
                    if (result.success) {
                        window.router.navigate('/');
                    } else {
                        console.error('Failed to sign out:', result.error);
                    }
                });
            }

        } else {
            // --- NOT LOGGED-IN USER (GUEST) ---
            navLinks = [
                { text: 'Home', href: '/' },
                { text: 'Merry Christmas', href: '/christmas' }
            ];

            authSection.innerHTML = `
                <a href="/login" class="nav-link">Login</a>
                <a href="/register" class="nav-link">Register</a>
            `;
        }

        // Render navigation links for all cases
        navLinks.forEach(link => {
            const li = document.createElement('li');
            const a = document.createElement('a');
            a.textContent = link.text;
            a.href = link.href;
            a.className = 'nav-link';

            // Agregar badge de notificaciones para Messages
            if (link.badge) {
                const badge = document.createElement('span');
                badge.id = 'header-notification-badge';
                badge.className = 'notification-badge';
                badge.style.display = 'none';
                badge.textContent = '0';
                a.appendChild(badge);
            }

            li.appendChild(a);
            navLinksContainer.appendChild(li);
        });

        // Inicializar badge de notificaciones si el usuario está logueado
        if (user) {
            this.initializeNotificationBadge();
        }
    }

    initializeNotificationBadge() {
        // Suscribirse a actualizaciones de mensajes en tiempo real
        conversationService.onNewMessage((conversationId, message) => {
            this.updateNotificationBadge();
        });

        // Actualizar badge inicialmente
        this.updateNotificationBadge();

        // Actualizar badge cada 30 segundos (fallback)
        setInterval(() => {
            this.updateNotificationBadge();
        }, 30000);
    }

    updateNotificationBadge() {
        const badge = document.getElementById('header-notification-badge');
        if (!badge) return;

        const unreadCount = conversationService.getUnreadCount();

        if (unreadCount > 0) {
            badge.style.display = 'flex';
            badge.textContent = unreadCount > 99 ? '99+' : unreadCount;
        } else {
            badge.style.display = 'none';
        }
    }
}