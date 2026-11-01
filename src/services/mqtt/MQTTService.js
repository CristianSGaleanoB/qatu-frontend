import mqtt from 'mqtt';

export class MQTTService {
  constructor() {
    this.client = null;
    this.isConnected = false;
    this.messageHandlers = new Map();
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
  }

  async connect(userId) {
    try {
      // Conectar al servidor MQTT vía WebSocket
      this.client = mqtt.connect('ws://localhost:9001', {
        clientId: `qatu_${userId}_${Date.now()}`,
        clean: true,
        reconnectPeriod: 5000,
        connectTimeout: 30 * 1000,
      });

      // Event handlers
      this.client.on('connect', () => {
        console.log('MQTT connected successfully');
        this.isConnected = true;
        this.reconnectAttempts = 0;

        // Suscribirse a canales del usuario
        this.subscribeToUserChannels(userId);
      });

      this.client.on('message', (topic, message) => {
        try {
          const data = JSON.parse(message.toString());
          this.handleMessage(topic, data);
        } catch (error) {
          console.error('Error parsing MQTT message:', error);
        }
      });

      this.client.on('error', (error) => {
        console.error('MQTT connection error:', error);
        this.isConnected = false;
      });

      this.client.on('close', () => {
        console.log('MQTT connection closed');
        this.isConnected = false;
        this.handleReconnect();
      });

    } catch (error) {
      console.error('Failed to connect to MQTT:', error);
      this.isConnected = false;
    }
  }

  subscribeToUserChannels(userId) {
    if (!this.client || !this.isConnected) return;

    // Suscribirse a mensajes del usuario
    const userTopics = [
      `qatu/user/${userId}/messages`,
      `qatu/user/${userId}/conversations`,
      `qatu/user/${userId}/notifications`
    ];

    userTopics.forEach(topic => {
      this.client.subscribe(topic, (err) => {
        if (err) {
          console.error(`Failed to subscribe to ${topic}:`, err);
        } else {
          console.log(`Subscribed to: ${topic}`);
        }
      });
    });
  }

  // Escuchar nuevos mensajes en tiempo real
  onNewMessage(callback) {
    this.messageHandlers.set('new_message', callback);
  }

  // Escuchar actualizaciones de conversación
  onConversationUpdate(callback) {
    this.messageHandlers.set('conversation_update', callback);
  }

  // Escuchar notificaciones
  onNotification(callback) {
    this.messageHandlers.set('notification', callback);
  }

  handleMessage(topic, data) {
    const topicParts = topic.split('/');
    const type = topicParts[3]; // messages, conversations, notifications

    switch (type) {
      case 'messages':
        this.messageHandlers.get('new_message')?.(data);
        break;
      case 'conversations':
        this.messageHandlers.get('conversation_update')?.(data);
        break;
      case 'notifications':
        this.messageHandlers.get('notification')?.(data);
        break;
    }
  }

  handleReconnect() {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      console.log(`Reconnecting attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts}`);
      setTimeout(() => {
        this.client.reconnect();
      }, 5000);
    } else {
      console.error('Max reconnection attempts reached');
    }
  }

  disconnect() {
    if (this.client) {
      this.client.end();
      this.isConnected = false;
      console.log('MQTT disconnected');
    }
  }

  // Publicar un mensaje (útil si quieres enviar notificaciones)
  publish(topic, message) {
    if (this.client && this.isConnected) {
      this.client.publish(topic, JSON.stringify(message));
    }
  }
}

// Singleton para toda la aplicación
export const mqttService = new MQTTService();