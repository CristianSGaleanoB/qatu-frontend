import { apiClient } from './apiClient.js';
import { mqttService } from '../mqtt/MQTTService.js';

export class ConversationService {
  constructor() {
    this.conversations = new Map();
    this.messageHandlers = new Set();
  }

  // Iniciar o reanudar una conversación sobre un producto
  async startConversation(productId) {
    try {
      const response = await apiClient.post('/conversations', {
        data: {
          type: 'conversations',
          attributes: {
            productId: productId
          }
        }
      });

      const conversation = response;

      if (!conversation || !conversation.id) {
        throw new Error('No conversation data received from server');
      }

      this.conversations.set(conversation.id, conversation);

      return conversation;
    } catch (error) {
      console.error('Error starting conversation:', error);
      throw error;
    }
  }

  // Obtener todas las conversaciones del usuario
  async getMyConversations(page = 1, pageSize = 20) {
    try {
      const response = await apiClient.get('/conversations/mine', {
        params: {
          'page[number]': page,
          'page[size]': pageSize,
          include: 'messages,product,store,seller'
        }
      });

      // Verificar si vienen en response.data o directamente
      let conversations = [];
      if (response.data) {
        conversations = response.data;
      } else if (Array.isArray(response)) {
        conversations = response;
      } else if (response.conversations) {
        conversations = response.conversations;
      }

      // Almacenar conversaciones localmente
      conversations.forEach(conv => {
        this.conversations.set(conv.id, conv);
      });

      return {
        conversations,
        meta: response.meta
      };
    } catch (error) {
      console.error('Error fetching conversations:', error);
      throw error;
    }
  }

  // Enviar un mensaje a una conversación
  async sendMessage(conversationId, content) {
    try {
      const response = await apiClient.post(`/conversations/${conversationId}/messages`, {
        data: {
          type: 'messages',
          attributes: {
            content: content.trim()
          }
        }
      });

      // apiClient returns the deserialized data directly (array)
      let message;
      if (Array.isArray(response)) {
        message = response[0];
      } else if (response.data) {
        message = response.data;
      } else {
        message = response;
      }

      // Use unified processing to handle deduplication between HTTP response and MQTT
      this.processIncomingMessage(conversationId, message);

      return message;
    } catch (error) {
      console.error('Error sending message:', error);
      throw error;
    }
  }

  // Obtener mensajes de una conversación específica
  async getConversationMessages(conversationId, page = 1, pageSize = 50) {
    try {
      const response = await apiClient.get(`/conversations/${conversationId}/messages`, {
        params: {
          'page[number]': page,
          'page[size]': pageSize
        }
      });

      // apiClient returns the deserialized data directly (array)
      const messages = Array.isArray(response) ? response : (response.data || []);

      return {
        messages: messages,
        meta: response.meta || {} // Meta might be lost by apiClient, but let's keep it safe
      };
    } catch (error) {
      console.error('Error fetching conversation messages:', error);
      throw error;
    }
  }

  // Marcar mensajes como leídos
  async markMessagesAsRead(conversationId) {
    try {
      // Por ahora, obtenemos los mensajes y actualizamos localmente
      // El backend podría tener un endpoint específico para esto
      const { messages } = await this.getConversationMessages(conversationId);

      const unreadMessages = messages.filter(msg => msg.status !== 'read');

      // Aquí podrías hacer un PATCH para marcar como leídos
      // Por ahora solo actualizamos el estado local

      return unreadMessages;
    } catch (error) {
      console.error('Error marking messages as read:', error);
      return [];
    }
  }

  // Suscribirse a actualizaciones de conversaciones en tiempo real
  subscribeToRealTimeUpdates(userId) {
    // Escuchar nuevos mensajes
    mqttService.onNewMessage((data) => {
      this.handleRealTimeMessage(data);
    });

    // Escuchar actualizaciones de conversación
    mqttService.onConversationUpdate((data) => {
      this.handleConversationUpdate(data);
    });

    // Conectar al servicio MQTT
    mqttService.connect(userId);
  }

  // Manejar nuevos mensajes en tiempo real
  handleRealTimeMessage(data) {
    const { conversationId, message } = data;
    this.processIncomingMessage(conversationId, message);
  }

  // Unified method to process incoming messages (from API or MQTT) and prevent duplicates
  processIncomingMessage(conversationId, message) {
    const conversation = this.conversations.get(conversationId);

    if (conversation) {
      if (!conversation.messages) {
        conversation.messages = [];
      }

      // Check if message already exists to prevent duplication
      const exists = conversation.messages.some(m => m.id === message.id);
      if (exists) {
        // Optional: Update status if changed (e.g. sent -> delivered)
        return;
      }

      conversation.messages.push(message);
      conversation.lastMessageAt = message.createdAt;
    }

    // Notificar a los componentes suscritos
    this.notifyNewMessage(conversationId, message);
  }

  // Manejar actualizaciones de conversación
  handleConversationUpdate(data) {
    const { conversation } = data;
    this.conversations.set(conversation.id, conversation);
    this.notifyConversationUpdate(conversation);
  }

  // Métodos para notificar a los componentes
  onNewMessage(callback) {
    this.messageHandlers.add({ type: 'new_message', callback });
  }

  onConversationUpdate(callback) {
    this.messageHandlers.add({ type: 'conversation_update', callback });
  }

  notifyNewMessage(conversationId, message) {
    Array.from(this.messageHandlers)
      .filter(handler => handler.type === 'new_message')
      .forEach(handler => handler.callback(conversationId, message));
  }

  notifyConversationUpdate(conversation) {
    Array.from(this.messageHandlers)
      .filter(handler => handler.type === 'conversation_update')
      .forEach(handler => handler.callback(conversation));
  }

  // Obtener conteo de mensajes no leídos
  getUnreadCount() {
    let unreadCount = 0;

    this.conversations.forEach(conversation => {
      if (conversation.messages) {
        const unreadMessages = conversation.messages.filter(msg =>
          msg.status !== 'read' && msg.senderId !== this.getCurrentUserId()
        );
        unreadCount += unreadMessages.length;
      }
    });

    return unreadCount;
  }

  getCurrentUserId() {
    // Obtener del localStorage o de un servicio de auth
    const currentUser = localStorage.getItem('currentUser');
    return currentUser ? JSON.parse(currentUser).id : null;
  }

  // Limpiar recursos
  disconnect() {
    mqttService.disconnect();
    this.conversations.clear();
    this.messageHandlers.clear();
  }
}

// Singleton para toda la aplicación
export const conversationService = new ConversationService();