export type NightHud = {
  time: number;
  hp: number;
  maxHp: number;
  xp: number;
  xpNeed: number;
  level: number;
  kills: number;
  score: number;
  gun: "pistol" | "shotgun";
};

export type Offer = { id: string; name: string; detail: string };

type Kind = "wolf" | "bat" | "boar";
type Gun = "pistol" | "shotgun";
type SpriteName = "hero" | "hero-step" | "hero-shot" | "hero-shot-step" | "wolf" | "wolf-b" | "bat" | "bat-b" | "boar" | "boar-b";
type Enemy = { x: number; y: number; r: number; hp: number; speed: number; tint: string; elite: boolean; kind: Kind; gait: number; vx: number; vy: number };
type Bullet = { x: number; y: number; vx: number; vy: number; life: number };
type Gem = { x: number; y: number; v: number };

const OFFERS: Offer[] = [
  { id: "dmg", name: "Harder rounds", detail: "Each shot hits harder" },
  { id: "rate", name: "Faster trigger", detail: "Both guns fire quicker" },
  { id: "speed", name: "Lighter boots", detail: "Move further between bites" },
  { id: "coat", name: "Thicker coat", detail: "More life, and a heal" },
  { id: "reach", name: "Longer beam", detail: "See further and pull sparks from further" },
  { id: "fan", name: "Extra barrel", detail: "One more shot flies with the rest" },
];

export class NightShift {
  private ctx: CanvasRenderingContext2D;
  private raf = 0;
  private last = 0;
  private mode: "play" | "pick" | "pause" | "over" = "play";
  private w = 1;
  private h = 1;
  private player = { x: 0, y: 0, hp: 100, maxHp: 100, speed: 168, damage: 0, fire: 0.42, magnet: 86, shots: 1, hurt: 0, face: 1, aim: 0 };
  private sprites: Partial<Record<SpriteName, HTMLImageElement>> = {};
  private props: Partial<Record<"ground" | "tree" | "fern" | "vine", HTMLImageElement>> = {};
  private gun: Gun = "pistol";
  private rateMul = 1;
  private flash = 0;
  private firing = false;
  private pad = { l: false, r: false, u: false, d: false };
  private shade: HTMLCanvasElement | null = null;
  private walk = 0;
  private voices: Record<string, HTMLAudioElement[]> = {};
  private armed = false;
  private voiceAt = 0;
  private enemies: Enemy[] = [];
  private bullets: Bullet[] = [];
  private gems: Gem[] = [];
  private keys = new Set<string>();
  private stick = { on: false, x: 0, y: 0, ox: 0, oy: 0 };
  private fireT = 0;
  private spawnT = 0.4;
  private time = 0;
  private xp = 0;
  private xpNeed = 18;
  private level = 1;
  private kills = 0;
  private pointer = -1;

  constructor(
    private canvas: HTMLCanvasElement,
    private hooks: {
      onHud: (hud: NightHud) => void;
      onPick: (offers: Offer[]) => void;
      onOver: (result: { score: number; kills: number; seconds: number }) => void;
    },
  ) {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas failed");
    this.ctx = ctx;
    this.resize();
    this.player.x = this.w / 2;
    this.player.y = this.h / 2;
    this.loadSprites();
    this.prepAudio();
    for (const kind of ["wolf", "bat", "boar", "wolf", "bat", "wolf"] as const) this.spawn(kind);
    this.bind();
    this.push();
    this.raf = requestAnimationFrame(this.frame);
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    window.removeEventListener("resize", this.onResize);
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("keyup", this.onKeyUp);
    this.canvas.removeEventListener("pointerdown", this.onDown);
    this.canvas.removeEventListener("pointermove", this.onMove);
    this.canvas.removeEventListener("pointerup", this.onUp);
    this.canvas.removeEventListener("pointercancel", this.onUp);
  }

  pause() {
    if (this.mode === "play") this.mode = "pause";
    this.firing = false;
  }

  resume() {
    if (this.mode === "pause") this.mode = "play";
  }

  setGun(gun: Gun) {
    this.arm();
    this.gun = gun;
    this.fireT = 0.05;
    this.push();
  }

  setFiring(on: boolean) {
    if (on) this.arm();
    this.firing = on && this.mode === "play";
  }

  hold(dir: "l" | "r" | "u" | "d", on: boolean) {
    if (on) this.arm();
    this.pad[dir] = on;
  }

  toggleGun() {
    this.setGun(this.gun === "pistol" ? "shotgun" : "pistol");
  }

  choose(id: string) {
    if (this.mode !== "pick") return;
    const p = this.player;
    if (id === "dmg") p.damage += 1;
    if (id === "rate") this.rateMul = Math.min(2.3, this.rateMul * 1.18);
    if (id === "speed") p.speed += 22;
    if (id === "coat") {
      p.maxHp += 25;
      p.hp = Math.min(p.maxHp, p.hp + 25);
    }
    if (id === "reach") p.magnet += 34;
    if (id === "fan") p.shots = Math.min(4, p.shots + 1);
    this.mode = "play";
    this.push();
  }

  private bind() {
    this.canvas.addEventListener("pointerdown", this.onDown);
    this.canvas.addEventListener("pointermove", this.onMove);
    this.canvas.addEventListener("pointerup", this.onUp);
    this.canvas.addEventListener("pointercancel", this.onUp);
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
    window.addEventListener("resize", this.onResize);
  }

  private onResize = () => this.resize();

  private onKeyDown = (event: KeyboardEvent) => {
    this.keys.add(event.code);
    if (event.code === "Space") {
      event.preventDefault();
      this.setFiring(true);
    }
    if (event.code === "Digit1") this.setGun("pistol");
    if (event.code === "Digit2") this.setGun("shotgun");
    if (event.code === "Escape" && this.mode === "play") this.pause();
    else if (event.code === "Escape" && this.mode === "pause") this.resume();
  };

  private onKeyUp = (event: KeyboardEvent) => {
    this.keys.delete(event.code);
    if (event.code === "Space") this.firing = false;
  };

  private onDown = (event: PointerEvent) => {
    if (this.mode !== "play") return;
    this.arm();
    this.pointer = event.pointerId;
    const point = this.local(event);
    this.stick.on = true;
    this.stick.ox = point.x;
    this.stick.oy = point.y;
    this.stick.x = 0;
    this.stick.y = 0;
    this.canvas.setPointerCapture(event.pointerId);
  };

  private onMove = (event: PointerEvent) => {
    if (!this.stick.on || event.pointerId !== this.pointer) return;
    const point = this.local(event);
    const dx = point.x - this.stick.ox;
    const dy = point.y - this.stick.oy;
    const mag = Math.hypot(dx, dy) || 1;
    const cap = 70;
    const used = Math.min(mag, cap);
    this.stick.x = (dx / mag) * (used / cap);
    this.stick.y = (dy / mag) * (used / cap);
  };

  private onUp = (event: PointerEvent) => {
    if (event.pointerId !== this.pointer) return;
    this.stick.on = false;
    this.stick.x = 0;
    this.stick.y = 0;
    this.pointer = -1;
  };

  private local(event: PointerEvent) {
    const rect = this.canvas.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  private resize() {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = Math.max(1, rect.width);
    this.h = Math.max(1, rect.height);
    this.canvas.width = Math.round(this.w * dpr);
    this.canvas.height = Math.round(this.h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  private frame = (now: number) => {
    this.raf = requestAnimationFrame(this.frame);
    const dt = Math.min(0.033, (now - (this.last || now)) / 1000);
    this.last = now;
    if (this.mode === "play") this.simulate(dt);
    this.draw();
  };

  private simulate(dt: number) {
    const p = this.player;
    let mx = 0;
    let my = 0;
    if (this.keys.has("KeyA") || this.keys.has("ArrowLeft")) mx -= 1;
    if (this.keys.has("KeyD") || this.keys.has("ArrowRight")) mx += 1;
    if (this.keys.has("KeyW") || this.keys.has("ArrowUp")) my -= 1;
    if (this.keys.has("KeyS") || this.keys.has("ArrowDown")) my += 1;
    const px = (this.pad.r ? 1 : 0) - (this.pad.l ? 1 : 0);
    const py = (this.pad.d ? 1 : 0) - (this.pad.u ? 1 : 0);
    if (px || py) {
      mx = px;
      my = py;
    }
    if (this.stick.on) {
      mx = this.stick.x;
      my = this.stick.y;
    }
    if (mx < -0.15) p.face = -1;
    else if (mx > 0.15) p.face = 1;
    const mag = Math.hypot(mx, my);
    if (mag > 1) {
      mx /= mag;
      my /= mag;
    }
    if (mag > 0.12) {
      p.aim = Math.atan2(my, mx);
      this.walk += (p.speed * mag * dt) / 26;
    }
    this.flash = Math.max(0, this.flash - dt);
    p.x += mx * p.speed * dt;
    p.y += my * p.speed * dt;
    p.hurt = Math.max(0, p.hurt - dt);
    this.time += dt;
    this.fireT = Math.max(0, this.fireT - dt);
    if (this.firing && this.fireT <= 0) this.shoot();
    this.spawnT -= dt;
    if (this.spawnT <= 0) {
      this.spawn();
      this.spawnT = Math.max(0.28, 1.15 - this.time / 80);
    }
    for (const enemy of this.enemies) {
      const dx = p.x - enemy.x;
      const dy = p.y - enemy.y;
      const dist = Math.hypot(dx, dy) || 1;
      const hunting = dist < (enemy.kind === "bat" ? 340 : 210);
      const flying = enemy.kind === "bat";
      let wishX = hunting ? dx / dist : Math.cos(enemy.gait * 0.21 + enemy.r);
      let wishY = hunting ? dy / dist : Math.sin(enemy.gait * 0.17 + enemy.r * 0.3);
      if (flying) {
        enemy.gait += dt * 7.4;
        const weave = Math.sin(enemy.gait * 0.31);
        wishX += -wishY * weave * 0.85;
        wishY += wishX * weave * 0.35;
        const len = Math.hypot(wishX, wishY) || 1;
        wishX /= len;
        wishY /= len;
        enemy.x += wishX * enemy.speed * dt;
        enemy.y += wishY * enemy.speed * dt;
      } else {
        enemy.gait += dt * (enemy.kind === "boar" ? 5.1 : 6.6);
        const plant = Math.sin(enemy.gait) ** 2;
        const push = 0.12 + 0.95 * plant;
        enemy.x += wishX * enemy.speed * push * dt;
        enemy.y += wishY * enemy.speed * push * dt;
      }
      enemy.vx = wishX;
      enemy.vy = wishY;
      const body = this.scale() * (enemy.kind === "boar" ? 20 : enemy.kind === "bat" ? 14 : 16);
      if (dist < body && p.hurt <= 0) {
        p.hp -= enemy.elite ? 16 : 8;
        p.hurt = 0.45;
        if (p.hp <= 0) {
          this.finish();
          return;
        }
      }
    }
    for (const bullet of this.bullets) {
      bullet.x += bullet.vx * dt;
      bullet.y += bullet.vy * dt;
      bullet.life -= dt;
    }
    this.bullets = this.bullets.filter((bullet) => bullet.life > 0 && Math.hypot(bullet.x - p.x, bullet.y - p.y) < 760);
    for (const bullet of this.bullets) {
      for (const enemy of this.enemies) {
        if (enemy.hp <= 0) continue;
        if (Math.hypot(bullet.x - enemy.x, bullet.y - enemy.y) < enemy.r + 4) {
          enemy.hp -= (this.gun === "shotgun" ? 2 : 3) + p.damage;
          bullet.life = 0;
          this.cry(enemy.kind);
          if (enemy.hp <= 0) this.drop(enemy);
          break;
        }
      }
    }
    const far = Math.max(this.w, this.h) * 1.35;
    this.enemies = this.enemies.filter((enemy) => enemy.hp > 0 && Math.hypot(enemy.x - p.x, enemy.y - p.y) < far);
    for (const gem of this.gems) {
      const dx = p.x - gem.x;
      const dy = p.y - gem.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist < p.magnet) {
        gem.x += (dx / dist) * 220 * dt;
        gem.y += (dy / dist) * 220 * dt;
      }
      if (dist < 18) {
        gem.v = 0;
        this.xp += 1;
      }
    }
    this.gems = this.gems.filter((gem) => gem.v > 0);
    if (this.xp >= this.xpNeed) {
      this.xp -= this.xpNeed;
      this.level += 1;
      this.xpNeed += 8;
      this.mode = "pick";
      this.hooks.onPick(this.rollOffers());
    }
    this.push();
  }

  private shoot() {
    const p = this.player;
    const base = this.gun === "pistol" ? 0.28 : 0.74;
    this.fireT = Math.max(0.12, base / this.rateMul);
    const ang = p.aim;
    const pellets = this.gun === "shotgun" ? 4 + p.shots : p.shots;
    const step = this.gun === "shotgun" ? 0.14 : 0.16;
    const speed = this.gun === "shotgun" ? 460 : 620;
    const life = this.gun === "shotgun" ? 0.32 : 0.48;
    for (let i = 0; i < pellets; i++) {
      const spread = pellets === 1 ? 0 : (i - (pellets - 1) / 2) * step;
      const a = ang + spread;
      this.bullets.push({
        x: p.x + Math.cos(a) * 20,
        y: p.y - 8 + Math.sin(a) * 20,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        life,
      });
    }
    this.flash = 0.07;
    this.play(this.gun, this.gun === "shotgun" ? 0.62 : 0.48);
  }

  private spawn(force?: Kind) {
    if (this.enemies.length >= this.crowd()) return;
    const ang = Math.random() * Math.PI * 2;
    const reach = Math.max(this.w, this.h) * (0.18 + Math.random() * 0.45);
    const x = this.player.x + Math.cos(ang) * reach;
    const y = this.player.y + Math.sin(ang) * reach;
    const elite = this.time > 35 && Math.random() < 0.18;
    const dart = this.time > 18 && Math.random() < 0.28;
    const kind: Kind = force ?? (elite ? "boar" : dart ? "bat" : "wolf");
    this.enemies.push({
      x,
      y,
      r: kind === "boar" ? 22 : kind === "bat" ? 14 : 16,
      hp: kind === "boar" ? 8 + Math.floor(this.time / 30) : kind === "bat" ? 2 : 3,
      speed: kind === "boar" ? 46 : kind === "bat" ? 98 : 58 + Math.min(36, this.time * 0.35),
      tint: kind === "boar" ? "#e85d6c" : kind === "bat" ? "#c4b6ff" : "#b7a4e0",
      elite: kind === "boar",
      kind,
      gait: Math.random() * 6,
      vx: 0,
      vy: 0,
    });
  }

  private loadSprites() {
    for (const name of ["hero", "hero-step", "hero-shot", "hero-shot-step", "wolf", "wolf-b", "bat", "bat-b", "boar", "boar-b"] as const) {
      const img = new Image();
      img.src = `/night/${name}.png`;
      this.sprites[name] = img;
    }
    for (const name of ["ground", "tree", "fern", "vine"] as const) {
      const img = new Image();
      img.src = name === "ground" ? "/night/ground.jpg" : `/night/${name}.png`;
      this.props[name] = img;
    }
  }

  private sx(x: number) {
    return x - this.player.x + this.w / 2;
  }

  private sy(y: number) {
    return y - this.player.y + this.h / 2;
  }

  private hash(ix: number, iy: number) {
    const n = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453;
    return n - Math.floor(n);
  }

  private drawProp(name: "tree" | "fern" | "vine", x: number, y: number, height: number) {
    const img = this.props[name];
    if (!img?.complete || !img.naturalWidth) return;
    const width = height * (img.naturalWidth / img.naturalHeight);
    this.ctx.drawImage(img, x - width / 2, y - height, width, height);
  }

  private drawJungle() {
    const ctx = this.ctx;
    const p = this.player;
    ctx.fillStyle = "#101a12";
    ctx.fillRect(0, 0, this.w, this.h);
    const ground = this.props.ground;
    const tile = 280;
    if (ground?.complete && ground.naturalWidth) {
      const x0 = Math.floor((p.x - this.w / 2) / tile) * tile;
      const y0 = Math.floor((p.y - this.h / 2) / tile) * tile;
      for (let gx = x0; gx < p.x + this.w / 2 + tile; gx += tile) {
        for (let gy = y0; gy < p.y + this.h / 2 + tile; gy += tile) {
          ctx.drawImage(ground, this.sx(gx), this.sy(gy), tile + 1, tile + 1);
        }
      }
    }
    ctx.fillStyle = "rgba(8, 18, 10, 0.34)";
    ctx.fillRect(0, 0, this.w, this.h);
  }

  private drawPlants(inFront: boolean) {
    const cell = 200;
    const p = this.player;
    const s = this.scale();
    const x0 = Math.floor((p.x - this.w / 2 - cell) / cell);
    const y0 = Math.floor((p.y - this.h / 2 - cell) / cell);
    const x1 = Math.floor((p.x + this.w / 2 + cell) / cell);
    const y1 = Math.floor((p.y + this.h / 2 + cell) / cell);
    for (let iy = y0; iy <= y1; iy++) {
      for (let ix = x0; ix <= x1; ix++) {
        const n = this.hash(ix, iy);
        const wx = ix * cell + this.hash(ix + 4, iy) * cell;
        const wy = iy * cell + this.hash(ix, iy + 8) * cell;
        if ((wy >= p.y) !== inFront) continue;
        const px = this.sx(wx);
        const py = this.sy(wy);
        if (n > 0.8) this.drawProp("tree", px, py, 168 * s);
        else if (n > 0.64) this.drawProp("fern", px, py + 8, 58 * s);
      }
    }
  }

  private drawVines() {
    const vine = this.props.vine;
    if (!vine?.complete || !vine.naturalWidth) return;
    const gap = 160;
    const s = this.scale();
    const start = Math.floor((this.player.x - this.w) / gap) - 1;
    const end = Math.floor((this.player.x + this.w) / gap) + 1;
    for (let i = start; i <= end; i++) {
      if (this.hash(i, 2) < 0.55) continue;
      const x = this.sx(i * gap);
      const height = (150 + this.hash(i, 11) * 90) * s;
      const width = height * (vine.naturalWidth / vine.naturalHeight);
      this.ctx.drawImage(vine, x, -8, width, height);
    }
  }

  private scale() {
    return Math.min(this.w, this.h) / 520;
  }

  private crowd() {
    return Math.min(18, Math.max(5, Math.floor((this.w * this.h) / 42000)));
  }

  private paint(name: SpriteName, x: number, y: number, height: number, flip: boolean, rot: number, alpha: number, sy = 1, sx = 1) {
    const img = this.sprites[name];
    if (!img?.complete || !img.naturalWidth || alpha < 0.04) return false;
    const width = height * (img.naturalWidth / img.naturalHeight);
    const ctx = this.ctx;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.translate(x, y);
    ctx.rotate(rot);
    if (flip) ctx.scale(-1, 1);
    ctx.scale(sx, sy);
    ctx.drawImage(img, -width / 2, -height / 2, width, height);
    ctx.restore();
    return true;
  }

  private actor(enemy: Enemy, alpha: number) {
    const ctx = this.ctx;
    const s = this.scale();
    const flying = enemy.kind === "bat";
    const size = (enemy.kind === "boar" ? 62 : flying ? 46 : 54) * s;
    const flip = enemy.vx > 0.15 ? true : enemy.vx < -0.15 ? false : this.player.x > enemy.x;
    const ex = this.sx(enemy.x) + (flying ? Math.sin(enemy.gait) * 6 * s : 0);
    const ey = this.sy(enemy.y);
    const wave = Math.sin(enemy.gait);
    const pass = (wave + 1) / 2;
    const blend = pass < 0.3 ? 0 : pass > 0.7 ? 1 : (pass - 0.3) / 0.4;
    const lift = flying ? Math.abs(wave) : wave * wave;
    const bob = flying ? Math.sin(enemy.gait * 0.5) * 16 * s : lift * 12 * s;
    const sy = flying ? 0.74 + Math.max(0, wave) * 0.32 : 1 - (1 - lift) * 0.12;
    const sx = flying ? 0.86 + Math.max(0, -wave) * 0.28 : 1 + (1 - lift) * 0.1;
    const rot = flying ? wave * 0.28 + enemy.vy * 0.004 : wave * 0.14;
    const alt = (`${enemy.kind}-b`) as SpriteName;
    ctx.save();
    ctx.globalAlpha = alpha * (flying ? 0.35 : 0.45);
    ctx.fillStyle = "#000";
    ctx.beginPath();
    ctx.ellipse(ex, ey + size * 0.42, size * (flying ? 0.34 : 0.3 + (1 - lift) * 0.08), 3.2 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    const y = ey - bob;
    const drewA = this.paint(enemy.kind, ex, y, size, flip, rot, alpha * (1 - blend), sy, sx);
    const drewB = this.paint(alt, ex, y, size, flip, rot, alpha * blend, sy, sx);
    if (!drewA && !drewB) {
      ctx.globalAlpha = alpha;
      ctx.fillStyle = enemy.tint;
      ctx.beginPath();
      ctx.arc(ex, ey, enemy.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    if (!flying && lift < 0.12) {
      ctx.globalAlpha = alpha * 0.35;
      ctx.fillStyle = "#6d6458";
      ctx.beginPath();
      ctx.ellipse(ex + (flip ? 8 : -8) * s, ey + size * 0.4, 7 * s, 2.2 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  private drop(enemy: Enemy) {
    this.kills += 1;
    this.gems.push({ x: enemy.x, y: enemy.y, v: 1 });
    if (enemy.elite) this.gems.push({ x: enemy.x + 8, y: enemy.y, v: 1 });
  }

  private rollOffers(): Offer[] {
    const bag = [...OFFERS].sort(() => Math.random() - 0.5);
    return bag.slice(0, 3);
  }

  private finish() {
    this.mode = "over";
    this.player.hp = 0;
    this.cry("death", true);
    this.hooks.onOver({
      score: this.score(),
      kills: this.kills,
      seconds: Math.floor(this.time),
    });
    this.push();
  }

  private score() {
    return Math.floor(this.time) * 10 + this.kills * 5;
  }

  private push() {
    this.hooks.onHud({
      time: this.time,
      hp: Math.max(0, this.player.hp),
      maxHp: this.player.maxHp,
      xp: this.xp,
      xpNeed: this.xpNeed,
      level: this.level,
      kills: this.kills,
      score: this.score(),
      gun: this.gun,
    });
  }

  private draw() {
    const ctx = this.ctx;
    const p = this.player;
    ctx.clearRect(0, 0, this.w, this.h);
    this.drawJungle();
    this.drawPlants(false);
    for (const gem of this.gems) {
      const gx = this.sx(gem.x);
      const gy = this.sy(gem.y);
      ctx.fillStyle = "#f6b24a";
      ctx.beginPath();
      ctx.moveTo(gx, gy - 5);
      ctx.lineTo(gx + 4, gy);
      ctx.lineTo(gx, gy + 5);
      ctx.lineTo(gx - 4, gy);
      ctx.fill();
    }
    const ordered = [...this.enemies].sort((a, b) => a.y - b.y);
    const behind = ordered.filter((enemy) => enemy.y < p.y);
    const ahead = ordered.filter((enemy) => enemy.y >= p.y);
    const drawOne = (enemy: Enemy) => {
      const dist = Math.hypot(enemy.x - p.x, enemy.y - p.y);
      this.actor(enemy, Math.max(0.55, 1 - dist / (320 + p.magnet)));
    };
    for (const enemy of behind) drawOne(enemy);
    for (const bullet of this.bullets) {
      ctx.fillStyle = "#ffe1a8";
      ctx.beginPath();
      ctx.arc(this.sx(bullet.x), this.sy(bullet.y), 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = p.hurt > 0 ? 0.55 : 1;
    const moving = this.stick.on || this.keys.has("KeyW") || this.keys.has("KeyA") || this.keys.has("KeyS") || this.keys.has("KeyD") || this.keys.has("ArrowUp") || this.keys.has("ArrowDown") || this.keys.has("ArrowLeft") || this.keys.has("ArrowRight");
    const wave = Math.sin(this.walk);
    const lift = moving ? wave * wave : 0;
    const s = this.scale();
    const hero = this.gun === "shotgun" ? "hero-shot" : "hero";
    const stepName: SpriteName = this.gun === "shotgun" ? "hero-shot-step" : "hero-step";
    const stepReady = !!this.sprites[stepName]?.complete && (this.sprites[stepName]?.naturalWidth ?? 0) > 0;
    const mix = moving && stepReady ? (wave + 1) / 2 : 0;
    const heroH = 78 * s;
    const px = this.w / 2;
    const py = this.h / 2;
    const bob = lift * 8 * s;
    const rot = moving ? wave * 0.08 : 0;
    const squash = moving ? 1 - (1 - lift) * 0.08 : 1;
    ctx.save();
    ctx.globalAlpha = 0.45;
    ctx.fillStyle = "#000";
    ctx.beginPath();
    ctx.ellipse(px, py + heroH * 0.42, heroH * (0.16 + lift * 0.08), 3 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    const shown = p.hurt > 0 ? 0.55 : 1;
    const stood = this.paint(hero, px, py - bob, heroH, p.face > 0, rot, shown * (1 - mix), squash, 1 + (1 - lift) * 0.04);
    this.paint(stepName, px, py - bob, heroH, p.face > 0, rot, shown * mix, squash, 1);
    if (!stood && mix === 0) {
      ctx.fillStyle = "#4a3424";
      ctx.beginPath();
      ctx.arc(px, py, 16, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const enemy of ahead) drawOne(enemy);
    if (this.flash > 0) {
      const fx = px + Math.cos(p.aim) * 34;
      const fy = py - 10 + Math.sin(p.aim) * 34;
      ctx.fillStyle = `rgba(255,236,186,${this.flash / 0.07})`;
      ctx.beginPath();
      ctx.arc(fx, fy, this.gun === "shotgun" ? 11 : 6, 0, Math.PI * 2);
      ctx.fill();
    }
    this.drawPlants(true);
    this.drawVines();
    this.darkness();
    this.drawEyes();
    this.drawShots();
    if (this.stick.on) {
      ctx.strokeStyle = "rgba(255,255,255,0.35)";
      ctx.beginPath();
      ctx.arc(this.stick.ox, this.stick.oy, 36, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "rgba(246,178,74,0.8)";
      ctx.beginPath();
      ctx.arc(this.stick.ox + this.stick.x * 24, this.stick.oy + this.stick.y * 24, 12, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private darkness() {
    if (!this.shade) this.shade = document.createElement("canvas");
    const g = this.shade.getContext("2d");
    if (!g) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pw = Math.round(this.w * dpr);
    const ph = Math.round(this.h * dpr);
    if (this.shade.width !== pw || this.shade.height !== ph) {
      this.shade.width = pw;
      this.shade.height = ph;
    }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.globalCompositeOperation = "source-over";
    g.clearRect(0, 0, this.w, this.h);
    g.fillStyle = "rgba(0,0,0,0.97)";
    g.fillRect(0, 0, this.w, this.h);
    g.globalCompositeOperation = "destination-out";
    const s = this.scale();
    const hx = this.w / 2;
    const hy = this.h / 2 - 18 * s;
    const reach = 188 + this.player.magnet * 0.25;
    g.save();
    g.translate(hx, hy);
    g.rotate(this.player.aim);
    const beam = g.createLinearGradient(0, 0, reach, 0);
    beam.addColorStop(0, "rgba(0,0,0,1)");
    beam.addColorStop(0.62, "rgba(0,0,0,0.8)");
    beam.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = beam;
    g.beginPath();
    g.moveTo(-8, 0);
    g.lineTo(reach, -reach * 0.2);
    g.lineTo(reach, reach * 0.2);
    g.closePath();
    g.fill();
    const pool = g.createRadialGradient(0, 22 * s, 8, 0, 24 * s, 62 * s);
    pool.addColorStop(0, "rgba(0,0,0,1)");
    pool.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = pool;
    g.beginPath();
    g.arc(0, 24 * s, 62 * s, 0, Math.PI * 2);
    g.fill();
    g.restore();
    this.ctx.drawImage(this.shade, 0, 0, this.w, this.h);
    this.ctx.save();
    this.ctx.translate(hx, hy);
    this.ctx.rotate(this.player.aim);
    const warm = this.ctx.createLinearGradient(0, 0, reach, 0);
    warm.addColorStop(0, "rgba(255,210,120,0.28)");
    warm.addColorStop(1, "rgba(255,210,120,0)");
    this.ctx.fillStyle = warm;
    this.ctx.beginPath();
    this.ctx.moveTo(0, 0);
    this.ctx.lineTo(reach, -reach * 0.18);
    this.ctx.lineTo(reach, reach * 0.18);
    this.ctx.closePath();
    this.ctx.fill();
    this.ctx.restore();
  }

  private drawEyes() {
    const ctx = this.ctx;
    const s = this.scale();
    for (const enemy of this.enemies) {
      const ex = this.sx(enemy.x);
      const ey = this.sy(enemy.y);
      if (ex < -40 || ey < -40 || ex > this.w + 40 || ey > this.h + 40) continue;
      const size = (enemy.kind === "boar" ? 62 : enemy.kind === "bat" ? 46 : 54) * s;
      const face = enemy.vx > 0.15 ? 1 : enemy.vx < -0.15 ? -1 : this.player.x > enemy.x ? 1 : -1;
      const headX = ex + face * size * 0.26;
      const headY = ey - size * (enemy.kind === "bat" ? 0.08 : 0.3);
      const color = enemy.kind === "boar" ? "#ffb03a" : enemy.kind === "bat" ? "#e7c8ff" : "#ffe36b";
      ctx.fillStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(headX, headY, 2.2 * s + 1.1, 0, Math.PI * 2);
      ctx.arc(headX - face * (5 * s + 1.5), headY + 0.8, 1.8 * s + 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }
  }

  private drawShots() {
    const ctx = this.ctx;
    const p = this.player;
    for (const bullet of this.bullets) {
      ctx.fillStyle = "#fff1c4";
      ctx.beginPath();
      ctx.arc(this.sx(bullet.x), this.sy(bullet.y), 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
    if (this.flash > 0) {
      const fx = this.w / 2 + Math.cos(p.aim) * 34;
      const fy = this.h / 2 - 10 + Math.sin(p.aim) * 34;
      ctx.fillStyle = `rgba(255,236,186,${this.flash / 0.07})`;
      ctx.beginPath();
      ctx.arc(fx, fy, this.gun === "shotgun" ? 11 : 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private prepAudio() {
    for (const name of ["pistol", "shotgun", "wolf", "bat", "boar", "death"]) {
      const base = new Audio(`/night/sfx/${name}.wav`);
      base.preload = "auto";
      this.voices[name] = [base];
    }
  }

  private arm() {
    if (this.armed) return;
    this.armed = true;
    for (const list of Object.values(this.voices)) {
      const node = list[0];
      if (!node) continue;
      node.volume = 0;
      void node.play().then(() => {
        node.pause();
        node.currentTime = 0;
      }).catch(() => undefined);
    }
  }

  private play(name: string, volume: number) {
    const list = this.voices[name];
    if (!list?.[0]) return;
    let node = list.find((item) => item.paused || item.ended);
    if (!node) {
      node = list[0].cloneNode(true) as HTMLAudioElement;
      if (list.length < 4) list.push(node);
    }
    node.volume = volume;
    try {
      node.currentTime = 0;
    } catch {
      /* not ready yet */
    }
    void node.play().catch(() => undefined);
  }

  private cry(name: string, force = false) {
    const now = performance.now();
    if (!force && now - this.voiceAt < 110) return;
    this.voiceAt = now;
    this.play(name, name === "death" ? 0.75 : 0.55);
  }
}
