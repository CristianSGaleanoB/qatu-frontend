import './ChatView.css';
import { View } from '../../../core/View.js';
import { conversationService } from '../../../services/api/ConversationService.js';
import { getCurrentUser } from '../../../services/api/AuthService.js';
import { apiClient } from '../../../services/api/apiClient.js';

export class ChatView extends View {
    constructor() {
        super();
        this.conversations = new Map();
        this.currentConversation = null;
        this.currentUser = getCurrentUser();
        this.isLoading = false;
        this.searchTimeout = null;
    }

    async render(container) {
        container.innerHTML = '';

        const chatContainer = document.createElement('div');
        chatContainer.innerHTML = this.getTemplate();
        container.appendChild(chatContainer);

        // Verificar autenticación primero
        this.currentUser = getCurrentUser();

        if (!this.currentUser) {
            console.error('User not authenticated, redirecting to login');
            window.router.navigate('/login');
            return;
        }



        this.initializeElements();
        this.setupEventListeners();

        // Hacer el chatView disponible globalmente para los onclick handlers
        window.chatView = this;

        // Conectar al servicio MQTT
        conversationService.subscribeToRealTimeUpdates(this.currentUser.id);

        // Cargar conversaciones iniciales
        await this.loadConversations();
    }

    getTemplate() {
        return `
            <div class="chat-container">
                <div class="chat-header">
                    <div class="header-left">
                        <button class="back-btn" onclick="window.router.navigate('/')">← Back</button>
                        <h2>Messages</h2>
                    </div>
                    <div class="header-right">
                        <button class="new-chat-btn" onclick="window.chatView.startNewChat()">+ New Chat</button>
                        <!-- Notification badge removed by user request -->
                    </div>
                </div>
                <div class="chat-content">
                    <div class="conversations-list" id="conversations-list">
                        <div class="loading-spinner" id="conversations-loading">Loading conversations...</div>
                        <div class="empty-state" id="empty-conversations" style="display: none;">
                            <div class="empty-icon">💬</div>
                            <h3>No conversations yet</h3>
                            <p>Start a conversation about a product</p>
                            <button class="primary-btn" onclick="window.router.navigate('/')">Browse Products</button>
                        </div>
                    </div>
                    <div class="conversation-view" id="conversation-view" style="display: none;">
                        <div class="conversation-header">
                            <button class="back-btn" onclick="window.chatView.showConversationsList()">←</button>
                            <div class="conversation-info">
                                <div class="seller-avatar">
                                    <img id="seller-avatar-img" src="https://via.placeholder.com/40" alt="Seller">
                                </div>
                                <div class="conversation-details">
                                    <h3 id="seller-name">Seller Name</h3>
                                    <p id="product-name">Product Name</p>
                                </div>
                            </div>
                            <div class="conversation-actions">
                                <button class="view-product-btn" id="view-product-btn" title="View Product">🛍️</button>
                            </div>
                        </div>
                        <div class="messages-container" id="messages-container">
                            <div class="loading-spinner" id="messages-loading">Loading messages...</div>
                            <div class="empty-messages" id="empty-messages" style="display: none;">
                                <p>No messages yet. Start the conversation!</p>
                            </div>
                            <div class="messages-list" id="messages-list"></div>
                        </div>
                        <div class="message-form-container">
                            <form class="message-form" id="message-form">
                                <div class="message-input-wrapper">
                                    <input type="text" id="message-input" class="message-input" placeholder="Type your message..." maxlength="500" autocomplete="off">
                                    <button type="button" class="emoji-btn" id="emoji-btn" title="Add emoji">😊</button>
                                    <button type="submit" class="send-btn" id="send-btn" title="Send message">
                                        <span class="send-icon">➤</span>
                                    </button>
                                </div>
                                <div class="message-info">
                                    <span class="char-count" id="char-count">0/500</span>
                                    <span class="status" id="message-status"></span>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    initializeElements() {
        this.elements = {
            conversationsList: document.getElementById('conversations-list'),
            conversationsLoading: document.getElementById('conversations-loading'),
            emptyConversations: document.getElementById('empty-conversations'),
            conversationView: document.getElementById('conversation-view'),
            messagesContainer: document.getElementById('messages-container'),
            messagesLoading: document.getElementById('messages-loading'),
            emptyMessages: document.getElementById('empty-messages'),
            messagesList: document.getElementById('messages-list'),
            messageForm: document.getElementById('message-form'),
            messageInput: document.getElementById('message-input'),
            sendBtn: document.getElementById('send-btn'),
            charCount: document.getElementById('char-count'),
            messageStatus: document.getElementById('message-status'),
            sellerAvatarImg: document.getElementById('seller-avatar-img'),
            sellerName: document.getElementById('seller-name'),
            productName: document.getElementById('product-name'),
            viewProductBtn: document.getElementById('view-product-btn'),
            notificationBadge: document.getElementById('notification-badge'),
            unreadCount: document.getElementById('unread-count'),
            emojiBtn: document.getElementById('emoji-btn')
        };
    }

    setupEventListeners() {
        // Formulario de mensaje
        this.elements.messageForm.addEventListener('submit', (e) => {
            e.preventDefault();
            this.sendMessage();
        });

        // Input de mensaje
        this.elements.messageInput.addEventListener('input', () => {
            this.updateCharCount();
            this.updateSendButton();
        });

        // Emoji button (simple input por ahora)
        this.elements.emojiBtn.addEventListener('click', () => {
            const emojis = ['😊', '😂', '❤️', '👍', '🎉', '🔥', '💯', '✅'];
            const randomEmoji = emojis[Math.floor(Math.random() * emojis.length)];
            this.insertEmoji(randomEmoji);
        });

        // Suscribirse a actualizaciones en tiempo real
        conversationService.onNewMessage((conversationId, message) => {
            this.handleNewMessage(conversationId, message);
        });

        conversationService.onConversationUpdate((conversation) => {
            this.handleConversationUpdate(conversation);
        });
    }

    async loadConversations() {
        if (this.isLoading) return;
        this.isLoading = true;

        try {
            this.showConversationsLoading();

            const result = await conversationService.getMyConversations();

            let conversations = [];

            // Verificar si vienen en result.data, directamente en result, o en result.conversations
            if (result.data) {
                conversations = result.data;
            } else if (Array.isArray(result)) {
                conversations = result;
            } else if (result.conversations) {
                conversations = result.conversations;
            }

            this.conversations.clear();

            conversations.forEach(conv => {
                this.conversations.set(conv.id, conv);
            });

            this.renderConversations(conversations);
            this.updateNotificationBadge();

        } catch (error) {
            console.error('Error loading conversations:', error);
            this.showError('Failed to load conversations');
        } finally {
            this.isLoading = false;
        }
    }

    renderConversations(conversations) {
        this.hideConversationsLoading();

        if (conversations.length === 0) {
            this.elements.emptyConversations.style.display = 'block';
            return;
        }

        this.elements.emptyConversations.style.display = 'none';

        const conversationsHTML = conversations.map(conv => {
            const lastMessage = conv.lastMessage;
            const storeName = conv.store?.name || conv.seller?.fullName || 'Unknown Store';
            const productName = conv.product?.name || 'Product';
            const avatarUrl = conv.seller?.profilePictureUrl || 'https://via.placeholder.com/48';
            const lastMessageTime = this.formatTime(lastMessage?.createdAt);
            const hasUnread = this.hasUnreadMessages(conv);

            return `
                <div class="conversation-item ${this.currentConversation?.id === conv.id ? 'active' : ''}"
                     onclick="window.chatView.openConversation('${conv.id}')">
                    <img src="${avatarUrl}" alt="${storeName}" class="conversation-avatar">
                    <div class="conversation-info">
                        <div class="conversation-seller">${productName}</div>
                        <div class="conversation-product">${storeName}</div>
                        <div class="conversation-message">${lastMessage?.content || 'No messages yet'}</div>
                    </div>
                    <div class="conversation-time">${lastMessageTime}</div>
                    <!-- Unread indicator removed by user request -->
                </div>
            `;
        }).join('');

        this.elements.conversationsList.innerHTML = conversationsHTML;
    }

    async openConversation(conversationId) {
        this.currentConversation = this.conversations.get(conversationId);

        // Actualizar UI
        document.querySelectorAll('.conversation-item').forEach(item => {
            item.classList.remove('active');
        });
        event.currentTarget.classList.add('active');

        this.showConversationView();
        await this.loadConversationMessages(conversationId);
    }

    async loadConversationMessages(conversationId) {
        try {
            this.showMessagesLoading();

            const { messages } = await conversationService.getConversationMessages(conversationId);
            this.renderMessages(messages);

            // Marcar mensajes como leídos
            await conversationService.markMessagesAsRead(conversationId);

        } catch (error) {
            console.error('Error loading messages:', error);
            this.showError('Failed to load messages');
        } finally {
            this.hideMessagesLoading();
        }
    }

    renderMessages(messages) {
        // Ensure messages is an array
        const msgs = messages || [];

        if (msgs.length === 0) {
            this.elements.emptyMessages.style.display = 'block';
            this.elements.messagesList.innerHTML = '';
            return;
        }

        this.elements.emptyMessages.style.display = 'none';

        const messagesHTML = msgs.map(msg => {
            const isSent = msg.senderId === this.currentUser.id;
            const status = this.getMessageStatusIcon(msg.status);
            const time = this.formatTime(msg.createdAt);

            return `
                <div class="message ${isSent ? 'sent' : 'received'}">
                    <div class="message-bubble">
                        ${this.escapeHtml(msg.content)}
                    </div>
                    <div class="message-info">
                        <span>${time}</span>
                        ${isSent ? `<span class="message-status status-${msg.status}">${status}</span>` : ''}
                    </div>
                </div>
            `;
        }).join('');

        this.elements.messagesList.innerHTML = messagesHTML;
        this.scrollToBottom();
    }

    async sendMessage() {
        const content = this.elements.messageInput.value.trim();

        if (!content) return;

        if (!this.currentConversation) {
            this.showError('No conversation selected');
            return;
        }

        try {
            this.elements.sendBtn.disabled = true;
            this.elements.messageStatus.textContent = 'Sending...';

            const message = await conversationService.sendMessage(
                this.currentConversation.id,
                content
            );

            // Limpiar input
            this.elements.messageInput.value = '';
            this.updateCharCount();

            // El mensaje se mostrará automáticamente por la suscripción MQTT
            this.elements.messageStatus.textContent = '';

        } catch (error) {
            console.error('Error sending message:', error);
            this.elements.messageStatus.textContent = 'Failed to send';
            this.showError('Failed to send message');
        } finally {
            this.elements.sendBtn.disabled = false;
            this.updateSendButton();
        }
    }

    handleNewMessage(conversationId, message) {
        if (this.currentConversation?.id === conversationId) {
            // Agregar mensaje a la conversación actual
            this.addMessageToChat(message);
            this.scrollToBottom();

            // Marcar como leído si estamos en la conversación
            conversationService.markMessagesAsRead(conversationId);
        } else {
            // Actualizar la lista de conversaciones
            this.loadConversations();
        }

        this.updateNotificationBadge();
    }

    handleConversationUpdate(conversation) {
        this.conversations.set(conversation.id, conversation);

        if (this.currentConversation?.id === conversation.id) {
            this.currentConversation = conversation;
            this.updateConversationHeader();
        }

        this.renderConversations(Array.from(this.conversations.values()));
    }

    addMessageToChat(message) {
        const isSent = message.senderId === this.currentUser.id;
        const status = this.getMessageStatusIcon(message.status);
        const time = this.formatTime(message.createdAt);

        const messageElement = document.createElement('div');
        messageElement.className = `message ${isSent ? 'sent' : 'received'}`;
        messageElement.innerHTML = `
            <div class="message-bubble">
                ${this.escapeHtml(message.content)}
            </div>
            <div class="message-info">
                <span>${time}</span>
                ${isSent ? `<span class="message-status status-${message.status}">${status}</span>` : ''}
            </div>
        `;

        this.elements.messagesList.appendChild(messageElement);
        this.elements.emptyMessages.style.display = 'none';
    }

    updateConversationHeader() {
        if (!this.currentConversation) return;

        const storeName = this.currentConversation.store?.name || this.currentConversation.seller?.fullName || 'Unknown Store';
        const productName = this.currentConversation.product?.name || 'Product';
        const avatarUrl = this.currentConversation.seller?.profilePictureUrl || 'https://via.placeholder.com/40';

        // Swapped: sellerName element now shows Product, productName element now shows Store
        // Ideally we should rename the IDs in the HTML template too, but for now we just swap content
        this.elements.sellerName.textContent = productName;
        this.elements.productName.textContent = storeName;
        this.elements.sellerAvatarImg.src = avatarUrl;

        this.elements.viewProductBtn.onclick = () => {
            if (this.currentConversation.product?.id) {
                window.router.navigate(`/products/${this.currentConversation.product.id}`);
            }
        };
    }

    startNewChat() {
        // Por ahora, navegamos a la página principal para seleccionar un producto
        // Podríamos implementar un modal de búsqueda de productos
        this.showError('Select a product first, then click "Contact Seller"');
        window.router.navigate('/');
    }

    // Métodos UI
    showConversationsList() {
        this.elements.conversationsList.style.display = 'block';
        this.elements.conversationView.style.display = 'none';
        this.currentConversation = null;
    }

    showConversationView() {
        this.elements.conversationsList.style.display = 'none';
        this.elements.conversationView.style.display = 'flex';
        this.updateConversationHeader();
    }

    showConversationsLoading() {
        this.elements.conversationsLoading.style.display = 'block';
    }

    hideConversationsLoading() {
        this.elements.conversationsLoading.style.display = 'none';
    }

    showMessagesLoading() {
        this.elements.messagesLoading.style.display = 'block';
    }

    hideMessagesLoading() {
        this.elements.messagesLoading.style.display = 'none';
    }

    updateCharCount() {
        const length = this.elements.messageInput.value.length;
        this.elements.charCount.textContent = `${length}/500`;

        this.elements.charCount.className = 'char-count';
        if (length > 400) {
            this.elements.charCount.classList.add('warning');
        }
        if (length >= 500) {
            this.elements.charCount.classList.add('error');
        }
    }

    updateSendButton() {
        const hasContent = this.elements.messageInput.value.trim().length > 0;
        this.elements.sendBtn.disabled = !hasContent;
    }

    updateNotificationBadge() {
        // Notification badge disabled by user request
        /*
        const unreadCount = conversationService.getUnreadCount();

        if (unreadCount > 0) {
            this.elements.notificationBadge.style.display = 'flex';
            this.elements.unreadCount.textContent = unreadCount > 99 ? '99+' : unreadCount;
        } else {
            this.elements.notificationBadge.style.display = 'none';
        }
        */
    }

    insertEmoji(emoji) {
        const input = this.elements.messageInput;
        const start = input.selectionStart;
        const end = input.selectionEnd;
        const text = input.value;

        input.value = text.substring(0, start) + emoji + text.substring(end);
        input.selectionStart = input.selectionEnd = start + emoji.length;
        input.focus();

        this.updateCharCount();
        this.updateSendButton();
    }

    scrollToBottom() {
        this.elements.messagesContainer.scrollTop = this.elements.messagesContainer.scrollHeight;
    }

    // Utilidades
    formatTime(dateString) {
        if (!dateString) return '';

        const date = new Date(dateString);
        const now = new Date();
        const diffMs = now - date;
        const diffHours = Math.floor(diffMs / (1000 * 60 * 60));

        if (diffHours < 1) {
            const diffMinutes = Math.floor(diffMs / (1000 * 60));
            return `${diffMinutes}m ago`;
        } else if (diffHours < 24) {
            return `${diffHours}h ago`;
        } else {
            return date.toLocaleDateString();
        }
    }

    getMessageStatusIcon(status) {
        switch (status) {
            case 'sent': return '✓';
            case 'delivered': return '✓✓';
            case 'read': return '✓✓';
            default: return '';
        }
    }

    hasUnreadMessages(conversation) {
        if (!conversation.messages) return false;

        return conversation.messages.some(msg =>
            msg.status !== 'read' && msg.senderId !== this.currentUser.id
        );
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    showError(message) {
        // Implementar notificación de error (toast, alert, etc.)
        console.error(message);
        // Por ahora, solo logueamos
    }

    // Cleanup
    destroy() {
        conversationService.disconnect();
        if (this.searchTimeout) {
            clearTimeout(this.searchTimeout);
        }
    }
}