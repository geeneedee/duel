
import { Character } from './types';

export const ARENA_WIDTH = 1000;
export const ARENA_HEIGHT = 700;
export const PLAYER_RADIUS = 20;
export const INITIAL_HEALTH = 100;
export const ULTIMATE_COOLDOWN = 15000;
export const ULTIMATE_START_DELAY = 10000;

export const CHARACTERS: Record<string, Character> = {
  PYROMANCER: {
    id: 'PYROMANCER',
    name: '마법사',
    color: '#ef4444',
    maxHealth: 100,
    speed: 4.5,
    description: '화염의 지배자. 거대 메테오와 16방향 화염 방출 스킬을 사용합니다.',
    skillQ1: {
      name: '자이언트 메테오',
      description: '거대한 운석을 날립니다. (대미지 대폭 하향)',
      cooldown: 3500,
      lastUsed: 0,
      icon: '☄️'
    },
    skillE3: {
      name: '화염 폭발',
      description: '16방향으로 멀리 퍼지는 화염을 방출합니다.',
      cooldown: 3500,
      lastUsed: 0,
      icon: '💥'
    }
  },
  GLACIER: {
    id: 'GLACIER',
    name: '글랜시어',
    color: '#3b82f6',
    maxHealth: 140,
    speed: 3.2,
    description: '강력한 냉기의 거인. 아이스 월 데미지가 3배로 강화되었습니다. 궁극기는 거대한 빙결 구체를 날려 지속 딜과 슬로우를 줍니다.',
    skillQ1: {
      name: '얼음 파편',
      description: '빙결 가시를 발사합니다.',
      cooldown: 3500,
      lastUsed: 0,
      icon: '❄️'
    },
    skillE3: {
      name: '아이스 월',
      description: '보호벽을 생성합니다. (데미지 3배)',
      cooldown: 3500,
      lastUsed: 0,
      icon: '🛡️'
    }
  },
  GUNNER: {
    id: 'GUNNER',
    name: '거너',
    color: '#f97316',
    maxHealth: 100,
    speed: 4.8,
    description: '원거리 전문가. 궁극기 사용 시 모든 탄환이 4초간 적을 추적합니다.',
    skillQ1: {
      name: '단발 사격',
      description: '빠른 탄환을 발사합니다.',
      cooldown: 3500,
      lastUsed: 0,
      icon: '🔫'
    },
    skillE3: {
      name: '난사',
      description: '탄환을 부채꼴로 분사합니다.',
      cooldown: 3500,
      lastUsed: 0,
      icon: '🌪️'
    }
  },
  BLOCKER: {
    id: 'BLOCKER',
    name: '블록커',
    color: '#64748b',
    maxHealth: 150,
    speed: 3.5,
    description: '방어 전사. 스킬 종료 후 2초간 느려집니다. 궁극기는 적 타격 시 무적 시간이 갱신됩니다.',
    skillQ1: {
      name: '방패 밀기',
      description: '충격파를 발사합니다.',
      cooldown: 3500,
      lastUsed: 0,
      icon: '🛡️'
    },
    skillE3: {
      name: '철벽 돌진',
      description: '무적 상태로 돌진합니다.',
      cooldown: 3500,
      lastUsed: 0,
      icon: '🟡'
    }
  },
  SENTINEL: {
    id: 'SENTINEL',
    name: '힐러 센티널',
    color: '#10b981',
    maxHealth: 110,
    speed: 4.0,
    description: '높은 공격력과 회복기. 궁극기 사용 시 이동하며 4초 뒤 강력한 충격파를 줍니다.',
    skillQ1: {
      name: '플라즈마 샷',
      description: '강력한 에너지 탄환을 발사합니다.',
      cooldown: 3500,
      lastUsed: 0,
      icon: '⚡'
    },
    skillE3: {
      name: '강화 회복',
      description: '속도 증가 및 체력 회복.',
      cooldown: 3500,
      lastUsed: 0,
      icon: '💊'
    }
  },
  PHANTOM: {
    id: 'PHANTOM',
    name: '팬텀',
    color: '#a855f7',
    maxHealth: 80,
    speed: 5.5,
    description: '신출귀몰 암살자. 점멸 시 경로상의 적에게 데미지를 입힙니다. 궁극기 시 8초간 점멸 난사가 가능합니다.',
    skillQ1: {
      name: '어둠의 화살',
      description: '어둠 투사체를 연사합니다.',
      cooldown: 400,
      lastUsed: 0,
      icon: '🌑'
    },
    skillE3: {
      name: '점멸',
      description: '순간이동하며 경로의 적에게 피해를 줍니다.',
      cooldown: 4000,
      lastUsed: 0,
      icon: '✨'
    }
  }
};
