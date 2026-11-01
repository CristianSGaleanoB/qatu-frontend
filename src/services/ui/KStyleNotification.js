/**
 * KStyleNotification - Minimalist notification system matching reference design
 * White background, colored top border, clean typography
 */

export class KStyleNotification {
    constructor() {
        this.container = null;
        this.notifications = new Map();
        this.notificationId = 0;
        this.maxNotifications = 3;
        this.defaultDuration = 8000;

        this.setupContainer();
        this.addStyles();
    }

    setupContainer() {
        if (this.container) return;

        this.container = document.createElement('div');
        this.container.id = 'kstyle-notification-container';
        this.container.className = 'kstyle-notification-container';
        document.body.appendChild(this.container);
    }

    addStyles() {
        if (document.getElementById('kstyle-notification-styles')) return;

        const styles = document.createElement('style');
        styles.id = 'kstyle-notification-styles';
        styles.textContent = `
            /* Main container */
            .kstyle-notification-container {
                position: fixed;
                top: 20px;
                right: 20px;
                z-index: 10000;
                pointer-events: none;
                display: flex;
                flex-direction: column;
                gap: 12px;
                max-width: 380px;
                width: 100%;
            }

            /* Base notification - Matching reference design */
            .kstyle-notification {
                background: #ffffff;
                border-radius: 8px;
                border-top: 4px solid #10b981;
                border: none;
                padding: 20px;
                box-shadow:
                    0 10px 25px rgba(0, 0, 0, 0.1),
                    0 4px 10px rgba(0, 0, 0, 0.04);
                display: flex;
                align-items: center;
                gap: 16px;
                pointer-events: auto;
                transform: translateX(420px);
                opacity: 0;
                transition: all 0.4s cubic-bezier(0.16, 1, 0.3, 1);
                position: relative;
                overflow: hidden;
                min-height: 80px;
                max-width: 400px;
                width: 100%;
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
                backdrop-filter: blur(10px);
            }

            /* Entry animation */
            .kstyle-notification.show {
                transform: translateX(0);
                opacity: 1;
            }

            /* Exit animation */
            .kstyle-notification.hide {
                transform: translateX(400px);
                opacity: 0;
                margin-bottom: -90px;
            }

            /* Icon - Matching reference design */
            .kstyle-notification-icon {
                width: 40px;
                height: 40px;
                border-radius: 8px;
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: 18px;
                flex-shrink: 0;
                background: #f0fdf4;
                color: #16a34a;
                border: 1px solid #dcfce7;
                font-weight: 600;
            }

            /* Type-specific icon colors */
            .kstyle-notification-icon.session {
                background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%);
                color: #d97706;
                border: 2px solid #f59e0b;
                box-shadow: 0 0 20px rgba(245, 158, 11, 0.3);
                animation: sessionPulse 2s infinite;
            }

            .kstyle-notification-icon.warning {
                background: #fef2f2;
                color: #ef4444;
                border-color: #fecaca;
            }

            .kstyle-notification-icon.info {
                background: #eff6ff;
                color: #3b82f6;
                border-color: #dbeafe;
            }

            .kstyle-notification-icon.success {
                background: #f0fdf4;
                color: #16a34a;
                border-color: #dcfce7;
            }

            .kstyle-notification-icon.danger {
                background: #fef2f2;
                color: #ef4444;
                border-color: #fecaca;
            }

            /* Text content styling */
            .kstyle-notification-content {
                flex: 1;
                min-width: 0;
                display: flex;
                flex-direction: column;
                justify-content: center;
            }

            .kstyle-notification-title {
                font-size: 15px;
                font-weight: 600;
                margin: 0 0 4px 0;
                color: #111827;
                line-height: 1.2;
                letter-spacing: -0.01em;
            }

            .kstyle-notification-message {
                font-size: 14px;
                color: #6b7280;
                line-height: 1.4;
                margin: 0;
                word-wrap: break-word;
                font-weight: 400;
            }

            /* Action button styling */
            .kstyle-notification-action {
                background: #10b981;
                color: #ffffff;
                border: none;
                border-radius: 6px;
                padding: 8px 16px;
                font-size: 13px;
                font-weight: 500;
                cursor: pointer;
                transition: all 0.2s ease;
                white-space: nowrap;
                margin-top: 6px;
                box-shadow: 0 2px 4px rgba(16, 185, 129, 0.2);
            }

            .kstyle-notification-action:hover {
                background: #059669;
                transform: translateY(-1px);
                box-shadow: 0 4px 8px rgba(16, 185, 129, 0.3);
            }

            .kstyle-notification-action:active {
                transform: translateY(0);
                box-shadow: 0 2px 4px rgba(16, 185, 129, 0.2);
            }

            /* Session notification special action button */
            .kstyle-notification.session .kstyle-notification-action {
                background: linear-gradient(135deg, #f59e0b 0%, #fbbf24 100%);
                color: #ffffff;
                border: none;
                border-radius: 8px;
                padding: 10px 20px;
                font-size: 14px;
                font-weight: 600;
                box-shadow: 0 4px 12px rgba(245, 158, 11, 0.3);
                position: relative;
                overflow: hidden;
            }

            .kstyle-notification.session .kstyle-notification-action::before {
                content: '';
                position: absolute;
                top: 0;
                left: -100%;
                width: 100%;
                height: 100%;
                background: linear-gradient(90deg, transparent, rgba(255,255,255,0.3), transparent);
                transition: left 0.5s ease;
            }

            .kstyle-notification.session .kstyle-notification-action:hover::before {
                left: 100%;
            }

            .kstyle-notification.session .kstyle-notification-action:hover {
                transform: translateY(-2px) scale(1.05);
                box-shadow: 0 8px 20px rgba(245, 158, 11, 0.4);
            }

            .kstyle-notification.session .kstyle-notification-action:active {
                transform: translateY(0) scale(0.98);
            }

            /* Top border color variants */
            .kstyle-notification.session {
                border-top-color: #f59e0b;
                border-left: 2px solid #f59e0b;
                border-right: 2px solid #f59e0b;
                border-bottom: 2px solid #f59e0b;
                box-shadow:
                    0 20px 40px rgba(245, 158, 11, 0.2),
                    0 8px 16px rgba(245, 158, 11, 0.15),
                    0 0 0 1px rgba(245, 158, 11, 0.1);
                background: linear-gradient(135deg, #ffffff 0%, #fffef7 100%);
                position: relative;
                overflow: hidden;
            }

            .kstyle-notification.session::before {
                content: '';
                position: absolute;
                top: 0;
                left: 0;
                right: 0;
                height: 4px;
                background: linear-gradient(90deg, #f59e0b, #fbbf24, #f59e0b);
                animation: progressGradient 2s linear infinite;
            }

            .kstyle-notification.warning {
                border-top-color: #f59e0b;
            }

            .kstyle-notification.info {
                border-top-color: #3b82f6;
            }

            .kstyle-notification.success {
                border-top-color: #10b981;
            }

            .kstyle-notification.danger {
                border-top-color: #ef4444;
            }

            /* Progress indicator for countdown */
            .kstyle-notification-progress {
                position: absolute;
                bottom: 0;
                left: 0;
                height: 3px;
                background: linear-gradient(90deg, #10b981, #059669);
                border-radius: 0 0 8px 8px;
                transition: width 1s linear;
                box-shadow: 0 0 10px rgba(16, 185, 129, 0.3);
            }

            /* Responsive */
            @media (max-width: 480px) {
                .kstyle-notification-container {
                    left: 16px;
                    right: 16px;
                    max-width: none;
                    top: 16px;
                }

                .kstyle-notification {
                    max-width: none;
                    padding: 18px;
                    min-height: 75px;
                }

                .kstyle-notification-icon {
                    width: 36px;
                    height: 36px;
                    font-size: 16px;
                }

                .kstyle-notification-title {
                    font-size: 14px;
                }

                .kstyle-notification-message {
                    font-size: 13px;
                }
            }

            /* Hover effects */
            .kstyle-notification:hover {
                transform: translateX(-5px) scale(1.02);
                box-shadow:
                    0 20px 40px rgba(0, 0, 0, 0.15),
                    0 8px 16px rgba(0, 0, 0, 0.1);
            }

            .kstyle-notification:hover .kstyle-notification-icon {
                transform: scale(1.1);
            }

            /* Enhanced animations */
            @keyframes slideInRight {
                from {
                    transform: translateX(420px);
                    opacity: 0;
                }
                to {
                    transform: translateX(0);
                    opacity: 1;
                }
            }

            @keyframes slideOutRight {
                from {
                    transform: translateX(0);
                    opacity: 1;
                }
                to {
                    transform: translateX(420px);
                    opacity: 0;
                }
            }

            .kstyle-notification.show {
                animation: slideInRight 0.4s cubic-bezier(0.16, 1, 0.3, 1);
            }

            .kstyle-notification.hide {
                animation: slideOutRight 0.3s ease-in;
            }

            /* Special animations for session notifications */
            @keyframes sessionPulse {
                0%, 100% {
                    transform: scale(1);
                    box-shadow: 0 0 20px rgba(245, 158, 11, 0.3);
                }
                50% {
                    transform: scale(1.05);
                    box-shadow: 0 0 30px rgba(245, 158, 11, 0.5);
                }
            }

            @keyframes progressGradient {
                0% {
                    background-position: 0% 50%;
                }
                50% {
                    background-position: 100% 50%;
                }
                100% {
                    background-position: 0% 50%;
                }
            }

            @keyframes sessionGlow {
                0%, 100% {
                    box-shadow:
                        0 20px 40px rgba(245, 158, 11, 0.2),
                        0 8px 16px rgba(245, 158, 11, 0.15),
                        0 0 0 1px rgba(245, 158, 11, 0.1);
                }
                50% {
                    box-shadow:
                        0 25px 50px rgba(245, 158, 11, 0.3),
                        0 12px 24px rgba(245, 158, 11, 0.2),
                        0 0 0 1px rgba(245, 158, 11, 0.2);
                }
            }

            /* Enhanced hover effect for session notifications */
            .kstyle-notification.session:hover {
                animation: sessionGlow 2s ease-in-out infinite;
                transform: translateX(-8px) scale(1.02);
            }

            .kstyle-notification.session:hover .kstyle-notification-icon {
                transform: scale(1.15) rotate(5deg);
            }
        `;
        document.head.appendChild(styles);
    }

    showNotification(type, message, title = '', config = {}) {
        const id = ++this.notificationId;
        const duration = config.duration || this.defaultDuration;

        if (this.notifications.size >= this.maxNotifications) {
            const oldestId = this.notifications.keys().next().value;
            this.hide(oldestId);
        }

        const notification = this.createNotification({
            id,
            type,
            title,
            message,
            action: config.action,
            actionText: config.actionText,
            progress: config.progress,
            duration
        });

        this.notifications.set(id, notification);
        this.container.appendChild(notification.element);

        setTimeout(() => {
            notification.element.classList.add('show');
        }, 10);

        if (duration > 0) {
            notification.timeout = setTimeout(() => {
                this.hide(id);
            }, duration);
        }

        if (config.progress && duration > 0) {
            this.setupProgress(notification, duration);
        }

        return id;
    }

    createNotification(config) {
        const element = document.createElement('div');
        element.className = `kstyle-notification ${config.type}`;
        element.dataset.notificationId = config.id;

        element.innerHTML = `
            <div class="kstyle-notification-icon ${config.type}">
                ${this.getIconForType(config.type)}
            </div>
            <div class="kstyle-notification-content">
                ${config.title ? `<div class="kstyle-notification-title">${config.title}</div>` : ''}
                <div class="kstyle-notification-message">${config.message}</div>
                ${config.action ? `<button class="kstyle-notification-action">${config.actionText}</button>` : ''}
            </div>
            ${config.progress ? '<div class="kstyle-notification-progress"></div>' : ''}
        `;

        if (config.action) {
            const actionButton = element.querySelector('.kstyle-notification-action');
            actionButton.addEventListener('click', (e) => {
                e.stopPropagation();
                config.action();
                this.hide(config.id);
            });
        }

        element.addEventListener('click', () => {
            if (!config.action) {
                this.hide(config.id);
            }
        });

        return {
            element,
            timeout: null,
            config
        };
    }

    getIconForType(type) {
        const icons = {
            session: '⏰',
            warning: '⚠️',
            info: 'ℹ️',
            success: '✓',
            danger: '✕'
        };
        return icons[type] || 'ℹ️';
    }

    setupProgress(notification, duration) {
        const progressBar = notification.element.querySelector('.kstyle-notification-progress');
        if (!progressBar) return;

        progressBar.style.width = '100%';
        progressBar.style.transition = `width ${duration}ms linear`;

        setTimeout(() => {
            progressBar.style.width = '0%';
        }, 50);
    }

    hide(id) {
        const notification = this.notifications.get(id);
        if (!notification) return;

        if (notification.timeout) {
            clearTimeout(notification.timeout);
        }

        notification.element.classList.add('hide');

        setTimeout(() => {
            if (notification.element && notification.element.parentNode) {
                notification.element.remove();
            }
            this.notifications.delete(id);
        }, 300);
    }

    hideAll() {
        this.notifications.forEach((notification, id) => {
            this.hide(id);
        });
    }

    // Convenience methods with improved defaults
    session(message, title = 'Session Warning', config = {}) {
        return this.showNotification('session', message, title, {
            duration: 0,
            progress: true,
            actionText: config.actionText || 'Extend Session',
            urgency: 'warning', // Special session styling
            ...config
        });
    }

    warning(message, title = 'Warning', config = {}) {
        return this.showNotification('warning', message, title, {
            duration: 6000,
            ...config
        });
    }

    info(message, title = 'Information', config = {}) {
        return this.showNotification('info', message, title, {
            duration: 5000,
            ...config
        });
    }

    success(message, title = 'Success', config = {}) {
        return this.showNotification('success', message, title, {
            duration: 4000,
            ...config
        });
    }

    danger(message, title = 'Error', config = {}) {
        return this.showNotification('danger', message, title, {
            duration: 8000,
            ...config
        });
    }
}

// Global singleton instance
export const kstyleNotification = new KStyleNotification();