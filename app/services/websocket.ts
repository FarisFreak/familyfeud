import type { Team } from "~/types";

export interface BuzzerMessage {
  type: 'buzzer' | 'reset' | 'pong' | 'status';
  team?: Team | undefined;
  force?: boolean | undefined;
  timestamp?: number;
  connected?: boolean;
  ts?: number;
}

type MessageHandler = (message: BuzzerMessage) => void;
type PingHandler = (latencyMs: number | null) => void;

class WebSocketService {
  private ws: WebSocket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 3000;
  private messageHandlers: MessageHandler[] = [];
  private pingHandlers: PingHandler[] = [];
  private url: string;
  private isIntentionallyClosed = false;
  private reconnectTimeout: number | null = null;
  private pingInterval: number | null = null;
  private latencyMs: number | null = null;

  constructor(url: string = 'ws://192.168.4.1:81') {
    this.url = url;
  }

  connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        this.isIntentionallyClosed = false;

        if (this.ws?.readyState === WebSocket.OPEN) {
          resolve();
          return;
        }

        this.ws = new WebSocket(this.url);

        this.ws.onopen = () => {
          console.log('WebSocket connected to', this.url);
          this.reconnectAttempts = 0;
          this.startPingLoop();
          resolve();
        };

        this.ws.onmessage = (event) => {
          try {
            const message = JSON.parse(event.data);

            // Handle pong internally — update latency
            if (message.type === 'pong' && message.ts !== undefined) {
              const latency = Date.now() - message.ts;
              this.latencyMs = latency;
              this.pingHandlers.forEach(h => h(latency));
              return;
            }

            console.log('WebSocket received:', message);

            this.messageHandlers.forEach(handler => handler(message));
          } catch (error) {
            console.error('Failed to parse WebSocket message:', error);
          }
        };

        this.ws.onerror = (error) => {
          console.warn('WebSocket error (normal if server not running):', error);
        };

        this.ws.onclose = () => {
          console.log('WebSocket disconnected');
          this.ws = null;
          this.stopPingLoop();
          this.latencyMs = null;
          this.pingHandlers.forEach(h => h(null));

          if (!this.isIntentionallyClosed && this.reconnectAttempts < this.maxReconnectAttempts) {
            this.scheduleReconnect();
          } else if (this.reconnectAttempts >= this.maxReconnectAttempts) {
            console.log('Max reconnection attempts reached. Running in offline mode.');
          }

          reject(new Error('WebSocket connection closed'));
        };

        // Timeout untuk koneksi awal
        setTimeout(() => {
          if (this.ws?.readyState !== WebSocket.OPEN) {
            this.ws?.close();
            reject(new Error('WebSocket connection timeout'));
          }
        }, 5000);

      } catch (error) {
        console.error('WebSocket connection error:', error);
        reject(error);
      }
    });
  }

  private scheduleReconnect() {
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
    }

    this.reconnectAttempts++;
    const delay = this.reconnectDelay * this.reconnectAttempts;

    console.log(`Reconnecting in ${delay}ms (attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts})...`);

    this.reconnectTimeout = window.setTimeout(() => {
      this.connect().catch(() => { });
    }, delay);
  }

  private startPingLoop() {
    this.stopPingLoop();
    this.pingInterval = window.setInterval(() => {
      if (this.ws?.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({ type: 'ping', ts: Date.now() }));
      }
    }, 1000);
  }

  private stopPingLoop() {
    if (this.pingInterval) {
      clearInterval(this.pingInterval);
      this.pingInterval = null;
    }
  }

  reconnect() {
    if (this.ws?.readyState === WebSocket.OPEN || this.ws?.readyState === WebSocket.CONNECTING) return;

    this.reconnectAttempts = 0;
    this.scheduleReconnect();
  }

  disconnect() {
    this.isIntentionallyClosed = true;
    this.stopPingLoop();
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
      this.reconnectTimeout = null;
    }
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.reconnectAttempts = 0;
    this.latencyMs = null;
  }

  send(message: object) {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message));
    } else {
      console.warn('WebSocket is not connected. Message not sent.');
    }
  }

  /** Kirim perintah reset ke relay server (diteruskan ke ESP32 Master) */
  sendReset() {
    this.send({ cmd: 'reset' });
  }

  onMessage(handler: MessageHandler) {
    this.messageHandlers.push(handler);
    return () => {
      this.messageHandlers = this.messageHandlers.filter(h => h !== handler);
    };
  }

  /** Subscribe perubahan nilai ping (null = tidak terkoneksi) */
  onPingUpdate(handler: PingHandler) {
    this.pingHandlers.push(handler);
    return () => {
      this.pingHandlers = this.pingHandlers.filter(h => h !== handler);
    };
  }

  /** Dapatkan nilai latency terakhir dalam ms, atau null jika tidak terkoneksi */
  getPing(): number | null {
    return this.latencyMs;
  }

  isConnected(): boolean {
    return this.ws?.readyState === WebSocket.OPEN;
  }

  getStatus(): 'connected' | 'connecting' | 'disconnected' {
    if (!this.ws) return 'disconnected';

    switch (this.ws.readyState) {
      case WebSocket.OPEN:
        return 'connected';
      case WebSocket.CONNECTING:
        return 'connecting';
      default:
        return 'disconnected';
    }
  }
}

export const websocketService = new WebSocketService();
