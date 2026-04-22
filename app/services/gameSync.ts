import type { GameState } from "~/types";

type GameStateListener = (state: GameState) => void;

class GameSyncService {
  private channel: BroadcastChannel | null = null;
  private listeners: GameStateListener[] = [];
  private currentState: GameState | null = null;

  constructor() {
    if (typeof BroadcastChannel !== 'undefined') {
      this.channel = new BroadcastChannel('family-feud-game');
      this.channel.onmessage = (event) => {
        this.currentState = event.data;
        this.listeners.forEach(listener => listener(event.data));
      };
    } else {
      console.warn('BroadcastChannel not supported, using fallback');
    }
  }

  // Broadcast game state (called from Operator)
  broadcast(state: GameState) {
    this.currentState = state;
    if (this.channel) {
      this.channel.postMessage(state);
    }
  }

  // Subscribe to game state updates (called from Projector)
  subscribe(listener: GameStateListener) {
    this.listeners.push(listener);

    // Send current state immediately if available
    if (this.currentState) {
      listener(this.currentState);
    }

    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  // Get current state
  getCurrentState(): GameState | null {
    return this.currentState;
  }
}

export const gameSyncService = new GameSyncService();
export type { GameState };
