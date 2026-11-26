import type { EmoteId } from '../data/gear';
import type { CourtSide, MatchSnapshot, MatchStats } from '../engine/types';

export interface AppEvents {
  'match:snapshot': MatchSnapshot;
  'match:callout': {
    text: string;
    color: string;
    screenX: number;
    screenY: number;
  };
  'match:emote': {
    side: CourtSide;
    emoteId: EmoteId;
    screenX: number;
    screenY: number;
  };
  'match:ended': {
    won: boolean;
    stats: MatchStats;
  };
  'ui:toast': {
    message: string;
  };
}

type Listener<T> = (payload: T) => void;

class TypedEventBus {
  private listeners = new Map<keyof AppEvents, Set<Listener<never>>>();

  on<K extends keyof AppEvents>(event: K, fn: Listener<AppEvents[K]>): () => void {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    set.add(fn as Listener<never>);
    return () => {
      set?.delete(fn as Listener<never>);
    };
  }

  emit<K extends keyof AppEvents>(event: K, payload: AppEvents[K]): void {
    const set = this.listeners.get(event);
    if (!set) return;
    for (const fn of set) {
      (fn as Listener<AppEvents[K]>)(payload);
    }
  }
}

export const eventBus = new TypedEventBus();

