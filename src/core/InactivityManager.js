/**
 * Manages user session with automatic logout after inactivity timeout.
 * Integrates with AuthService and KStyleNotification for session handling.
 */

import { kstyleNotification } from '../services/ui/KStyleNotification.js';
import { signOutUser } from '../services/api/AuthService.js';

export class InactivityManager {
    constructor() {
        this.inactivityTimeout = null;
        this.warningTimeout = null;
        this.sessionTimeout = 15 * 60 * 1000; // 15 minutes
        this.warningTime = 60 * 1000; // Warning 1 minute before timeout
        this.isActive = false;
        this.events = [
            'mousedown', 'mousemove', 'keypress',
            'scroll', 'touchstart', 'click'
        ];

        this.warningNotificationId = null;
    }

    /**
     * Starts monitoring user activity for session management.
     * Sets up event listeners and begins inactivity timer.
     */
    startActivityMonitoring() {
        if (this.isActive) return;

        this.isActive = true;
        this.resetInactivityTimer();

        this.events.forEach(event => {
            document.addEventListener(event, this.handleActivity.bind(this), { passive: true });
        });

        this.setupTabSync();

        console.log('🟢 InactivityManager: Activity monitoring started (15 minutes)');
    }

    /**
     * Stops monitoring user activity and cleans up resources.
     * Clears timers, removes listeners, and hides notifications.
     */
    stopActivityMonitoring() {
        if (!this.isActive) return;

        this.isActive = false;

        if (this.inactivityTimeout) {
            clearTimeout(this.inactivityTimeout);
            this.inactivityTimeout = null;
        }

        if (this.warningTimeout) {
            clearTimeout(this.warningTimeout);
            this.warningTimeout = null;
        }

        if (this.warningNotificationId) {
            kstyleNotification.hide(this.warningNotificationId);
            this.warningNotificationId = null;
        }

        this.events.forEach(event => {
            document.removeEventListener(event, this.handleActivity);
        });

        localStorage.removeItem('sessionWarningShown');
        localStorage.removeItem('lastActivity');

        console.log('🔴 InactivityManager: Activity monitoring stopped');
    }

    /**
     * Handles user activity events and resets the inactivity timer.
     * Hides warning notification if active and updates last activity timestamp.
     */
    handleActivity = () => {
        if (!this.isActive) return;

        this.resetInactivityTimer();

        if (this.warningNotificationId) {
            kstyleNotification.hide(this.warningNotificationId);
            this.warningNotificationId = null;
            localStorage.removeItem('sessionWarningShown');
        }
    };

    /**
     * Resets the inactivity timer to extend the session.
     * Clears existing timers and sets new ones for warning and timeout.
     */
    resetInactivityTimer() {
        if (this.inactivityTimeout) {
            clearTimeout(this.inactivityTimeout);
        }

        if (this.warningTimeout) {
            clearTimeout(this.warningTimeout);
        }

        const now = Date.now();
        localStorage.setItem('lastActivity', now.toString());

        this.warningTimeout = setTimeout(() => {
            this.showWarningNotification();
        }, this.sessionTimeout - this.warningTime);

        this.inactivityTimeout = setTimeout(() => {
            this.handleSessionTimeout();
        }, this.sessionTimeout);
    }

    /**
     * Shows a warning notification before session expires.
     * Enhanced visual design with special styling for session notifications.
     */
    showWarningNotification() {
        if (!this.isActive) return;

        const warningShown = localStorage.getItem('sessionWarningShown');
        if (warningShown) return;

        localStorage.setItem('sessionWarningShown', 'true');

        const remainingMinutes = Math.ceil(this.warningTime / 60000);

        this.warningNotificationId = kstyleNotification.session(
            `⚠️ Your session will expire in ${remainingMinutes} minute due to inactivity. Click to extend your session.`,
            '🔔 Session Expiring Soon',
            {
                duration: 0, // Sticky
                progress: true,
                actionText: '⏰ Extend Session',
                urgency: 'critical',
                action: () => {
                    this.extendSession();
                }
            }
        );

        setTimeout(() => {
            if (this.warningNotificationId) {
                kstyleNotification.hide(this.warningNotificationId);
                this.warningNotificationId = null;
                localStorage.removeItem('sessionWarningShown');
            }
        }, this.warningTime);
    }

    /**
     * Extends the current session by resetting timers.
     * Shows success notification with enhanced visual feedback.
     */
    extendSession() {
        if (!this.isActive) return;

        kstyleNotification.success(
            '✅ Session extended successfully! You have 15 more minutes.',
            '🎉 Session Extended'
        );

        this.resetInactivityTimer();
        localStorage.removeItem('sessionWarningShown');

        console.log('🔄 Session extended for 15 more minutes');
    }

    /**
     * Handles session timeout by logging out the user.
     * Shows enhanced notification before logout.
     */
    async handleSessionTimeout() {
        if (!this.isActive) return;

        console.log('⏰ Session timeout due to inactivity');

        kstyleNotification.danger(
            '🚫 You have been automatically logged out due to 15 minutes of inactivity.',
            '⏰ Session Expired',
            {
                duration: 8000,
                actionText: '🔄 Login Again',
                action: () => {
                    window.location.href = '/login';
                }
            }
        );

        await new Promise(resolve => setTimeout(resolve, 1500));

        await signOutUser();
    }

    /**
     * Sets up cross-tab synchronization using localStorage events.
     * Ensures activity in one tab extends session in all tabs.
     */
    setupTabSync() {
        window.addEventListener('storage', (e) => {
            if (e.key === 'lastActivity' && e.newValue) {
                if (this.isActive) {
                    this.handleActivity();
                }
            }
        });
    }

    /**
     * Returns whether activity monitoring is currently active.
     * @returns {boolean} True if monitoring is active
     */
    isMonitoring() {
        return this.isActive;
    }

    /**
     * Gets the remaining time before session expires.
     * @returns {number} Remaining time in milliseconds
     */
    getRemainingTime() {
        const lastActivity = localStorage.getItem('lastActivity');
        if (!lastActivity || !this.isActive) return 0;

        const elapsed = Date.now() - parseInt(lastActivity);
        const remaining = Math.max(0, this.sessionTimeout - elapsed);
        return remaining;
    }
}

// Global singleton instance
export const inactivityManager = new InactivityManager();