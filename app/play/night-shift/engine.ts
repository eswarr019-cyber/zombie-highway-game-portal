export type NightHud = {
  time: number;
  hp: number;
  maxHp: number;
  xp: number;
  xpNeed: number;
  level: number;
  kills: number;
  score: number;
};

export type Offer = { id: string; name: string; detail: string };

type Kind = "wolf" | "bat" | "boar";
type Enemy = { x: number; y: number; r: number; hp: number; speed: number; tint: string; elite: boolean; kind: Kind };
type Bullet = { x: number; y: number; vx: number; vy: number; life: number };
type Gem = { x: number; y: number; v: number };

const OFFERS: Offer[] = [
  { id: "dmg", name: "Heavier spark", detail: "Each shot hits harder" },
  { id: "rate", name: "Quicker wick", detail: "The lantern fires faster" },
  { id: "speed", name: "Lighter boots", detail: "Move further between bites" },
  { id: "coat", name: "Thicker coat", detail: "More life, and a heal" },
  { id: "reach", name: "Wider lantern", detail: "See and pull sparks from further" },
  { id: "fan", name: "Side sparks", detail: "A second shot flies beside the first" },
];

export class NightShift {
  private ctx: CanvasRenderingContext2D;
  private raf = 0;
  private last = 0;
  private mode: "play" | "pick" | "pause" | "over" = "play";
  private w = 1;
  private h = 1;
  private player = { x: 0, y: 0, hp: 100, maxHp: 100, speed: 168, damage: 2, fire: 0.42, magnet: 86, shots: 1, hurt: 0, face: 1 };
  private sprites: Partial<Record<"hero" | Kind, HTMLImageElement>> = {};
  private enemies: Enemy[] = [];
  private bullets: Bullet[] = [];
  private gems: Gem[] = [];
  private keys = new Set<string>();
  private stick = { on: false, x: 0, y: 0, ox: 0, oy: 0 };
  private fireT = 0;
  private spawnT = 0.4;
  private time = 0;
  private xp = 0;
  private xpNeed = 6;
  private level = 1;
  private kills = 0;
  private pointer = -1;
  private audio: AudioContext | null = null;
  private shot: AudioBuffer | null = null;
  private shotAt = 0;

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
  }

  resume() {
    if (this.mode === "pause") this.mode = "play";
  }

  choose(id: string) {
    if (this.mode !== "pick") return;
    const p = this.player;
    if (id === "dmg") p.damage += 1;
    if (id === "rate") p.fire = Math.max(0.12, p.fire * 0.82);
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
    if (event.code === "Escape" && this.mode === "play") this.pause();
    else if (event.code === "Escape" && this.mode === "pause") this.resume();
  };

  private onKeyUp = (event: KeyboardEvent) => {
    this.keys.delete(event.code);
  };

  private onDown = (event: PointerEvent) => {
    if (this.mode !== "play") return;
    this.unlock();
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
    this.player.x = Math.min(this.w - 20, Math.max(20, this.player.x || this.w / 2));
    this.player.y = Math.min(this.h - 20, Math.max(20, this.player.y || this.h / 2));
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
    p.x = Math.min(this.w - 18, Math.max(18, p.x + mx * p.speed * dt));
    p.y = Math.min(this.h - 18, Math.max(18, p.y + my * p.speed * dt));
    p.hurt = Math.max(0, p.hurt - dt);
    this.time += dt;
    this.fireT -= dt;
    if (this.fireT <= 0) this.shoot();
    this.spawnT -= dt;
    if (this.spawnT <= 0) {
      this.spawn();
      this.spawnT = Math.max(0.28, 1.15 - this.time / 80);
    }
    for (const enemy of this.enemies) {
      const dx = p.x - enemy.x;
      const dy = p.y - enemy.y;
      const dist = Math.hypot(dx, dy) || 1;
      enemy.x += (dx / dist) * enemy.speed * dt;
      enemy.y += (dy / dist) * enemy.speed * dt;
      if (dist < 16 + enemy.r && p.hurt <= 0) {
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
    this.bullets = this.bullets.filter((bullet) => bullet.life > 0 && bullet.x > -20 && bullet.y > -20 && bullet.x < this.w + 20 && bullet.y < this.h + 20);
    for (const bullet of this.bullets) {
      for (const enemy of this.enemies) {
        if (enemy.hp <= 0) continue;
        if (Math.hypot(bullet.x - enemy.x, bullet.y - enemy.y) < enemy.r + 4) {
          enemy.hp -= p.damage;
          bullet.life = 0;
          if (enemy.hp <= 0) this.drop(enemy);
          break;
        }
      }
    }
    this.enemies = this.enemies.filter((enemy) => enemy.hp > 0);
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
      this.xpNeed += 2;
      this.mode = "pick";
      this.hooks.onPick(this.rollOffers());
    }
    this.push();
  }

  private shoot() {
    const p = this.player;
    let nearest: Enemy | null = null;
    let best = (150 + p.magnet) ** 2;
    for (const enemy of this.enemies) {
      const d = (enemy.x - p.x) ** 2 + (enemy.y - p.y) ** 2;
      if (d < best) {
        best = d;
        nearest = enemy;
      }
    }
    this.fireT = p.fire;
    if (!nearest) return;
    const ang = Math.atan2(nearest.y - p.y, nearest.x - p.x);
    const count = p.shots;
    for (let i = 0; i < count; i++) {
      const spread = count === 1 ? 0 : (i - (count - 1) / 2) * 0.22;
      const a = ang + spread;
      this.bullets.push({ x: p.x, y: p.y, vx: Math.cos(a) * 340, vy: Math.sin(a) * 340, life: 0.7 });
    }
    this.tick();
  }

  private spawn(force?: Kind) {
    if (this.enemies.length > 70) return;
    const edge = Math.floor(Math.random() * 4);
    const x = edge === 0 ? -20 : edge === 1 ? this.w + 20 : Math.random() * this.w;
    const y = edge === 2 ? -20 : edge === 3 ? this.h + 20 : Math.random() * this.h;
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
    });
  }

  private loadSprites() {
    for (const name of ["hero", "wolf", "bat", "boar"] as const) {
      const img = new Image();
      img.src = `/night/${name}.png`;
      this.sprites[name] = img;
    }
  }

  private stamp(name: "hero" | Kind, x: number, y: number, height: number, flip: boolean) {
    const ctx = this.ctx;
    ctx.fillStyle = "rgba(0,0,0,0.38)";
    ctx.beginPath();
    ctx.ellipse(x, y + height * 0.42, height * 0.22, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    const img = this.sprites[name];
    if (!img?.complete || !img.naturalWidth) return false;
    const width = height * (img.naturalWidth / img.naturalHeight);
    ctx.save();
    ctx.translate(x, y);
    if (flip) ctx.scale(-1, 1);
    ctx.drawImage(img, -width / 2, -height / 2, width, height);
    ctx.restore();
    return true;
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
    });
  }

  private draw() {
    const ctx = this.ctx;
    const p = this.player;
    ctx.clearRect(0, 0, this.w, this.h);
    ctx.fillStyle = "#100c18";
    ctx.fillRect(0, 0, this.w, this.h);
    ctx.strokeStyle = "rgba(255,255,255,0.04)";
    ctx.lineWidth = 1;
    for (let x = 0; x < this.w; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, this.h);
      ctx.stroke();
    }
    for (let y = 0; y < this.h; y += 48) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(this.w, y);
      ctx.stroke();
    }
    const light = ctx.createRadialGradient(p.x, p.y, 10, p.x, p.y, 90 + p.magnet * 0.35);
    light.addColorStop(0, "rgba(246,178,74,0.28)");
    light.addColorStop(1, "rgba(246,178,74,0)");
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 90 + p.magnet * 0.35, 0, Math.PI * 2);
    ctx.fill();
    for (const gem of this.gems) {
      ctx.fillStyle = "#f6b24a";
      ctx.beginPath();
      ctx.moveTo(gem.x, gem.y - 5);
      ctx.lineTo(gem.x + 4, gem.y);
      ctx.lineTo(gem.x, gem.y + 5);
      ctx.lineTo(gem.x - 4, gem.y);
      ctx.fill();
    }
    for (const enemy of this.enemies) {
      const dist = Math.hypot(enemy.x - p.x, enemy.y - p.y);
      ctx.globalAlpha = Math.max(0.35, 1 - dist / (280 + p.magnet));
      const size = enemy.kind === "boar" ? 78 : enemy.kind === "bat" ? 58 : 64;
      const drew = this.stamp(enemy.kind, enemy.x, enemy.y, size, p.x < enemy.x);
      if (!drew) {
        ctx.fillStyle = enemy.tint;
        ctx.beginPath();
        ctx.arc(enemy.x, enemy.y, enemy.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    for (const bullet of this.bullets) {
      ctx.fillStyle = "#ffe1a8";
      ctx.beginPath();
      ctx.arc(bullet.x, bullet.y, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = p.hurt > 0 ? 0.55 : 1;
    if (!this.stamp("hero", p.x, p.y, 84, p.face < 0)) {
      ctx.fillStyle = "#4a3424";
      ctx.beginPath();
      ctx.arc(p.x, p.y, 16, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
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

  private unlock() {
    if (this.audio) return;
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.audio = new Ctx();
    const rate = this.audio.sampleRate;
    const len = Math.floor(rate * 0.05);
    const buf = this.audio.createBuffer(1, len, rate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const t = i / rate;
      data[i] = (Math.random() * 2 - 1) * Math.exp(-t * 60);
    }
    this.shot = buf;
  }

  private tick() {
    if (!this.audio || !this.shot) return;
    const now = performance.now();
    if (now - this.shotAt < 70) return;
    this.shotAt = now;
    const src = this.audio.createBufferSource();
    src.buffer = this.shot;
    const gain = this.audio.createGain();
    gain.gain.value = 0.18;
    src.connect(gain);
    gain.connect(this.audio.destination);
    src.start();
  }
}
