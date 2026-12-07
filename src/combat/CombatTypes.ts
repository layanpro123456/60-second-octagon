export type FighterId = "player" | "opponent";

export type CombatAction =
  | "JAB"
  | "CROSS"
  | "HOOK_LEAD"
  | "HOOK_REAR"
  | "HEAD_KICK"
  | "BLOCK_START"
  | "BLOCK_END"
  | "SLIP"
  | "COUNTER";

export interface FighterStats {
  readonly maxHealth: number;
  readonly maxStamina: number;
  readonly movementSpeed: number;
  readonly guardMitigation: number;
  readonly counterMultiplier: number;
}

export interface FighterRuntime {
  readonly id: FighterId;
  health: number;
  stamina: number;
  isBlocking: boolean;
  isSlipping: boolean;
  isStunned: boolean;
  isKnockedOut: boolean;
  lastActionAtMs: number;
  comboIndex: number;
}

export const DEFAULT_FIGHTER_STATS: FighterStats = {
  maxHealth: 100,
  maxStamina: 100,
  movementSpeed: 2.6,
  guardMitigation: 0.7,
  counterMultiplier: 1.5,
};

export function createInitialFighterRuntime(
  id: FighterId,
  stats: FighterStats = DEFAULT_FIGHTER_STATS,
): FighterRuntime {
  return {
    id,
    health: stats.maxHealth,
    stamina: stats.maxStamina,
    isBlocking: false,
    isSlipping: false,
    isStunned: false,
    isKnockedOut: false,
    lastActionAtMs: 0,
    comboIndex: 0,
  };
}
