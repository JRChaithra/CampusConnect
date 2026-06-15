import SockJS from 'sockjs-client';
import Stomp from 'stompjs';
import { store } from '../redux/store';
import { addNotification, setWsConnected } from '../redux/slices/notificationSlice';

class WebSocketService {
  constructor() {
    this.stompClient = null;
    this.socket = null;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.reconnectTimeout = 5000;
  }

  /**
   * Initialize STOMP Connection to Gateway Broker
   */
  connect(userId) {
    const state = store.getState();
    if (!state.auth?.isAuthenticated || !userId) {
      console.log('Skipping WebSocket connection: User is not authenticated');
      return;
    }
    if (this.stompClient && this.stompClient.connected) {
      return;
    }

    const wsUrl = import.meta.env.VITE_WS_URL || 'http://localhost:8000/ws';

    // Create SockJS client instance
    this.socket = new SockJS(wsUrl);
    this.stompClient = Stomp.over(this.socket);
    
    // Disable annoying heartbeat console spam in development
    this.stompClient.debug = () => {}; 

    const headers = {};

    this.stompClient.connect(
      headers,
      (frame) => {
        console.log('Successfully connected to WebSockets server!');
        this.reconnectAttempts = 0;
        store.dispatch(setWsConnected(true));

        // Subscribe to user-targeted private notification queue
        // Downstream maps /user/{userId}/queue/notifications automatically
        const userQueue = `/user/${userId}/queue/notifications`;
        console.log(`Subscribing to private notifications queue: ${userQueue}`);
        
        this.stompClient.subscribe(userQueue, (message) => {
          try {
            const notification = JSON.parse(message.body);
            console.log('Received WebSocket notification payload:', notification);
            
            // Dispatch to Redux to trigger audio/visual alert badges in React
            store.dispatch(addNotification(notification));
          } catch (e) {
            console.error('Failed to parse WebSocket incoming frame:', e);
          }
        });
      },
      (error) => {
        console.error('WebSocket connection error:', error);
        store.dispatch(setWsConnected(false));
        this.handleReconnect(userId);
      }
    );
  }

  /**
   * Graceful connection recovery
   */
  handleReconnect(userId) {
    const state = store.getState();
    if (!state.auth?.isAuthenticated) {
      console.log('Aborting WebSocket reconnection: User has logged out');
      return;
    }
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts += 1;
      console.log(`Attempting to recover WebSocket connection (${this.reconnectAttempts}/${this.maxReconnectAttempts}) in ${this.reconnectTimeout / 1000}s...`);
      
      setTimeout(() => {
        this.connect(userId);
      }, this.reconnectTimeout);
    } else {
      console.warn('Max WebSocket recovery attempts reached. Please reload or verify network status.');
    }
  }

  /**
   * Terminate active STOMP Connection
   */
  disconnect() {
    if (this.stompClient) {
      try {
        if (this.stompClient.connected) {
          this.stompClient.disconnect(() => {
            console.log('WebSocket disconnected.');
            store.dispatch(setWsConnected(false));
          });
        } else {
          if (this.socket) {
            this.socket.close();
          }
          store.dispatch(setWsConnected(false));
        }
      } catch (e) {
        console.warn('Error during WebSocket disconnect:', e);
        try {
          if (this.socket) {
            this.socket.close();
          }
        } catch (sockError) {
          console.warn('Error closing raw socket:', sockError);
        }
        store.dispatch(setWsConnected(false));
      }
      this.stompClient = null;
      this.socket = null;
    }
  }
}

const wsService = new WebSocketService();
export default wsService;
