import type { GameState, OperatorAction } from "~/types";

type GameStateListener = (state: GameState) => void;
type ActionListener = (action: OperatorAction) => void;

class GameSyncService {
  private stateChannel: BroadcastChannel | null = null;
  private actionChannel: BroadcastChannel | null = null;

  private stateListeners: GameStateListener[] = [];
  private actionListeners: ActionListener[] = [];

  private currentState: GameState | null = null;

  constructor() {
    if (typeof BroadcastChannel !== 'undefined') {
      this.stateChannel = new BroadcastChannel('family-feud-state');
      this.stateChannel.onmessage = (event) => {
        this.currentState = event.data;
        this.stateListeners.forEach(listener => listener(event.data));
      };

      this.actionChannel = new BroadcastChannel('family-feud-action');
      this.actionChannel.onmessage = (event) => {
        const message = event.data;
        this.actionListeners.forEach(listener => listener(event.data))
      }
    } else {
      console.warn('BroadcastChannel not supported, using fallback');
    }
  }

  // Broadcast game state (called from Operator)
  broadcastState(state: GameState) {
    this.currentState = state;
    if (this.stateChannel) {
      this.stateChannel.postMessage(state);
    }
  }

  broadcastAction(action: OperatorAction) {
    if (this.actionChannel) {
      this.actionChannel.postMessage(action);
    }
  }

  // Subscribe to game state updates (called from Projector)
  subscribeState(listener: GameStateListener) {
    this.stateListeners.push(listener);

    // Send current state immediately if available
    if (this.currentState) {
      listener(this.currentState);
    }

    return () => {
      this.stateListeners = this.stateListeners.filter(l => l !== listener);
    };
  }

  subscribeAction(listener: ActionListener) {
    this.actionListeners.push(listener);

    return () => {
      this.actionListeners = this.actionListeners.filter(l => l !== listener);
    }
  }

  // Get current state
  getCurrentState(): GameState | null {
    return this.currentState;
  }

  destroy() {
    this.stateChannel?.close();
    this.actionChannel?.close();
    this.stateListeners = [];
    this.actionListeners = [];
  }
}

export const gameSyncService = new GameSyncService();
export type { GameState };
