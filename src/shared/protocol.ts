import type { MatchMode, SportType, TargetScore } from '../core/GameConfig.js';
import type { CharacterId } from '../data/characters.js';
import type { AccessoryId, BallSkinId, EmoteId, PaddleId, TrailId } from '../data/gear.js';
import type { VenueId } from '../data/venues.js';
import type { ShotType } from '../engine/types.js';

export interface OnlinePlayerInfo {
  name: string;
  characterId: CharacterId;
  paddleId: PaddleId;
  ballSkinId: BallSkinId;
  trailId: TrailId;
  accessoryId: AccessoryId;
  rankPoints: number;
}

export interface RoomMember extends OnlinePlayerInfo {
  id: string;
  slotIndex: number; // 0 = teamA_1, 1 = teamB_1, 2 = teamA_2, 3 = teamB_2
  team: 'A' | 'B';
  isHost: boolean;
}

export interface NetworkShotPayload {
  fromX: number;
  fromY: number;
  fromZ: number;
  targetX: number;
  targetZ: number;
  flightTime: number;
  spinAccel: number;
  windAccel: number;
  shotType: ShotType;
  rallyHits: number;
  isMeteor?: boolean;
  isGlitch?: boolean;
  isTeaTime?: boolean;
  isSuperRally?: boolean;
}

export type C2SMessage =
  | { type: 'quick_match'; sport: SportType; mode: MatchMode; player: OnlinePlayerInfo }
  | { type: 'cancel_queue' }
  | {
      type: 'create_room';
      sport: SportType;
      mode: MatchMode;
      venue: VenueId;
      targetScore: TargetScore;
      player: OnlinePlayerInfo;
    }
  | { type: 'join_room'; code: string; player: OnlinePlayerInfo }
  | { type: 'leave_room' }
  | { type: 'room_chat'; text: string }
  | { type: 'start_room' }
  | {
      type: 'state_sync';
      x: number;
      z: number;
      jumpY: number;
      diving: boolean;
      speed: number;
    }
  | { type: 'shot'; payload: NetworkShotPayload }
  | { type: 'point_award'; scoreA: number; scoreB: number; nextServerTeam: 'A' | 'B'; reason: string }
  | { type: 'emote'; emoteId: EmoteId };

export type S2CMessage =
  | { type: 'connected'; clientId: string }
  | { type: 'queued'; position: number }
  | {
      type: 'room_state';
      code: string;
      sport: SportType;
      mode: MatchMode;
      venue: VenueId;
      targetScore: TargetScore;
      members: RoomMember[];
      inMatch: boolean;
    }
  | { type: 'room_chat'; senderName: string; text: string }
  | {
      type: 'match_start';
      code: string;
      sport: SportType;
      mode: MatchMode;
      venue: VenueId;
      targetScore: TargetScore;
      windX: number;
      members: RoomMember[];
      yourId: string;
    }
  | {
      type: 'peer_state';
      slotIndex: number;
      x: number;
      z: number;
      jumpY: number;
      diving: boolean;
      speed: number;
    }
  | { type: 'peer_shot'; fromSlot: number; payload: NetworkShotPayload }
  | { type: 'point_sync'; scoreA: number; scoreB: number; nextServerTeam: 'A' | 'B'; reason: string }
  | { type: 'peer_emote'; slotIndex: number; emoteId: EmoteId }
  | { type: 'peer_left'; name: string }
  | { type: 'error'; message: string };
