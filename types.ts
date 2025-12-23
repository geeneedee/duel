
export type CharacterClass = 'PYROMANCER' | 'GLACIER' | 'PHANTOM' | 'SENTINEL' | 'GUNNER' | 'BLOCKER';

export interface Skill {
  name: string;
  description: string;
  cooldown: number; // in ms
  lastUsed: number;
  icon: string;
}

export interface Character {
  id: CharacterClass;
  name: string;
  color: string;
  maxHealth: number;
  speed: number;
  description: string;
  skillQ1: Skill;
  skillE3: Skill;
}

export interface Vector {
  x: number;
  y: number;
}

export interface Entity {
  pos: Vector;
  vel: Vector;
  radius: number;
  health: number;
  maxHealth: number;
  color: string;
  id: string;
}

export interface Projectile extends Entity {
  ownerId: string;
  damage: number;
  life: number; // ttl in frames
  isFirePool?: boolean;
  isHoming?: boolean;
  isGlacierUlt?: boolean;
}

export interface GameState {
  players: [PlayerState, PlayerState];
  projectiles: Projectile[];
  winner: number | null;
  status: 'MENU' | 'PLAYING' | 'GAMEOVER';
  startTime: number;
}

export interface PlayerState extends Entity {
  character: Character;
  angle: number;
  buffEndTime: number; 
  slowEndTime: number;
  ultimateLastUsed: number;
  ultimateEndTime: number;
  isFlying: boolean;
  isHoming: boolean;
  input: {
    up: boolean;
    down: boolean;
    left: boolean;
    right: boolean;
    skill1: boolean;
    skill2: boolean;
  };
}
