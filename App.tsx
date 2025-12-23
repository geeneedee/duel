
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { CHARACTERS, ARENA_WIDTH, ARENA_HEIGHT, PLAYER_RADIUS, ULTIMATE_COOLDOWN, ULTIMATE_START_DELAY } from './constants';
import { Character, GameState, PlayerState, Projectile, Vector } from './types';
import { generateBattleQuote } from './services/geminiService';

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>({
    players: [createPlayer(0), createPlayer(1)],
    projectiles: [],
    winner: null,
    status: 'MENU',
    startTime: 0,
  });

  const [player1Char, setPlayer1Char] = useState<Character>(CHARACTERS.PYROMANCER);
  const [player2Char, setPlayer2Char] = useState<Character>(CHARACTERS.GLACIER);
  const [battleQuote, setBattleQuote] = useState<string>("운명을 선택하십시오...");
  
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number>();

  function createPlayer(index: number): PlayerState {
    const char = index === 0 ? CHARACTERS.PYROMANCER : CHARACTERS.GLACIER;
    return {
      id: `p${index}`,
      pos: { x: index === 0 ? 100 : ARENA_WIDTH - 100, y: ARENA_HEIGHT / 2 },
      vel: { x: 0, y: 0 },
      radius: PLAYER_RADIUS,
      health: char.maxHealth,
      maxHealth: char.maxHealth,
      color: char.color,
      character: char,
      angle: index === 0 ? 0 : Math.PI,
      buffEndTime: 0,
      slowEndTime: 0,
      ultimateLastUsed: 0,
      ultimateEndTime: 0,
      isFlying: false,
      isHoming: false,
      input: { up: false, down: false, left: false, right: false, skill1: false, skill2: false },
    };
  }

  const startGame = async () => {
    const quote = await generateBattleQuote(player1Char.name, player2Char.name);
    setBattleQuote(quote);

    setGameState({
      status: 'PLAYING',
      winner: null,
      projectiles: [],
      startTime: Date.now(),
      players: [
        { ...createPlayer(0), character: player1Char, health: player1Char.maxHealth, maxHealth: player1Char.maxHealth, color: player1Char.color },
        { ...createPlayer(1), character: player2Char, health: player2Char.maxHealth, maxHealth: player2Char.maxHealth, color: player2Char.color },
      ],
    });
  };

  const resetToMenu = () => {
    setGameState(prev => ({ ...prev, status: 'MENU', winner: null }));
    setBattleQuote("운명을 선택하십시오...");
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (gameState.status !== 'PLAYING') return;
      const key = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) e.preventDefault();
      
      setGameState(prev => {
        const next = { ...prev };
        if (key === 'w') next.players[0].input.up = true;
        if (key === 's') next.players[0].input.down = true;
        if (key === 'a') next.players[0].input.left = true;
        if (key === 'd') next.players[0].input.right = true;
        if (key === 'z') next.players[0].input.skill1 = true;
        if (key === 'x') next.players[0].input.skill2 = true;

        if (key === 'arrowup') next.players[1].input.up = true;
        if (key === 'arrowdown') next.players[1].input.down = true;
        if (key === 'arrowleft') next.players[1].input.left = true;
        if (key === 'arrowright') next.players[1].input.right = true;
        if (key === '1') next.players[1].input.skill1 = true;
        if (key === '3') next.players[1].input.skill2 = true;
        return next;
      });
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      setGameState(prev => {
        const next = { ...prev };
        if (key === 'w') next.players[0].input.up = false;
        if (key === 's') next.players[0].input.down = false;
        if (key === 'a') next.players[0].input.left = false;
        if (key === 'd') next.players[0].input.right = false;
        if (key === 'z') next.players[0].input.skill1 = false;
        if (key === 'x') next.players[0].input.skill2 = false;

        if (key === 'arrowup') next.players[1].input.up = false;
        if (key === 'arrowdown') next.players[1].input.down = false;
        if (key === 'arrowleft') next.players[1].input.left = false;
        if (key === 'arrowright') next.players[1].input.right = false;
        if (key === '1') next.players[1].input.skill1 = false;
        if (key === '3') next.players[1].input.skill2 = false;
        return next;
      });
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [gameState.status]);

  const update = useCallback(() => {
    if (gameState.status !== 'PLAYING') return;

    setGameState(prev => {
      const next = { ...prev };
      const now = Date.now();
      const elapsed = now - next.startTime;

      next.players.forEach((p, i) => {
        if (p.health <= 0) return;

        const isBlockerBuff = p.character.id === 'BLOCKER' && now < p.buffEndTime;
        const isBlockerUlt = p.character.id === 'BLOCKER' && now < p.ultimateEndTime;
        const isInvincible = isBlockerBuff || isBlockerUlt || p.isFlying;
        const isSlowed = now < p.slowEndTime;

        if (p.character.id === 'BLOCKER' && p.buffEndTime > 0 && now >= p.buffEndTime && p.slowEndTime === 0) {
           p.slowEndTime = now + 2000;
           p.buffEndTime = 0; 
        }

        let dx = 0; let dy = 0;
        if (p.input.up) dy -= 1;
        if (p.input.down) dy += 1;
        if (p.input.left) dx -= 1;
        if (p.input.right) dx += 1;

        if (dx !== 0 || dy !== 0) {
          const len = Math.sqrt(dx * dx + dy * dy);
          let currentSpeed = p.character.speed;
          if (isBlockerBuff || isBlockerUlt) currentSpeed *= 1.8;
          if (isSlowed) currentSpeed *= 0.4;
          p.pos.x += (dx / len) * currentSpeed;
          p.pos.y += (dy / len) * currentSpeed;
          p.angle = Math.atan2(dy, dx);
        }

        if (p.pos.x < 0 || p.pos.x > ARENA_WIDTH || p.pos.y < 0 || p.pos.y > ARENA_HEIGHT) {
          p.health *= 0.5;
          p.pos = { x: ARENA_WIDTH / 2, y: ARENA_HEIGHT / 2 };
          if (p.health <= 0.5) {
            p.health = 0;
            next.status = 'GAMEOVER';
            next.winner = i === 0 ? 1 : 0;
          }
        }

        const canUseUlt = elapsed >= ULTIMATE_START_DELAY && (now - p.ultimateLastUsed > ULTIMATE_COOLDOWN);
        if (p.input.skill1 && p.input.skill2 && canUseUlt) {
          p.ultimateLastUsed = now;
          if (p.character.id === 'PYROMANCER') {
            for (let j = 1; j <= 6; j++) {
              setTimeout(() => {
                setGameState(gs => {
                   const nx = { ...gs };
                   const mPos = { x: p.pos.x + Math.cos(p.angle) * j * 80, y: p.pos.y + Math.sin(p.angle) * j * 80 };
                   nx.projectiles.push({
                      id: `meteor_${now}_${j}`, pos: mPos, vel: { x: 0, y: 0 }, radius: 30, health: 1, maxHealth: 1,
                      color: '#f97316', damage: 15 * 3.5, life: 20, ownerId: p.id
                   });
                   nx.projectiles.push({
                      id: `firepool_${now}_${j}`, pos: mPos, vel: { x: 0, y: 0 }, radius: 40, health: 1, maxHealth: 1,
                      color: 'rgba(239, 68, 68, 0.4)', damage: 0.5, life: 180, ownerId: p.id, isFirePool: true
                   });
                   return nx;
                });
              }, j * 150);
            }
          } else if (p.character.id === 'PHANTOM') {
            p.ultimateEndTime = now + 8000;
          } else if (p.character.id === 'GUNNER') {
            p.isHoming = true;
            p.ultimateEndTime = now + 4000;
          } else if (p.character.id === 'SENTINEL') {
            p.isFlying = true;
            p.ultimateEndTime = now + 4000;
            setTimeout(() => {
              setGameState(gs => {
                const nx = { ...gs };
                const player = nx.players.find(pl => pl.id === p.id);
                if (player) {
                  player.isFlying = false;
                  nx.projectiles.push({
                    id: `sentinel_smash_${now}`, pos: { ...player.pos }, vel: { x: 0, y: 0 }, radius: 100,
                    health: 1, maxHealth: 1, color: 'rgba(16, 185, 129, 0.6)', damage: 15 * 4, life: 10, ownerId: p.id
                  });
                }
                return nx;
              });
            }, 4000);
          } else if (p.character.id === 'BLOCKER') {
            p.ultimateEndTime = now + 3000;
          } else if (p.character.id === 'GLACIER') {
            next.projectiles.push({
              id: `glacier_ult_${now}`,
              pos: { ...p.pos },
              vel: { x: Math.cos(p.angle) * 2, y: Math.sin(p.angle) * 2 },
              radius: 60, health: 1, maxHealth: 1, color: 'rgba(147, 197, 253, 0.6)',
              damage: 0.8, life: 300, ownerId: p.id, isGlacierUlt: true
            });
          }
        }

        if (p.isHoming && now > p.ultimateEndTime) p.isHoming = false;

        const isPhantomUlt = p.character.id === 'PHANTOM' && now < p.ultimateEndTime;
        const qCooldown = isPhantomUlt ? 400 : p.character.skillQ1.cooldown; 
        const eCooldown = isPhantomUlt ? 500 : p.character.skillE3.cooldown;

        if (p.input.skill1 && !isInvincible && now - p.character.skillQ1.lastUsed > qCooldown) {
          p.character.skillQ1.lastUsed = now;
          let baseDamage = p.character.id === 'SENTINEL' ? 22 : 15;
          let radius = p.character.id === 'GUNNER' ? 4 : 6;
          let color = p.color;
          let speed = 12;

          // 마법사 전용 스킬 1: 자이언트 메테오
          if (p.character.id === 'PYROMANCER') {
            radius = 38; 
            baseDamage = 10; // 기존 20 -> 10으로 너프
            color = '#f43f5e'; 
            speed = 6.5; 
          }

          next.projectiles.push({
            id: `proj_${now}_${i}_1`, pos: { ...p.pos },
            vel: { x: Math.cos(p.angle) * speed, y: Math.sin(p.angle) * speed },
            radius: radius, health: 1, maxHealth: 1,
            color: color, damage: baseDamage, life: 75, ownerId: p.id, isHoming: p.isHoming,
          });
        }

        if (p.input.skill2 && !p.isFlying && now - p.character.skillE3.lastUsed > eCooldown) {
          p.character.skillE3.lastUsed = now;
          if (p.character.id === 'PYROMANCER') {
             // 16개로 탄막 증가 (Math.PI / 8) 및 사거리 2배 증가 (life: 60)
             for (let a = 0; a < Math.PI * 2; a += Math.PI / 8) {
               next.projectiles.push({ 
                 id: `burst_${now}_${a}`, 
                 pos: { ...p.pos }, 
                 vel: { x: Math.cos(a) * 5, y: Math.sin(a) * 5 }, 
                 radius: 10, 
                 health: 1, 
                 maxHealth: 1, 
                 color: '#f59e0b', 
                 damage: 25, 
                 life: 60, // 기존 30 -> 60으로 사거리 증가
                 ownerId: p.id 
               });
             }
          } else if (p.character.id === 'PHANTOM') {
            const startPos = { ...p.pos };
            p.pos.x += Math.cos(p.angle) * 150; p.pos.y += Math.sin(p.angle) * 150;
            if (p.pos.x < 0 || p.pos.x > ARENA_WIDTH || p.pos.y < 0 || p.pos.y > ARENA_HEIGHT) {
              p.health *= 0.5;
              p.pos = { x: ARENA_WIDTH / 2, y: ARENA_HEIGHT / 2 };
            }
            const opponentIdx = i === 0 ? 1 : 0;
            const target = next.players[opponentIdx];
            if (target.health > 0) {
              const dx = p.pos.x - startPos.x;
              const dy = p.pos.y - startPos.y;
              const d2 = dx * dx + dy * dy;
              if (d2 > 0) {
                const t = Math.max(0, Math.min(1, ((target.pos.x - startPos.x) * dx + (target.pos.y - startPos.y) * dy) / d2));
                const projX = startPos.x + t * dx;
                const projY = startPos.y + t * dy;
                const dist = Math.hypot(target.pos.x - projX, target.pos.y - projY);
                if (dist < target.radius + 10) {
                  target.health -= 15;
                  if (target.health <= 0) { target.health = 0; next.status = 'GAMEOVER'; next.winner = i; }
                }
              }
            }
          } else if (p.character.id === 'GLACIER') {
            next.projectiles.push({ id: `wall_${now}`, pos: { x: p.pos.x + Math.cos(p.angle) * 40, y: p.pos.y + Math.sin(p.angle) * 40 }, vel: { x: Math.cos(p.angle) * 1, y: Math.sin(p.angle) * 1 }, radius: 40, health: 1, maxHealth: 1, color: '#93c5fd', damage: 30, life: 120, ownerId: p.id });
          } else if (p.character.id === 'SENTINEL') {
            p.health = Math.min(p.maxHealth, p.health + 30);
          } else if (p.character.id === 'GUNNER') {
            for (let offset = -0.4; offset <= 0.4; offset += 0.15) {
              next.projectiles.push({ id: `spray_${now}_${offset}`, pos: { ...p.pos }, vel: { x: Math.cos(p.angle + offset) * 14, y: Math.sin(p.angle + offset) * 14 }, radius: 4, health: 1, maxHealth: 1, color: '#fbbf24', damage: 12, life: 40, ownerId: p.id, isHoming: p.isHoming });
            }
          } else if (p.character.id === 'BLOCKER') {
            p.buffEndTime = now + 2500;
          }
        }

        if (isBlockerBuff || isBlockerUlt) {
          const opponentIdx = i === 0 ? 1 : 0;
          const target = next.players[opponentIdx];
          if (target.health > 0) {
            const dist = Math.hypot(target.pos.x - p.pos.x, target.pos.y - p.pos.y);
            if (dist < target.radius + p.radius) {
              target.health -= 0.6; 
              if (isBlockerUlt) p.ultimateEndTime = now + 3000; 
              if (target.health <= 0) { target.health = 0; next.status = 'GAMEOVER'; next.winner = i; }
            }
          }
        }
      });

      next.projectiles = next.projectiles.filter(proj => {
        if (proj.isHoming) {
           const target = next.players.find(p => p.id !== proj.ownerId && p.health > 0 && !p.isFlying);
           if (target) {
              const angleToTarget = Math.atan2(target.pos.y - proj.pos.y, target.pos.x - proj.pos.x);
              const currentAngle = Math.atan2(proj.vel.y, proj.vel.x);
              const newAngle = currentAngle + (angleToTarget - currentAngle) * 0.1;
              const speed = Math.hypot(proj.vel.x, proj.vel.y);
              proj.vel.x = Math.cos(newAngle) * speed;
              proj.vel.y = Math.sin(newAngle) * speed;
           }
        }
        proj.pos.x += proj.vel.x;
        proj.pos.y += proj.vel.y;
        proj.life -= 1;

        let hit = false;
        next.players.forEach((target) => {
          if (target.id !== proj.ownerId && target.health > 0) {
            const isInvulnerable = (target.character.id === 'BLOCKER' && (now < target.buffEndTime || now < target.ultimateEndTime)) || target.isFlying;
            const dist = Math.hypot(target.pos.x - proj.pos.x, target.pos.y - proj.pos.y);
            if (dist < target.radius + proj.radius) {
              if (!isInvulnerable || proj.isFirePool || proj.isGlacierUlt) {
                target.health -= proj.damage;
                if (proj.isGlacierUlt) {
                  target.slowEndTime = now + 1000;
                }
                if (target.health <= 0) { target.health = 0; next.status = 'GAMEOVER'; next.winner = proj.ownerId === 'p0' ? 0 : 1; }
              }
              if (!proj.isFirePool && !proj.isGlacierUlt) hit = true;
            }
          }
        });
        return (!hit || proj.isFirePool || proj.isGlacierUlt) && proj.life > 0 && proj.pos.x > -100 && proj.pos.x < ARENA_WIDTH + 100 && proj.pos.y > -100 && proj.pos.y < ARENA_HEIGHT + 100;
      });

      return next;
    });

    requestRef.current = requestAnimationFrame(update);
  }, [gameState.status]);

  useEffect(() => {
    requestRef.current = requestAnimationFrame(update);
    return () => cancelAnimationFrame(requestRef.current!);
  }, [update]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);
    ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 1;
    for (let x = 0; x < ARENA_WIDTH; x += 50) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, ARENA_HEIGHT); ctx.stroke(); }
    for (let y = 0; y < ARENA_HEIGHT; y += 50) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(ARENA_WIDTH, y); ctx.stroke(); }
    
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.3)'; ctx.lineWidth = 4;
    ctx.strokeRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);

    gameState.projectiles.forEach(p => {
      ctx.fillStyle = p.color;
      ctx.shadowBlur = (p.isFirePool || p.isGlacierUlt) ? 20 : 10;
      ctx.shadowColor = p.color;
      ctx.beginPath();
      ctx.arc(p.pos.x, p.pos.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    });

    gameState.players.forEach((p) => {
      if (p.health <= 0) return;
      const now = Date.now();
      const isBuffActive = (p.character.id === 'BLOCKER' && (now < p.buffEndTime || now < p.ultimateEndTime));
      const displayColor = isBuffActive ? '#facc15' : p.color;

      if (p.isFlying) {
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.beginPath(); ctx.arc(p.pos.x, p.pos.y, p.radius, 0, Math.PI * 2); ctx.fill();
      }

      ctx.save();
      const drawY = p.isFlying ? p.pos.y - 100 : p.pos.y;
      ctx.translate(p.pos.x, drawY);
      ctx.rotate(p.angle);
      
      ctx.fillStyle = displayColor;
      ctx.shadowBlur = (isBuffActive || now < p.ultimateEndTime) ? 30 : 15;
      ctx.shadowColor = displayColor;
      ctx.beginPath(); ctx.arc(0, 0, p.radius, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = 'white';
      ctx.beginPath(); ctx.arc(p.radius * 0.7, 0, 5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      const barWidth = 60; const barHeight = 6;
      ctx.fillStyle = '#334155'; ctx.fillRect(p.pos.x - barWidth/2, drawY - p.radius - 15, barWidth, barHeight);
      ctx.fillStyle = displayColor; ctx.fillRect(p.pos.x - barWidth/2, drawY - p.radius - 15, (p.health / p.maxHealth) * barWidth, barHeight);
      
      if (now < p.ultimateEndTime) {
         ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.pos.x, drawY, p.radius + 5, 0, Math.PI * 2); ctx.stroke();
      }
    });
  }, [gameState]);

  const getUltProgress = (pIdx: number) => {
    const p = gameState.players[pIdx];
    const now = Date.now();
    const elapsed = now - gameState.startTime;
    if (elapsed < ULTIMATE_START_DELAY) return (elapsed / ULTIMATE_START_DELAY) * 100;
    const cooldownLeft = Math.max(0, ULTIMATE_COOLDOWN - (now - p.ultimateLastUsed));
    return (1 - cooldownLeft / ULTIMATE_COOLDOWN) * 100;
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center overflow-hidden">
      {gameState.status === 'MENU' && (
        <div className="absolute inset-0 bg-black/80 z-50 flex flex-col items-center justify-center p-8 backdrop-blur-md">
          <h1 className="text-6xl font-orbitron font-bold mb-4 bg-gradient-to-r from-blue-400 to-red-500 bg-clip-text text-transparent text-center">GEMINI ARENA</h1>
          <p className="text-slate-400 mb-8 italic text-center">2인용 탑뷰 대전 • 궁극기 업데이트</p>
          <div className="flex flex-col md:flex-row gap-8 mb-8 max-w-5xl flex-wrap justify-center overflow-auto max-h-[60vh] p-4">
            <div className="bg-slate-900/50 p-6 rounded-2xl border border-red-500/30 w-72">
              <h2 className="text-red-400 font-bold mb-4 text-center">1P (WASD + Z, X)</h2>
              <div className="grid grid-cols-2 gap-2 mb-4">
                {Object.values(CHARACTERS).map(char => (
                  <button key={char.id} onClick={() => setPlayer1Char(char)} className={`p-2 rounded border transition-all text-xs ${player1Char.id === char.id ? 'border-red-500 bg-red-500/20' : 'border-slate-700'}`}>{char.name}</button>
                ))}
              </div>
              <p className="text-[10px] text-slate-400 h-16 overflow-hidden leading-tight">{player1Char.description}</p>
            </div>
            <div className="bg-slate-900/50 p-6 rounded-2xl border border-blue-500/30 w-72">
              <h2 className="text-blue-400 font-bold mb-4 text-center">2P (방향키 + 1, 3)</h2>
              <div className="grid grid-cols-2 gap-2 mb-4">
                {Object.values(CHARACTERS).map(char => (
                  <button key={char.id} onClick={() => setPlayer2Char(char)} className={`p-2 rounded border transition-all text-xs ${player2Char.id === char.id ? 'border-blue-500 bg-blue-500/20' : 'border-slate-700'}`}>{char.name}</button>
                ))}
              </div>
              <p className="text-[10px] text-slate-400 h-16 overflow-hidden leading-tight">{player2Char.description}</p>
            </div>
          </div>
          <button onClick={startGame} className="px-12 py-4 bg-white text-black font-bold rounded-full hover:bg-slate-200 transition-all hover:scale-105">전투 시작</button>
        </div>
      )}

      {gameState.status === 'GAMEOVER' && (
        <div className="absolute inset-0 bg-black/90 z-[60] flex flex-col items-center justify-center p-8 backdrop-blur-xl text-center">
          <h2 className="text-5xl font-orbitron font-bold mb-2">대결 종료</h2>
          <div className={`text-4xl mb-8 font-bold ${gameState.winner === 0 ? 'text-red-500' : 'text-blue-500'}`}>PLAYER {gameState.winner! + 1} 승리!</div>
          <div className="flex gap-4">
            <button onClick={startGame} className="px-8 py-3 bg-slate-100 text-black font-bold rounded-lg">다시 하기</button>
            <button onClick={resetToMenu} className="px-8 py-3 bg-slate-800 text-white font-bold rounded-lg">로비</button>
          </div>
        </div>
      )}

      {gameState.status === 'PLAYING' && (
        <div className="w-full max-w-[1000px] flex justify-between items-end mb-4 px-4 h-28">
          <div className="flex flex-col items-start w-1/3">
             <div className="text-red-400 font-bold font-orbitron text-xl">{player1Char.name}</div>
             <div className="flex gap-2 mt-2">
                <div className="w-10 h-10 rounded bg-slate-900 border border-red-500/50 flex items-center justify-center relative">
                   <span className="text-xl">{player1Char.skillQ1.icon}</span>
                   <span className="absolute top-0 right-0 text-[6px] font-bold p-0.5">Z</span>
                </div>
                <div className="w-10 h-10 rounded bg-slate-900 border border-red-500/50 flex items-center justify-center relative">
                   <span className="text-xl">{player1Char.skillE3.icon}</span>
                   <span className="absolute top-0 right-0 text-[6px] font-bold p-0.5">X</span>
                </div>
                <div className="w-10 h-10 rounded bg-slate-900 border border-yellow-500/50 flex items-center justify-center relative overflow-hidden">
                   <span className="text-xl">⭐</span>
                   <div className="absolute bottom-0 left-0 right-0 bg-yellow-500/40" style={{ height: `${100 - getUltProgress(0)}%` }} />
                   <span className="absolute top-0 right-0 text-[6px] font-bold p-0.5">Z+X</span>
                </div>
             </div>
          </div>
          <div className="text-slate-500 text-xs italic text-center w-1/3 pb-2 px-4 border-b border-slate-800 h-16 flex items-center justify-center">{battleQuote}</div>
          <div className="flex flex-col items-end w-1/3">
             <div className="text-blue-400 font-bold font-orbitron text-xl">{player2Char.name}</div>
             <div className="flex gap-2 mt-2">
                <div className="w-10 h-10 rounded bg-slate-900 border border-blue-500/50 flex items-center justify-center relative"><span className="text-xl">{player2Char.skillQ1.icon}</span></div>
                <div className="w-10 h-10 rounded bg-slate-900 border border-blue-500/50 flex items-center justify-center relative"><span className="text-xl">{player2Char.skillE3.icon}</span></div>
                <div className="w-10 h-10 rounded bg-slate-900 border border-yellow-500/50 flex items-center justify-center relative overflow-hidden">
                   <span className="text-xl">⭐</span>
                   <div className="absolute bottom-0 left-0 right-0 bg-yellow-500/40" style={{ height: `${100 - getUltProgress(1)}%` }} />
                   <span className="absolute top-0 right-0 text-[6px] font-bold p-0.5">1+3</span>
                </div>
             </div>
          </div>
        </div>
      )}

      <div className="relative border-4 border-slate-800 rounded-xl overflow-hidden shadow-2xl shadow-blue-500/10">
        <canvas ref={canvasRef} width={ARENA_WIDTH} height={ARENA_HEIGHT} className="bg-slate-950" />
        {gameState.status === 'PLAYING' && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-12 text-[9px] text-slate-500 uppercase tracking-widest opacity-70 font-bold">
            <div>1P: WASD 이동 • Z/X 스킬 • Z+X 궁극기</div>
            <div>2P: 방향키 이동 • 1/3 스킬 • 1+3 궁극기</div>
          </div>
        )}
        <div className="absolute top-2 left-1/2 -translate-x-1/2 text-[10px] text-red-500/80 font-bold animate-pulse">BOUNDARY PENALTY: 50% HP LOSS & TELEPORT</div>
      </div>
      <footer className="mt-8 text-slate-600 text-[10px] font-orbitron uppercase tracking-[0.3em]">Neural Combat Simulation v4.0 // Out-of-Bounds Penalty Active</footer>
    </div>
  );
};

export default App;
