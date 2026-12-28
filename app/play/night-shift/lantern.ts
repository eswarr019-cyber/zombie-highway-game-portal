export type LanternHud = {
  time: number;
  score: number;
  energy: number;
  maxEnergy: number;
  combo: number;
  orbs: number;
  ready: number;
  mission: string;
  missionPct: number;
  tier: number;
  form: string;
  ember: number;
  oil: number;
  pulseRank: number;
};

export type LanternOffer = { id: string; name: string; detail: string };

export type RunReport = {
  score: number;
  seconds: number;
  orbs: number;
  bestCombo: number;
  burned: number;
  coins: number;
};

type Kind = "shade" | "lunge" | "skitter";
type Orb = { x: number; y: number; kind: "spark" | "surge" | "wick"; life: number };
type Foe = { x: number; y: number; kind: Kind; hp: number; r: number; speed: number; mood: "hunt" | "wind" | "rush"; wind: number; dx: number; dy: number; gait: number; stun: number };
type Mine = { x: number; y: number };
type Floater = { x: number; y: number; text: string; life: number; color: string };
type Mote = { a: number; d: number; s: number };
type FormId = "round" | "spear" | "halo";
type Aspect = "ember" | "oil" | "pulse";

export class LanternGame {
  private ctx: CanvasRenderingContext2D;
  private raf = 0;
  private last = 0;
  private mode: "play" | "pick" | "pause" | "over" = "play";
  private w = 1;
  private h = 1;
  private player = { x: 0, y: 0, aim: -Math.PI / 2, hurt: 0, bob: 0 };
  private wish = { x: 0, y: 0 };
  private flow = { x: 0, y: 0 };
  private aimStick = { x: 0, y: 0 };
  private keys = new Set<string>();
  private energy = 100;
  private maxEnergy = 100;
  private radiusBonus = 0;
  private drainCut = 0;
  private speedBonus = 0;
  private pulseBonus = 0;
  private magnetBonus = 0;
  private camp = { beam: 0, wick: 0, boots: 0, pulse: 0 };
  private workshop = { glass: 0, flask: 0, bell: 0, reservoir: 0 };
  private form: FormId = "round";
  private aspect: Record<Aspect, number> = { ember: 0, oil: 0, pulse: 0 };
  private lastSpent = false;
  private emberT = 0;
  private embers: { x: number; y: number; life: number }[] = [];
  private wards: { x: number; y: number; life: number }[] = [];
  private time = 0;
  private score = 0;
  private combo = 1;
  private bestCombo = 1;
  private comboLeft = 0;
  private orbsGot = 0;
  private burned = 0;
  private boost = 0;
  private ready = 0;
  private ring = 0;
  private ringR = 0;
  private shake = 0;
  private spawnT = 1.2;
  private foeT = 2.4;
  private surgeAt = 30;
  private offerAt = 1;
  private missionStart = 0;
  private orbs: Orb[] = [];
  private foes: Foe[] = [];
  private mines: Mine[] = [];
  private floaters: Floater[] = [];
  private motes: Mote[] = Array.from({ length: 18 }, (_, i) => ({ a: i * 0.7, d: 0.25 + (i % 5) * 0.12, s: 0.35 + (i % 4) * 0.1 }));
  private trail: { x: number; y: number }[] = [];
  private mission = 0;
  private missionN = 0;
  private shade: HTMLCanvasElement | null = null;
  private audio: AudioContext | null = null;
  private bus: GainNode | null = null;
  private readonly onResize = () => this.resize();
  private readonly onKeyDown = (event: KeyboardEvent) => {
    this.keys.add(event.code);
    if (event.code === "Space") {
      event.preventDefault();
      this.pulse();
    }
  };
  private readonly onKeyUp = (event: KeyboardEvent) => this.keys.delete(event.code);

  constructor(
    private canvas: HTMLCanvasElement,
    private hooks: {
      onHud: (hud: LanternHud) => void;
      onOffer: (offers: LanternOffer[]) => void;
      onOver: (report: RunReport) => void;
    },
  ) {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("canvas");
    this.ctx = ctx;
    this.loadCamp();
    this.resize();
    this.seedNear();
    window.addEventListener("resize", this.onResize);
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
    this.push();
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    window.removeEventListener("resize", this.onResize);
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("keyup", this.onKeyUp);
  }

  nudge(x: number, y: number) {
    this.wish.x = x;
    this.wish.y = y;
    this.arm();
  }

  steer(x: number, y: number) {
    this.aimStick.x = x;
    this.aimStick.y = y;
    this.arm();
  }

  aimScreen(x: number, y: number) {
    this.player.aim = Math.atan2(y - this.h / 2, x - this.w / 2);
  }

  pause() {
    if (this.mode === "play") this.mode = "pause";
    this.wish.x = 0;
    this.wish.y = 0;
  }

  resume() {
    if (this.mode === "pause") this.mode = "play";
  }

  choose(id: string) {
    if (this.mode !== "pick") return;
    if (id === "ember" || id === "oil" || id === "pulse") this.aspect[id] = Math.min(3, this.aspect[id] + 1);
    if (id === "boots") this.speedBonus += 18;
    if (id === "magnet") this.magnetBonus += 26;
    if (id === "heart") this.energy = Math.min(this.maxEnergy, this.energy + 35);
    this.mode = "play";
    this.offerAt += 1;
    this.push();
  }

  pulse() {
    if (this.mode !== "play" || this.ready > 0 || this.energy < 14) return;
    this.arm();
    this.energy -= 12;
    this.ready = this.pulseDelay();
    this.ring = 0.42;
    this.ringR = 18;
    const reach = 110 + (this.aspect.pulse >= 1 ? 46 : 0) + this.camp.pulse * 10 + this.pulseBonus;
    for (const foe of this.foes) {
      const dist = Math.hypot(foe.x - this.player.x, foe.y - this.player.y);
      if (dist > reach || dist < 1) continue;
      foe.hp -= 2;
      if (this.aspect.pulse >= 2) foe.stun = 0.7;
      foe.x += ((foe.x - this.player.x) / dist) * 36;
      foe.y += ((foe.y - this.player.y) / dist) * 36;
      if (foe.hp <= 0) this.burn(foe);
    }
    if (this.aspect.pulse >= 3) this.wards.push({ x: this.player.x, y: this.player.y, life: 6 });
    this.tone(180, 90, 0.22, "sawtooth", 0.08);
    this.push();
  }

  private loadCamp() {
    try {
      const camp = JSON.parse(localStorage.getItem("lantern-kit") || "{}") as Partial<typeof this.camp>;
      this.camp = {
        beam: Math.min(5, camp.beam || 0),
        wick: Math.min(5, camp.wick || 0),
        boots: Math.min(5, camp.boots || 0),
        pulse: Math.min(5, camp.pulse || 0),
      };
      const shop = JSON.parse(localStorage.getItem("lantern-workshop") || "{}") as Partial<typeof this.workshop>;
      this.workshop = {
        glass: shop.glass ? 1 : 0,
        flask: shop.flask ? 1 : 0,
        bell: shop.bell ? 1 : 0,
        reservoir: Math.min(3, shop.reservoir || 0),
      };
      const form = localStorage.getItem("lantern-form");
      if (form === "spear" || form === "halo" || form === "round") this.form = form;
      this.aspect.ember = this.workshop.glass;
      this.aspect.oil = this.workshop.flask;
      this.aspect.pulse = this.workshop.bell;
      this.maxEnergy = 100 + this.workshop.reservoir * 18;
      this.energy = this.maxEnergy;
    } catch {
      /* first run */
    }
  }

  private seedNear() {
    for (let i = 0; i < 8; i++) this.spawnOrb(80 + Math.random() * 160);
    for (let i = 0; i < 3; i++) this.spawnMine();
  }

  private frame = (now: number) => {
    const dt = Math.min(0.033, (now - this.last) / 1000);
    this.last = now;
    if (this.mode === "play") this.simulate(dt);
    this.draw();
    this.raf = requestAnimationFrame(this.frame);
  };

  private simulate(dt: number) {
    const p = this.player;
    let x = 0;
    let y = 0;
    if (this.keys.has("KeyA") || this.keys.has("ArrowLeft")) x -= 1;
    if (this.keys.has("KeyD") || this.keys.has("ArrowRight")) x += 1;
    if (this.keys.has("KeyW") || this.keys.has("ArrowUp")) y -= 1;
    if (this.keys.has("KeyS") || this.keys.has("ArrowDown")) y += 1;
    if (!x && !y) {
      x = this.wish.x;
      y = this.wish.y;
    }
    const mag = Math.hypot(x, y);
    if (mag > 1) {
      x /= mag;
      y /= mag;
    }
    const ease = 1 - Math.exp(-dt * 12);
    this.flow.x += (x - this.flow.x) * ease;
    this.flow.y += (y - this.flow.y) * ease;
    const moving = Math.hypot(this.flow.x, this.flow.y);
    const speed = 158 + this.speedBonus + this.camp.boots * 12;
    p.x += this.flow.x * speed * dt;
    p.y += this.flow.y * speed * dt;
    if (moving > 0.15) p.bob += dt * 8;
    if (this.aspect.ember >= 3 && moving > 0.25) {
      this.emberT -= dt;
      if (this.emberT <= 0) {
        this.emberT = 0.28;
        this.embers.push({ x: p.x, y: p.y, life: 1.7 });
      }
    }
    if (Math.hypot(this.aimStick.x, this.aimStick.y) > 0.2) this.player.aim = Math.atan2(this.aimStick.y, this.aimStick.x);
    this.trail.unshift({ x: p.x, y: p.y });
    if (this.trail.length > 10) this.trail.pop();

    let drain = (3.4 + this.time * 0.028) * (1 - this.drainCut) * (1 - this.camp.wick * 0.07);
    if (this.aspect.oil >= 1) drain *= 0.8;
    if (this.form === "halo") drain *= 1.16;
    if (this.form === "spear") drain *= 1.05;
    this.energy -= drain * dt;
    if (this.snuff()) return;
    this.time += dt;
    this.ready = Math.max(0, this.ready - dt);
    this.boost = Math.max(0, this.boost - dt);
    this.comboLeft = Math.max(0, this.comboLeft - dt);
    if (this.comboLeft <= 0) this.combo = 1;
    p.hurt = Math.max(0, p.hurt - dt);
    this.shake = Math.max(0, this.shake - dt * 18);
    this.ring = Math.max(0, this.ring - dt);
    if (this.ring > 0) this.ringR += dt * 420;

    this.spawnT -= dt;
    if (this.spawnT <= 0 && this.orbs.length < 16) {
      this.spawnOrb(190 + Math.random() * 280);
      this.spawnT = Math.max(0.35, 0.85 - this.time / 180);
    }
    this.foeT -= dt;
    if (this.foeT <= 0 && this.foes.length < this.cap()) {
      this.spawnFoe();
      this.foeT = Math.max(0.45, 2.3 - this.time / 70);
    }
    if (this.time > this.surgeAt) {
      this.surgeAt += 28;
      for (let i = 0; i < 3; i++) this.spawnFoe();
      this.floaters.push({ x: p.x, y: p.y - 30, text: "They gather", life: 1.2, color: "#ff5a4a" });
    }
    if (this.mines.length < 8 && Math.random() < dt * 0.25) this.spawnMine();

    const pull = 78 + this.magnetBonus;
    for (const orb of this.orbs) {
      if (orb.life < 0) continue;
      orb.life += dt;
      const dist = Math.hypot(orb.x - p.x, orb.y - p.y);
      const reach = pull + (this.aspect.ember >= 2 && this.inBeam(orb.x, orb.y) ? 80 : 0);
      if (dist < reach) {
        orb.x += ((p.x - orb.x) / dist) * 220 * dt;
        orb.y += ((p.y - orb.y) / dist) * 220 * dt;
      }
      if (dist < 18) this.take(orb);
    }
    this.orbs = this.orbs.filter((orb) => orb.life >= 0);

    for (const foe of this.foes) {
      foe.stun = Math.max(0, foe.stun - dt);
      let tx = p.x;
      let ty = p.y;
      let nearest = Math.hypot(p.x - foe.x, p.y - foe.y);
      for (const ward of this.wards) {
        const away = Math.hypot(ward.x - foe.x, ward.y - foe.y);
        if (away < nearest && away < 230) {
          nearest = away;
          tx = ward.x;
          ty = ward.y;
        }
      }
      const dx = tx - foe.x;
      const dy = ty - foe.y;
      const dist = Math.hypot(dx, dy) || 1;
      const touch = Math.hypot(p.x - foe.x, p.y - foe.y);
      foe.gait += dt * (foe.kind === "skitter" ? 7 : 3);
      if (foe.stun > 0) {
        /* frozen by the pulse */
      } else if (foe.mood === "rush") {
        foe.wind -= dt;
        foe.x += foe.dx * foe.speed * 2.6 * dt;
        foe.y += foe.dy * foe.speed * 2.6 * dt;
        if (foe.wind <= 0) foe.mood = "hunt";
      } else if (foe.mood === "wind") {
        foe.wind -= dt;
        if (foe.wind <= 0) {
          foe.mood = "rush";
          foe.wind = 0.28;
          foe.dx = dx / dist;
          foe.dy = dy / dist;
        }
      } else if (foe.kind === "skitter") {
        const side = Math.sin(foe.gait);
        foe.x += ((dx / dist) * 0.35 - (dy / dist) * side) * foe.speed * dt;
        foe.y += ((dy / dist) * 0.35 + (dx / dist) * side) * foe.speed * dt;
      } else {
        foe.x += (dx / dist) * foe.speed * dt;
        foe.y += (dy / dist) * foe.speed * dt;
        if (foe.kind === "lunge" && dist < 120) {
          foe.mood = "wind";
          foe.wind = 0.38;
        }
      }
      if (touch < foe.r + 12 && p.hurt <= 0) {
        this.energy -= foe.kind === "lunge" && foe.mood === "rush" ? 22 : 14;
        this.combo = 1;
        p.hurt = 0.55;
        this.shake = 7;
        this.tone(90, 50, 0.16, "square", 0.07);
        if (this.snuff()) return;
      }
    }
    this.foes = this.foes.filter((foe) => foe.hp > 0 && Math.hypot(foe.x - p.x, foe.y - p.y) < 900);
    for (const mine of this.mines) {
      if (Math.hypot(mine.x - p.x, mine.y - p.y) < 16 && p.hurt <= 0) {
        this.energy -= 16;
        p.hurt = 0.4;
        this.shake = 5;
        mine.x = 99999;
        this.tone(70, 40, 0.12, "square", 0.06);
        if (this.snuff()) return;
      }
    }
    this.mines = this.mines.filter((mine) => Math.hypot(mine.x - p.x, mine.y - p.y) < 800);
    for (const ember of this.embers) ember.life -= dt;
    this.embers = this.embers.filter((ember) => ember.life > 0).slice(-16);
    for (const ward of this.wards) ward.life -= dt;
    this.wards = this.wards.filter((ward) => ward.life > 0).slice(-4);
    for (const floater of this.floaters) {
      floater.y -= dt * 18;
      floater.life -= dt;
    }
    this.floaters = this.floaters.filter((floater) => floater.life > 0);
    this.missionTick();
    if (Math.floor(this.time / 40) >= this.offerAt && this.mode === "play") {
      this.mode = "pick";
      this.hooks.onOffer(this.rollOffers());
    }
    this.push();
  }

  private missionTick() {
    const mission = this.mission % 3;
    if (mission === 2) {
      if (this.time - this.missionStart >= 40) this.complete();
      return;
    }
    if (this.missionN >= (mission === 0 ? 12 : 4)) this.complete();
  }

  private complete() {
    this.score += 220;
    this.energy = Math.min(this.maxEnergy, this.energy + 22);
    this.mission += 1;
    this.missionN = 0;
    this.missionStart = this.time;
    this.floaters.push({ x: this.player.x, y: this.player.y - 24, text: "Mission kept", life: 1.1, color: "#f6b24a" });
    this.tone(520, 780, 0.12, "sine", 0.06);
  }

  private take(orb: Orb) {
    orb.life = -2;
    this.orbsGot += 1;
    this.combo = Math.min(8, this.combo + 1);
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    this.comboLeft = 2.6;
    const mul = (this.boost > 0 ? 2 : 1) * this.combo;
    if (orb.kind === "surge") {
      this.boost = 8;
      this.score += 30 * mul;
      this.floaters.push({ x: orb.x, y: orb.y, text: "x2", life: 0.8, color: "#7ec8ff" });
    } else if (orb.kind === "wick") {
      this.energy = Math.min(this.maxEnergy, this.energy + 28);
      this.score += 16 * mul;
      this.floaters.push({ x: orb.x, y: orb.y, text: "+oil", life: 0.8, color: "#f6b24a" });
    } else {
      this.energy = Math.min(this.maxEnergy, this.energy + 9);
      this.score += 10 * mul;
    }
    if (this.aspect.ember >= 2 && this.inBeam(orb.x, orb.y)) {
      this.energy = Math.min(this.maxEnergy, this.energy + 5);
      this.score += 8;
    }
    if (this.mission % 3 === 0) this.missionN += 1;
    this.tone(orb.kind === "surge" ? 880 : 640, orb.kind === "surge" ? 1200 : 920, 0.07, "sine", 0.05);
  }

  private burn(foe: Foe) {
    foe.hp = 0;
    this.burned += 1;
    this.score += 25 * this.combo;
    if (this.mission % 3 === 1) this.missionN += 1;
    this.floaters.push({ x: foe.x, y: foe.y, text: "burned", life: 0.7, color: "#ffd0c8" });
    if (this.aspect.oil >= 2) this.energy = Math.min(this.maxEnergy, this.energy + 8);
  }

  private spawnOrb(reach: number) {
    const ang = Math.random() * Math.PI * 2;
    const roll = Math.random();
    this.orbs.push({
      x: this.player.x + Math.cos(ang) * reach,
      y: this.player.y + Math.sin(ang) * reach,
      kind: roll > 0.93 ? "surge" : roll > 0.84 ? "wick" : "spark",
      life: 0,
    });
  }

  private spawnFoe() {
    const ang = Math.random() * Math.PI * 2;
    const reach = 280 + Math.random() * 160;
    const roll = Math.random();
    const kind: Kind = roll > 0.72 ? "lunge" : roll > 0.4 ? "skitter" : "shade";
    this.foes.push({
      x: this.player.x + Math.cos(ang) * reach,
      y: this.player.y + Math.sin(ang) * reach,
      kind,
      hp: kind === "lunge" ? 3 : 2,
      r: kind === "skitter" ? 10 : 14,
      speed: (kind === "skitter" ? 78 : kind === "shade" ? 54 : 46) + this.time * 0.35,
      mood: "hunt",
      wind: 0,
      dx: 0,
      dy: 0,
      gait: Math.random() * 6,
      stun: 0,
    });
  }

  private spawnMine() {
    const ang = Math.random() * Math.PI * 2;
    const reach = 140 + Math.random() * 260;
    this.mines.push({ x: this.player.x + Math.cos(ang) * reach, y: this.player.y + Math.sin(ang) * reach });
  }

  private cap() {
    return Math.min(16, 6 + Math.floor(this.time / 18));
  }

  private finish() {
    this.mode = "over";
    this.energy = 0;
    const coins = Math.floor(this.score / 25);
    const purse = Number(localStorage.getItem("lantern-purse") || 0) + coins;
    localStorage.setItem("lantern-purse", String(purse));
    this.tone(140, 50, 0.35, "sawtooth", 0.08);
    this.hooks.onOver({
      score: Math.floor(this.score),
      seconds: Math.floor(this.time),
      orbs: this.orbsGot,
      bestCombo: this.bestCombo,
      burned: this.burned,
      coins,
    });
    this.push();
  }

  private push() {
    const mission = this.mission % 3;
    const need = mission === 0 ? 12 : mission === 1 ? 4 : 40;
    const have = mission === 2 ? Math.min(need, this.time - this.missionStart) : this.missionN;
    this.hooks.onHud({
      time: this.time,
      score: Math.floor(this.score),
      energy: Math.max(0, this.energy),
      maxEnergy: this.maxEnergy,
      combo: this.combo,
      orbs: this.orbsGot,
      ready: this.ready <= 0 ? 1 : 1 - this.ready / this.pulseDelay(),
      mission: mission === 0 ? "Gather sparks" : mission === 1 ? "Burn the red" : "Hold the night",
      missionPct: Math.max(0, Math.min(1, have / need)),
      tier: 1 + Math.floor(this.time / 30),
      form: this.form === "spear" ? "Spear" : this.form === "halo" ? "Halo" : "Round",
      ember: this.aspect.ember,
      oil: this.aspect.oil,
      pulseRank: this.aspect.pulse,
    });
  }

  private pulseDelay() {
    let cd = Math.max(1.45, 4.1 - this.camp.pulse * 0.35 - this.aspect.pulse * 0.12);
    if (this.form === "halo") cd *= 0.72;
    return cd;
  }

  private snuff() {
    if (this.energy > 0) return false;
    if (this.aspect.oil >= 3 && !this.lastSpent) {
      this.lastSpent = true;
      this.energy = Math.min(this.maxEnergy, 46);
      this.shake = 9;
      this.ring = 0.5;
      this.ringR = 24;
      for (const foe of this.foes) {
        const dist = Math.hypot(foe.x - this.player.x, foe.y - this.player.y) || 1;
        foe.x += ((foe.x - this.player.x) / dist) * 54;
        foe.y += ((foe.y - this.player.y) / dist) * 54;
        foe.stun = 0.85;
      }
      this.floaters.push({ x: this.player.x, y: this.player.y - 28, text: "Last wick", life: 1.2, color: "#fff1c2" });
      this.tone(220, 90, 0.28, "sawtooth", 0.08);
      return false;
    }
    this.finish();
    return true;
  }

  private inBeam(x: number, y: number) {
    if (this.form === "halo") return false;
    const ang = Math.atan2(y - this.player.y, x - this.player.x);
    let gap = ang - this.player.aim;
    while (gap > Math.PI) gap -= Math.PI * 2;
    while (gap < -Math.PI) gap += Math.PI * 2;
    const half = this.form === "spear" ? 0.16 : 0.28;
    return Math.hypot(x - this.player.x, y - this.player.y) < this.lightRadius() * (this.form === "spear" ? 2 : 1.25) && Math.abs(gap) < half;
  }

  private rollOffers(): LanternOffer[] {
    const steps: Record<Aspect, [string, string][]> = {
      ember: [
        ["Wider glass", "The circle of light grows"],
        ["Lens", "Sparks inside the beam feed you more"],
        ["Ember trail", "Your steps leave light on the ground"],
      ],
      oil: [
        ["Slow wick", "The flame burns slower"],
        ["Siphon", "Burning a creature gives oil back"],
        ["Last wick", "The first time the flame dies, it flares back"],
      ],
      pulse: [
        ["Long ring", "The pulse reaches further"],
        ["Stun glass", "The pulse freezes them"],
        ["Ward", "The pulse plants a light they walk toward"],
      ],
    };
    const cards: LanternOffer[] = [];
    (["ember", "oil", "pulse"] as Aspect[]).forEach((aspect) => {
      const rank = this.aspect[aspect];
      if (rank >= 3) return;
      const [name, detail] = steps[aspect][rank];
      cards.push({ id: aspect, name: `${name} · ${rank + 1}`, detail });
    });
    cards.push(
      { id: "heart", name: "Spare oil", detail: "A rush of flame right now" },
      { id: "boots", name: "Lighter step", detail: "Cross the dark faster" },
      { id: "magnet", name: "Hungry light", detail: "Sparks pull in from further" },
    );
    return cards.sort(() => Math.random() - 0.5).slice(0, 3);
  }

  private lightRadius() {
    const fuel = 0.55 + (this.energy / this.maxEnergy) * 0.45;
    const form = this.form === "spear" ? 0.74 : this.form === "halo" ? 1.26 : 1;
    const ember = this.aspect.ember >= 1 ? 34 : 0;
    return Math.max(72, (132 + ember + this.radiusBonus + this.camp.beam * 16) * fuel * form);
  }

  private resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = this.canvas.clientWidth;
    this.h = this.canvas.clientHeight;
    this.canvas.width = Math.max(1, Math.floor(this.w * dpr));
    this.canvas.height = Math.max(1, Math.floor(this.h * dpr));
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  private sx(x: number) {
    return this.w / 2 + (x - this.player.x);
  }

  private sy(y: number) {
    return this.h / 2 + (y - this.player.y);
  }

  private draw() {
    const ctx = this.ctx;
    const jx = (Math.random() - 0.5) * this.shake;
    const jy = (Math.random() - 0.5) * this.shake;
    ctx.setTransform(this.canvas.width / this.w, 0, 0, this.canvas.height / this.h, jx, jy);
    ctx.fillStyle = "#070b14";
    ctx.fillRect(-20, -20, this.w + 40, this.h + 40);
    this.drawWorld();
    this.darkness();
    this.drawHints();
    this.drawPlayer();
    this.drawRing();
    for (const floater of this.floaters) {
      ctx.globalAlpha = Math.max(0, floater.life);
      ctx.fillStyle = floater.color;
      ctx.font = "700 14px Outfit, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(floater.text, this.sx(floater.x), this.sy(floater.y));
      ctx.globalAlpha = 1;
    }
  }

  private drawWorld() {
    const ctx = this.ctx;
    const cell = 160;
    const x0 = Math.floor((this.player.x - this.w) / cell);
    const y0 = Math.floor((this.player.y - this.h) / cell);
    const x1 = Math.floor((this.player.x + this.w) / cell);
    const y1 = Math.floor((this.player.y + this.h) / cell);
    for (let iy = y0; iy <= y1; iy++) {
      for (let ix = x0; ix <= x1; ix++) {
        const n = this.hash(ix, iy);
        if (n < 0.72) continue;
        const x = this.sx(ix * cell + this.hash(ix + 3, iy) * 80);
        const y = this.sy(iy * cell + this.hash(ix, iy + 4) * 80);
        ctx.fillStyle = n > 0.88 ? "#1a2433" : "#121a22";
        ctx.beginPath();
        ctx.ellipse(x, y, 10 + n * 16, 6 + n * 8, n * 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    for (const mine of this.mines) {
      ctx.fillStyle = "#6a1a22";
      ctx.beginPath();
      ctx.arc(this.sx(mine.x), this.sy(mine.y), 7, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const orb of this.orbs) {
      const x = this.sx(orb.x);
      const y = this.sy(orb.y);
      const pulse = 5 + Math.sin(orb.life * 5) * 1.5;
      const color = orb.kind === "surge" ? "#7ec8ff" : orb.kind === "wick" ? "#ffe08a" : "#ffd15a";
      const glow = ctx.createRadialGradient(x, y, 1, x, y, 16);
      glow.addColorStop(0, color);
      glow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff6d0";
      ctx.beginPath();
      ctx.arc(x, y, pulse * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const foe of this.foes) {
      const x = this.sx(foe.x);
      const y = this.sy(foe.y + Math.sin(foe.gait) * 2);
      const hot = foe.mood === "wind" ? 1 : 0.75;
      const glow = ctx.createRadialGradient(x, y, 2, x, y, foe.r * 2.4);
      glow.addColorStop(0, `rgba(255,60,48,${hot})`);
      glow.addColorStop(1, "rgba(255,0,0,0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, foe.r * 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = foe.kind === "skitter" ? "#ff7a6a" : "#e23b32";
      ctx.beginPath();
      ctx.arc(x, y, foe.r * (0.7 + Math.sin(foe.gait) * 0.06), 0, Math.PI * 2);
      ctx.fill();
      if (foe.mood === "wind") {
        ctx.fillStyle = "#fff";
        ctx.fillRect(x - 5, y - 2, 3, 2);
        ctx.fillRect(x + 2, y - 2, 3, 2);
      }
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
    g.clearRect(0, 0, this.w, this.h);
    g.fillStyle = "rgba(2,4,10,0.94)";
    g.fillRect(0, 0, this.w, this.h);
    g.globalCompositeOperation = "destination-out";
    const radius = this.lightRadius();
    const hx = this.w / 2;
    const hy = this.h / 2;
    const pool = g.createRadialGradient(hx, hy, radius * 0.2, hx, hy, radius);
    pool.addColorStop(0, "rgba(0,0,0,1)");
    pool.addColorStop(0.62, "rgba(0,0,0,0.55)");
    pool.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = pool;
    g.beginPath();
    g.arc(hx, hy, radius, 0, Math.PI * 2);
    g.fill();
    if (this.form !== "halo") {
      g.save();
      g.translate(hx, hy);
      g.rotate(this.player.aim);
      const reach = radius * (this.form === "spear" ? 2.05 : 1.28);
      const spread = this.form === "spear" ? 0.07 : 0.16;
      const beam = g.createLinearGradient(0, 0, reach, 0);
      beam.addColorStop(0, "rgba(0,0,0,0.9)");
      beam.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = beam;
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(reach, -reach * spread);
      g.lineTo(reach, reach * spread);
      g.closePath();
      g.fill();
      g.restore();
    }
    const hole = (x: number, y: number, r: number) => {
      if (r < 6) return;
      const px = this.sx(x);
      const py = this.sy(y);
      const grad = g.createRadialGradient(px, py, 4, px, py, r);
      grad.addColorStop(0, "rgba(0,0,0,1)");
      grad.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = grad;
      g.beginPath();
      g.arc(px, py, r, 0, Math.PI * 2);
      g.fill();
    };
    for (const ember of this.embers) hole(ember.x, ember.y, 40 * Math.max(0.25, ember.life));
    for (const ward of this.wards) hole(ward.x, ward.y, 76);
    this.ctx.drawImage(this.shade, 0, 0, this.w, this.h);
    const warm = this.ctx.createRadialGradient(hx, hy, 10, hx, hy, radius);
    warm.addColorStop(0, "rgba(255,196,90,0.16)");
    warm.addColorStop(1, "rgba(255,196,90,0)");
    this.ctx.fillStyle = warm;
    this.ctx.beginPath();
    this.ctx.arc(hx, hy, radius, 0, Math.PI * 2);
    this.ctx.fill();
  }

  private drawHints() {
    const ctx = this.ctx;
    const radius = this.lightRadius();
    for (const orb of this.orbs) {
      const dist = Math.hypot(orb.x - this.player.x, orb.y - this.player.y);
      if (dist < radius * 0.82 || dist > radius * 1.7) continue;
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = orb.kind === "surge" ? "#7ec8ff" : "#ffd15a";
      ctx.beginPath();
      ctx.arc(this.sx(orb.x), this.sy(orb.y), 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    for (const foe of this.foes) {
      const ex = this.sx(foe.x);
      const ey = this.sy(foe.y);
      const dist = Math.hypot(foe.x - this.player.x, foe.y - this.player.y);
      if (dist < radius) continue;
      if (ex < -10 || ey < -10 || ex > this.w + 10 || ey > this.h + 10) {
        const ang = Math.atan2(foe.y - this.player.y, foe.x - this.player.x);
        ctx.fillStyle = foe.mood === "wind" ? "#ffd0a8" : "#ff4d3a";
        ctx.beginPath();
        ctx.arc(this.w / 2 + Math.cos(ang) * Math.min(this.w, this.h) * 0.42, this.h / 2 + Math.sin(ang) * Math.min(this.w, this.h) * 0.36, 3.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (dist < radius * 1.45) {
        ctx.globalAlpha = 0.45;
        ctx.fillStyle = "#ff3b30";
        ctx.beginPath();
        ctx.arc(ex, ey, 2.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
  }

  private drawPlayer() {
    const ctx = this.ctx;
    const hx = this.w / 2;
    const hy = this.h / 2;
    ctx.globalAlpha = 0.35;
    for (let i = 0; i < this.trail.length; i++) {
      ctx.fillStyle = "#f6b24a";
      ctx.beginPath();
      ctx.arc(this.sx(this.trail[i].x), this.sy(this.trail[i].y), 3 - i * 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    const bob = Math.sin(this.player.bob) * 2;
    ctx.save();
    ctx.translate(hx, hy + bob);
    ctx.rotate(this.player.aim);
    ctx.fillStyle = this.player.hurt > 0 ? "#ffd0c8" : "#243044";
    ctx.beginPath();
    ctx.ellipse(-2, 0, 11, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f4efe6";
    ctx.beginPath();
    ctx.arc(4, -2, 5, 0, Math.PI * 2);
    ctx.fill();
    const glow = ctx.createRadialGradient(16, 0, 1, 16, 0, 20);
    glow.addColorStop(0, "#fff4c8");
    glow.addColorStop(0.4, "rgba(255,196,80,0.9)");
    glow.addColorStop(1, "rgba(255,160,40,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(16, 0, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    for (const mote of this.motes) {
      mote.a += mote.s * 0.01;
      const radius = this.lightRadius() * mote.d;
      ctx.fillStyle = "rgba(255,220,160,0.45)";
      ctx.fillRect(hx + Math.cos(mote.a + this.time) * radius, hy + Math.sin(mote.a * 1.3 + this.time) * radius * 0.6, 1.5, 1.5);
    }
  }

  private drawRing() {
    if (this.ring <= 0 || this.ringR < 1) return;
    const ctx = this.ctx;
    ctx.strokeStyle = `rgba(255,214,140,${this.ring * 2})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(this.w / 2, this.h / 2, this.ringR, 0, Math.PI * 2);
    ctx.stroke();
  }

  private hash(x: number, y: number) {
    const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return n - Math.floor(n);
  }

  private arm() {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    if (!this.audio) this.audio = new Ctx();
    if (this.audio.state === "suspended") void this.audio.resume();
  }

  private tone(from: number, to: number, dur: number, type: OscillatorType, gain: number) {
    this.arm();
    const ctx = this.audio;
    if (!ctx) return;
    if (!this.bus) {
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -12;
      comp.ratio.value = 3;
      this.bus = ctx.createGain();
      this.bus.gain.value = 0.8;
      this.bus.connect(comp);
      comp.connect(ctx.destination);
    }
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    const now = ctx.currentTime;
    osc.type = type;
    osc.frequency.setValueAtTime(from, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, to), now + dur);
    amp.gain.setValueAtTime(gain, now);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(amp);
    amp.connect(this.bus);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }
}
