export type GunId = "pistol" | "revolver" | "shotgun" | "carbine" | "rifle" | "lever" | "smg";

export type NightHud = {
  time: number;
  hp: number;
  maxHp: number;
  xp: number;
  xpNeed: number;
  level: number;
  kills: number;
  score: number;
  gun: GunId;
  gunName: string;
  trigger: "semi" | "auto";
  place: string;
  ammo: number;
  mag: number;
  reloading: boolean;
  phase: string;
  coins: number;
  battery: number;
  wide: boolean;
  lamp: boolean;
  kits: number;
  flares: number;
  wires: number;
  muted: boolean;
};

export type ShiftReport = {
  score: number;
  kills: number;
  seconds: number;
  wolves: number;
  bats: number;
  boars: number;
  accuracy: number;
  streak: number;
  closeCalls: number;
  contract: string;
};

export type GunCard = { id: GunId; name: string; price: number; owned: boolean; trigger: "semi" | "auto"; detail: string };
export type GroundCard = { id: PlaceId | "wander"; name: string };

export type Offer = { id: string; name: string; detail: string };

type Kind = "wolf" | "bat" | "boar";
type SpriteName = "hero" | "hero-step" | "hero-shot" | "hero-shot-step" | "hero-revolver" | "hero-rifle" | "hero-smg" | "wolf" | "wolf-b" | "bat" | "bat-b" | "boar" | "boar-b";
type Enemy = { x: number; y: number; r: number; hp: number; speed: number; tint: string; elite: boolean; kind: Kind; gait: number; vx: number; vy: number; mood: "walk" | "wind" | "rush"; wind: number; rush: number; dx: number; dy: number; flash: number };
type Cache = { x: number; y: number; life: number };
type Bullet = { x: number; y: number; vx: number; vy: number; life: number; dmg: number; r: number; color: string };
type Gem = { x: number; y: number; v: number };
type Coin = { x: number; y: number; n: number };
type PlaceId = "jungle" | "ruins" | "marsh" | "ridge" | "cave" | "snow" | "village" | "shore";

const GUNS: {
  id: GunId;
  name: string;
  trigger: "semi" | "auto";
  delay: number;
  pellets: number;
  spread: number;
  speed: number;
  life: number;
  damage: number;
  volume: number;
  flash: number;
  color: string;
  radius: number;
  look: SpriteName;
  mag: number;
  price: number;
  detail: string;
}[] = [
  { id: "pistol", name: "Pistol", trigger: "semi", delay: 0.18, pellets: 1, spread: 0.012, speed: 760, life: 0.4, damage: 3, volume: 0.55, flash: 6, color: "#ffe7a8", radius: 2.2, look: "hero", mag: 12, price: 0, detail: "Free. One accurate round." },
  { id: "revolver", name: "Revolver", trigger: "semi", delay: 0.48, pellets: 1, spread: 0.02, speed: 640, life: 0.46, damage: 8, volume: 0.7, flash: 9, color: "#ffd27a", radius: 3.1, look: "hero-revolver", mag: 6, price: 40, detail: "Heavy single. Slow to reload." },
  { id: "shotgun", name: "Shotgun", trigger: "semi", delay: 0.9, pellets: 7, spread: 0.12, speed: 470, life: 0.26, damage: 2, volume: 0.78, flash: 13, color: "#ffe08a", radius: 2.4, look: "hero-shot", mag: 5, price: 70, detail: "Wide blast. Short range." },
  { id: "carbine", name: "Carbine", trigger: "semi", delay: 0.28, pellets: 1, spread: 0.01, speed: 900, life: 0.5, damage: 5, volume: 0.6, flash: 5, color: "#fff3c4", radius: 2, look: "hero-rifle", mag: 10, price: 90, detail: "Faster than the rifle, lighter hit." },
  { id: "rifle", name: "Rifle", trigger: "semi", delay: 0.62, pellets: 1, spread: 0.004, speed: 1100, life: 0.72, damage: 9, volume: 0.66, flash: 5, color: "#fff6cf", radius: 1.8, look: "hero-rifle", mag: 5, price: 130, detail: "One tight round that travels far." },
  { id: "lever", name: "Lever gun", trigger: "semi", delay: 0.72, pellets: 1, spread: 0.016, speed: 680, life: 0.5, damage: 11, volume: 0.72, flash: 8, color: "#ffcf86", radius: 2.8, look: "hero-revolver", mag: 4, price: 110, detail: "A hard lever round. Four in the tube." },
  { id: "smg", name: "SMG", trigger: "auto", delay: 0.08, pellets: 1, spread: 0.05, speed: 700, life: 0.32, damage: 2, volume: 0.42, flash: 5, color: "#ffe1a0", radius: 2, look: "hero-smg", mag: 30, price: 170, detail: "Hold to spray. The only automatic." },
];

const PLACES: { id: PlaceId; name: string; wash: string; sky: string }[] = [
  { id: "jungle", name: "Black Jungle", wash: "rgba(8,18,10,0.34)", sky: "#101a12" },
  { id: "ruins", name: "Stone Ruin", wash: "rgba(10,14,24,0.42)", sky: "#12151c" },
  { id: "marsh", name: "Reed Marsh", wash: "rgba(4,18,16,0.4)", sky: "#0c1614" },
  { id: "ridge", name: "Dust Ridge", wash: "rgba(24,14,8,0.36)", sky: "#1a120c" },
  { id: "cave", name: "Wet Cave", wash: "rgba(6,8,12,0.45)", sky: "#0c1014" },
  { id: "snow", name: "Snow Line", wash: "rgba(8,14,22,0.28)", sky: "#121820" },
  { id: "village", name: "Dead Village", wash: "rgba(18,12,8,0.36)", sky: "#16110e" },
  { id: "shore", name: "Black Shore", wash: "rgba(4,10,16,0.4)", sky: "#0c1418" },
];

const OFFERS: Offer[] = [
  { id: "dmg", name: "Harder rounds", detail: "Each shot hits harder" },
  { id: "rate", name: "Faster trigger", detail: "Both guns fire quicker" },
  { id: "speed", name: "Lighter boots", detail: "Move further between bites" },
  { id: "coat", name: "Thicker coat", detail: "More life, and a heal" },
  { id: "reach", name: "Longer beam", detail: "See further and pull sparks from further" },
  { id: "fan", name: "Extra barrel", detail: "The shotgun throws one more pellet" },
  { id: "pockets", name: "Fresh belt", detail: "Every gun gets half a magazine back" },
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
  private props: Partial<Record<"ground" | PlaceId | "tree" | "fern" | "vine", HTMLImageElement>> = {};
  private gun: GunId = "pistol";
  private rateMul = 1;
  private flash = 0;
  private firing = false;
  private shotQueued = false;
  private spray = 0;
  private reload = 0;
  private mag: Record<GunId, number> = { pistol: 12, revolver: 6, shotgun: 5, carbine: 10, rifle: 5, lever: 4, smg: 30 };
  private owned = new Set<GunId>(["pistol"]);
  private purse = 0;
  private coins: Coin[] = [];
  private vacuum = 0;
  private chosen: PlaceId | null = null;
  private battery = 1;
  private wide = false;
  private lampOn = true;
  private noise = 0;
  private shake = 0;
  private hold = 0;
  private kits = 1;
  private flareN = 1;
  private wireN = 1;
  private flares: { x: number; y: number; life: number }[] = [];
  private wires: { x: number; y: number; life: number }[] = [];
  private shells: { x: number; y: number; vx: number; vy: number; life: number }[] = [];
  private shotsFired = 0;
  private shotsHit = 0;
  private byKind = { wolf: 0, bat: 0, boar: 0 };
  private closeCalls = 0;
  private streak = 0;
  private bestStreak = 0;
  private contract: "clear" | "fog" | "scarce" | "double" = "clear";
  private upgrades = { reload: 0, beam: 0, boots: 0, traps: 0 };
  private muted = false;
  private stepAt = 0;
  private audio: AudioContext | null = null;
  private caches: Cache[] = [];
  private cacheT = 10;
  private lastPhase = "Quiet";
  private wish = { x: 0, y: 0 };
  private flow = { x: 0, y: 0 };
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
      onOver: (result: ShiftReport) => void;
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
    this.loadSave();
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
    this.wish.x = 0;
    this.wish.y = 0;
  }

  resume() {
    if (this.mode === "pause") this.mode = "play";
  }

  setGun(gun: GunId) {
    this.arm();
    this.gun = gun;
    this.fireT = 0.05;
    this.shotQueued = false;
    this.reload = 0;
    this.push();
  }

  setFiring(on: boolean) {
    if (on) this.arm();
    const next = on && this.mode === "play";
    if (next && !this.firing) this.shotQueued = true;
    this.firing = next;
  }

  private gunSpec() {
    return GUNS.find((gun) => gun.id === this.gun) ?? GUNS[0];
  }

  nudge(x: number, y: number) {
    this.arm();
    const mag = Math.hypot(x, y);
    if (mag < 0.16) {
      this.wish.x = 0;
      this.wish.y = 0;
      return;
    }
    const used = Math.min(1, mag);
    this.wish.x = (x / mag) * used;
    this.wish.y = (y / mag) * used;
  }

  toggleGun() {
    const owned = GUNS.filter((gun) => this.owned.has(gun.id));
    const index = owned.findIndex((gun) => gun.id === this.gun);
    this.setGun(owned[(index + 1) % owned.length].id);
  }

  catalog(): GunCard[] {
    return GUNS.map((gun) => ({
      id: gun.id,
      name: gun.name,
      price: gun.price,
      owned: this.owned.has(gun.id),
      trigger: gun.trigger,
      detail: gun.detail,
    }));
  }

  buy(id: GunId) {
    const gun = GUNS.find((item) => item.id === id);
    if (!gun) return false;
    if (this.owned.has(id)) {
      this.setGun(id);
      return true;
    }
    if (this.purse < gun.price) return false;
    this.purse -= gun.price;
    this.owned.add(id);
    this.mag[id] = gun.mag;
    this.savePurse();
    this.setGun(id);
    return true;
  }

  grounds(): GroundCard[] {
    return [{ id: "wander", name: "Keep walking" }, ...PLACES.map((place) => ({ id: place.id, name: place.name }))];
  }

  setGround(id: PlaceId | "wander") {
    this.chosen = id === "wander" ? null : id;
    this.push();
  }

  collect() {
    this.arm();
    this.vacuum = 0.6;
    const p = this.player;
    for (const coin of this.coins) {
      if (Math.hypot(p.x - coin.x, p.y - coin.y) < 110) {
        this.purse += coin.n;
        coin.n = 0;
      }
    }
    this.coins = this.coins.filter((coin) => coin.n > 0);
    for (const gem of this.gems) {
      if (Math.hypot(p.x - gem.x, p.y - gem.y) < 110) {
        this.xp += 1;
        gem.v = 0;
      }
    }
    for (const cache of this.caches) {
      if (Math.hypot(p.x - cache.x, p.y - cache.y) < 140) {
        cache.life = 0;
        for (const gun of GUNS) this.mag[gun.id] = gun.mag;
        this.reload = 0;
        p.hp = Math.min(p.maxHp, p.hp + 14);
      }
    }
    this.caches = this.caches.filter((cache) => cache.life > 0);
    this.savePurse();
    this.push();
  }

  toggleLamp() {
    this.lampOn = !this.lampOn;
    this.push();
  }

  toggleBeam() {
    this.wide = !this.wide;
    this.push();
  }

  toggleMute() {
    this.muted = !this.muted;
    localStorage.setItem("lantern-mute", this.muted ? "1" : "0");
    this.push();
  }

  useKit() {
    if (this.kits <= 0 || this.player.hp >= this.player.maxHp || this.mode !== "play") return;
    this.kits -= 1;
    this.player.hp = Math.min(this.player.maxHp, this.player.hp + 36);
    this.blip(520, 0.12, "sine", 0.06);
    this.push();
  }

  useFlare() {
    if (this.flareN <= 0 || this.mode !== "play") return;
    this.flareN -= 1;
    const p = this.player;
    this.flares.push({ x: p.x + Math.cos(p.aim) * 150, y: p.y + Math.sin(p.aim) * 150, life: 7 });
    this.blip(740, 0.08, "triangle", 0.05);
    this.push();
  }

  useWire() {
    if (this.wireN <= 0 || this.mode !== "play") return;
    this.wireN -= 1;
    this.wires.push({ x: this.player.x, y: this.player.y + 16, life: 16 });
    this.blip(220, 0.06, "square", 0.04);
    this.push();
  }

  camp() {
    return { ...this.upgrades, coins: this.purse };
  }

  buyCamp(id: "reload" | "beam" | "boots" | "traps") {
    const cost = id === "reload" ? 50 : id === "traps" ? 60 : 80;
    if (this.upgrades[id] >= 3 || this.purse < cost) return false;
    this.purse -= cost;
    this.upgrades[id] += 1;
    if (id === "traps") {
      this.wireN += 1;
      this.flareN += 1;
    }
    localStorage.setItem("lantern-camp", JSON.stringify(this.upgrades));
    this.savePurse();
    this.push();
    return true;
  }

  private loadSave() {
    try {
      const raw = JSON.parse(localStorage.getItem("lantern-owned") || "[]") as GunId[];
      this.owned = new Set<GunId>(["pistol", ...raw.filter((id) => GUNS.some((gun) => gun.id === id))]);
      this.purse = Math.max(0, Number(localStorage.getItem("lantern-purse") || 0));
      const camp = JSON.parse(localStorage.getItem("lantern-camp") || "{}") as Partial<typeof this.upgrades>;
      this.upgrades = {
        reload: Math.min(3, camp.reload || 0),
        beam: Math.min(3, camp.beam || 0),
        boots: Math.min(3, camp.boots || 0),
        traps: Math.min(3, camp.traps || 0),
      };
      const contract = localStorage.getItem("lantern-contract");
      if (contract === "fog" || contract === "scarce" || contract === "double" || contract === "clear") this.contract = contract;
      this.muted = localStorage.getItem("lantern-mute") === "1";
      this.flareN += this.upgrades.traps;
      this.wireN += this.upgrades.traps;
      if (this.contract === "scarce") {
        (Object.keys(this.mag) as GunId[]).forEach((id) => {
          this.mag[id] = Math.max(1, Math.ceil(this.mag[id] / 2));
        });
      }
    } catch {
      this.owned = new Set(["pistol"]);
    }
  }

  private savePurse() {
    localStorage.setItem("lantern-owned", JSON.stringify([...this.owned].filter((id) => id !== "pistol")));
    localStorage.setItem("lantern-purse", String(this.purse));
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
    if (id === "pockets") {
      for (const gun of GUNS) this.mag[gun.id] = Math.min(gun.mag, this.mag[gun.id] + Math.ceil(gun.mag / 2));
      this.reload = 0;
    }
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
    const picked = ["Digit1", "Digit2", "Digit3", "Digit4", "Digit5"].indexOf(event.code);
    if (picked >= 0) this.setGun(GUNS[picked].id);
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
    event.preventDefault();
  };

  private onMove = () => undefined;

  private onUp = () => undefined;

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
    if (this.hold > 0) {
      this.hold -= dt;
      this.shake = Math.max(0, this.shake - dt * 18);
      return;
    }
    const p = this.player;
    let tx = 0;
    let ty = 0;
    if (this.keys.has("KeyA") || this.keys.has("ArrowLeft")) tx -= 1;
    if (this.keys.has("KeyD") || this.keys.has("ArrowRight")) tx += 1;
    if (this.keys.has("KeyW") || this.keys.has("ArrowUp")) ty -= 1;
    if (this.keys.has("KeyS") || this.keys.has("ArrowDown")) ty += 1;
    if (!tx && !ty) {
      tx = this.wish.x;
      ty = this.wish.y;
    }
    const mag = Math.hypot(tx, ty);
    if (mag > 1) {
      tx /= mag;
      ty /= mag;
    }
    const ease = 1 - Math.exp(-dt * 11);
    this.flow.x += (tx - this.flow.x) * ease;
    this.flow.y += (ty - this.flow.y) * ease;
    const moving = Math.hypot(this.flow.x, this.flow.y);
    if (this.flow.x < -0.12) p.face = -1;
    else if (this.flow.x > 0.12) p.face = 1;
    if (moving > 0.12) {
      p.aim = Math.atan2(this.flow.y, this.flow.x);
      if (this.firing) {
        let best = 0.42;
        let aim = p.aim;
        for (const enemy of this.enemies) {
          const ang = Math.atan2(enemy.y - p.y, enemy.x - p.x);
          let gap = ang - p.aim;
          while (gap > Math.PI) gap -= Math.PI * 2;
          while (gap < -Math.PI) gap += Math.PI * 2;
          if (Math.abs(gap) < best && Math.hypot(enemy.x - p.x, enemy.y - p.y) < 280) {
            best = Math.abs(gap);
            aim = ang;
          }
        }
        p.aim += (aim - p.aim) * 0.35;
      }
      this.walk += (p.speed * Math.min(1, moving) * dt) / 26;
      this.stepAt -= dt;
      if (this.stepAt <= 0) {
        this.stepAt = 0.42;
        const hard = this.place().id === "ruins" || this.place().id === "cave" || this.place().id === "village";
        this.blip(hard ? 210 : 96, 0.045, "square", this.player.hurt > 0 ? 0.015 : 0.035);
      }
    }
    this.flash = Math.max(0, this.flash - dt);
    this.shake = Math.max(0, this.shake - dt * 16);
    const pace = p.speed * (1 + this.upgrades.boots * 0.07) * (this.phase() === "Quiet" && this.noise < 0.2 ? 1.14 : 1);
    p.x += this.flow.x * pace * dt;
    p.y += this.flow.y * pace * dt;
    p.hurt = Math.max(0, p.hurt - dt);
    this.noise = Math.max(0, this.noise - dt * 0.4);
    const drain = this.lampOn ? dt * (this.wide ? 0.05 : 0.03) : 0;
    const charge = this.lampOn ? (this.phase() === "Quiet" ? dt * 0.012 : 0) : dt * 0.09;
    this.battery = Math.max(0, Math.min(1, this.battery - drain + charge));
    this.time += dt;
    this.fireT = Math.max(0, this.fireT - dt);
    const spec = this.gunSpec();
    this.spray = this.firing && spec.trigger === "auto" ? Math.min(0.16, this.spray + dt * 0.22) : Math.max(0, this.spray - dt * 0.4);
    if (this.fireT <= 0 && this.reload <= 0 && ((spec.trigger === "auto" && this.firing) || (spec.trigger === "semi" && this.shotQueued))) this.shoot();
    if (this.reload > 0) {
      this.reload -= dt;
      if (this.reload <= 0) {
        this.reload = 0;
        const loaded = this.gunSpec();
        const full = this.contract === "scarce" ? Math.max(1, Math.ceil(loaded.mag / 2)) : loaded.mag;
        this.mag[loaded.id] = full;
        this.blip(640, 0.05, "square", 0.05);
      }
    }
    const phase = this.phase();
    if (phase !== this.lastPhase) {
      this.lastPhase = phase;
      this.blip(phase === "Surge" ? 90 : 240, 0.18, "sawtooth", 0.04);
      const pack = this.contract === "double" && phase === "Surge" ? 6 : 3;
      if (phase === "Surge") for (let i = 0; i < pack; i++) this.spawn();
    }
    this.spawnT -= dt;
    if (this.spawnT <= 0) {
      this.spawn();
      const pace = phase === "Surge" ? 0.36 : phase === "Hunt" ? 0.68 : phase === "Quiet" ? 1.35 : 1.5;
      this.spawnT = Math.max(0.24, (1.15 - this.time / 90) * pace);
    }
    this.cacheT -= dt;
    if (this.cacheT <= 0) {
      this.dropCache();
      this.cacheT = phase === "Quiet" ? 9 : 16;
    }
    for (const enemy of this.enemies) {
      enemy.flash = Math.max(0, enemy.flash - dt);
      const pdx = p.x - enemy.x;
      const pdy = p.y - enemy.y;
      const pd = Math.hypot(pdx, pdy) || 1;
      let ax = p.x;
      let ay = p.y;
      let best = pd;
      for (const flare of this.flares) {
        const away = Math.hypot(flare.x - enemy.x, flare.y - enemy.y);
        if (away < best && away < 200) {
          best = away;
          ax = flare.x;
          ay = flare.y;
        }
      }
      const dx = ax - enemy.x;
      const dy = ay - enemy.y;
      const dist = Math.hypot(dx, dy) || 1;
      const hear = this.noise > 0.25 ? 1.4 : this.phase() === "Quiet" ? 0.6 : 1;
      const hunting = pd < (enemy.kind === "bat" ? 360 : 230) * hear;
      const flying = enemy.kind === "bat";
      if (enemy.mood === "rush") {
        enemy.rush -= dt;
        const burst = enemy.kind === "boar" ? 2.7 : flying ? 2.15 : 2.05;
        enemy.x += enemy.dx * enemy.speed * burst * dt;
        enemy.y += enemy.dy * enemy.speed * burst * dt;
        enemy.vx = enemy.dx;
        enemy.vy = enemy.dy;
        enemy.gait += dt * (flying ? 12 : 9);
        if (enemy.rush <= 0) enemy.mood = "walk";
      } else if (enemy.mood === "wind") {
        enemy.wind -= dt;
        enemy.gait += dt * 3.2;
        enemy.vx = dx / dist;
        enemy.vy = dy / dist;
        if (enemy.wind <= 0) {
          enemy.mood = "rush";
          enemy.rush = enemy.kind === "boar" ? 0.62 : 0.34;
          enemy.dx = dx / dist;
          enemy.dy = dy / dist;
        }
      } else {
        let wishX = hunting ? dx / dist : Math.cos(enemy.gait * 0.21 + enemy.r);
        let wishY = hunting ? dy / dist : Math.sin(enemy.gait * 0.17 + enemy.r * 0.3);
        if (this.phase() === "Hunt" && hunting && !this.inBeam(enemy.x, enemy.y)) {
          const side = -wishY;
          wishX += side * 0.85;
          wishY += wishX * 0.2;
          const len = Math.hypot(wishX, wishY) || 1;
          wishX /= len;
          wishY /= len;
        }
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
        const strike = enemy.kind === "boar" ? 150 : flying ? 130 : 96;
        if (hunting && dist < strike) {
          enemy.mood = "wind";
          enemy.wind = enemy.kind === "boar" ? 0.55 : 0.3;
        }
      }
      const body = this.scale() * (enemy.kind === "boar" ? 20 : enemy.kind === "bat" ? 14 : 16);
      if (pd < body && p.hurt <= 0) {
        p.hp -= enemy.mood === "rush" ? 14 : enemy.elite ? 12 : 8;
        p.hurt = 0.45;
        this.streak = 0;
        this.shake = 6;
        if (p.hp < 30) this.closeCalls += 1;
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
    for (const shell of this.shells) {
      shell.x += shell.vx * dt;
      shell.y += shell.vy * dt;
      shell.vx *= 0.9;
      shell.life -= dt;
    }
    this.shells = this.shells.filter((shell) => shell.life > 0).slice(-24);
    for (const flare of this.flares) flare.life -= dt;
    this.flares = this.flares.filter((flare) => flare.life > 0);
    for (const wire of this.wires) {
      wire.life -= dt;
      for (const enemy of this.enemies) {
        if (enemy.hp > 0 && Math.hypot(wire.x - enemy.x, wire.y - enemy.y) < 26) {
          enemy.hp -= 7;
          enemy.flash = 0.12;
          wire.life = 0;
          if (enemy.hp <= 0) this.drop(enemy);
        }
      }
    }
    this.wires = this.wires.filter((wire) => wire.life > 0);
    for (const bullet of this.bullets) {
      for (const enemy of this.enemies) {
        if (enemy.hp <= 0) continue;
        if (Math.hypot(bullet.x - enemy.x, bullet.y - enemy.y) < enemy.r + 4) {
          enemy.hp -= bullet.dmg + p.damage;
          enemy.flash = 0.12;
          enemy.x += bullet.vx * 0.02;
          enemy.y += bullet.vy * 0.02;
          bullet.life = 0;
          this.shotsHit += 1;
          if (enemy.hp <= 0) {
            this.streak += 1;
            this.bestStreak = Math.max(this.bestStreak, this.streak);
            this.byKind[enemy.kind] += 1;
            this.shake = Math.max(this.shake, 4);
            this.hold = 0.03;
            this.drop(enemy);
          } else this.cry(enemy.kind);
          break;
        }
      }
    }
    const far = Math.max(this.w, this.h) * 1.35;
    this.enemies = this.enemies.filter((enemy) => enemy.hp > 0 && Math.hypot(enemy.x - p.x, enemy.y - p.y) < far);
    const reach = this.vacuum > 0 ? 360 : p.magnet;
    const pull = this.vacuum > 0 ? 520 : 220;
    this.vacuum = Math.max(0, this.vacuum - dt);
    for (const gem of this.gems) {
      const dx = p.x - gem.x;
      const dy = p.y - gem.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist < reach) {
        gem.x += (dx / dist) * pull * dt;
        gem.y += (dy / dist) * pull * dt;
      }
      if (dist < 18) {
        gem.v = 0;
        this.xp += 1;
      }
    }
    this.gems = this.gems.filter((gem) => gem.v > 0);
    for (const coin of this.coins) {
      const dx = p.x - coin.x;
      const dy = p.y - coin.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist < reach) {
        coin.x += (dx / dist) * pull * dt;
        coin.y += (dy / dist) * pull * dt;
      }
      if (dist < 18) {
        this.purse += coin.n;
        coin.n = 0;
        this.savePurse();
      }
    }
    this.coins = this.coins.filter((coin) => coin.n > 0);
    for (const cache of this.caches) {
      cache.life -= dt;
      if (Math.hypot(p.x - cache.x, p.y - cache.y) < 28) {
        cache.life = 0;
        for (const gun of GUNS) this.mag[gun.id] = gun.mag;
        this.reload = 0;
        p.hp = Math.min(p.maxHp, p.hp + 14);
      }
    }
    this.caches = this.caches.filter((cache) => cache.life > 0);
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
    const spec = this.gunSpec();
    if (this.reload > 0) return;
    if (this.mag[spec.id] <= 0) {
      this.reload = (spec.id === "shotgun" || spec.id === "revolver" || spec.id === "lever" ? 1.25 : 0.9) * (1 - this.upgrades.reload * 0.18);
      this.shotQueued = false;
      return;
    }
    this.mag[spec.id] -= 1;
    this.fireT = Math.max(0.05, spec.delay / this.rateMul);
    this.shotQueued = false;
    const ang = p.aim;
    const pellets = spec.id === "shotgun" ? spec.pellets + Math.max(0, p.shots - 1) : spec.pellets;
    const kick = spec.trigger === "auto" ? this.spray : 0;
    for (let i = 0; i < pellets; i++) {
      const spread = pellets === 1 ? (Math.random() - 0.5) * spec.spread : (i - (pellets - 1) / 2) * spec.spread;
      const a = ang + spread + (Math.random() - 0.5) * kick;
      this.bullets.push({
        x: p.x + Math.cos(a) * 22,
        y: p.y - 8 + Math.sin(a) * 22,
        vx: Math.cos(a) * spec.speed,
        vy: Math.sin(a) * spec.speed,
        life: spec.life,
        dmg: spec.damage,
        r: spec.radius,
        color: spec.color,
      });
    }
    this.shotsFired += 1;
    this.noise = 1;
    this.battery = Math.max(0, this.battery - 0.02);
    this.shake = Math.max(this.shake, spec.id === "shotgun" ? 5 : 2);
    this.shells.push({
      x: p.x,
      y: p.y,
      vx: Math.cos(ang + 1.6) * 70,
      vy: Math.sin(ang + 1.6) * 70,
      life: 0.7,
    });
    this.flash = 0.06;
    this.bang(spec.id);
    if (this.mag[spec.id] <= 0) {
      const slow = spec.id === "shotgun" || spec.id === "revolver" || spec.id === "lever";
      this.reload = (slow ? 1.25 : 0.9) * (1 - this.upgrades.reload * 0.18);
      this.rack();
    }
  }

  private phase() {
    const beat = this.time % 50;
    if (beat < 18) return "Quiet";
    if (beat < 34) return "Hunt";
    if (beat < 44) return "Surge";
    return "Breath";
  }

  private dropCache() {
    if (this.caches.length > 2) return;
    const ang = Math.random() * Math.PI * 2;
    const reach = 190 + Math.random() * 240;
    this.caches.push({
      x: this.player.x + Math.cos(ang) * reach,
      y: this.player.y + Math.sin(ang) * reach,
      life: 22,
    });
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
      mood: "walk",
      wind: 0,
      rush: 0,
      dx: 0,
      dy: 0,
      flash: 0,
    });
  }

  private loadSprites() {
    for (const name of ["hero", "hero-step", "hero-shot", "hero-shot-step", "hero-revolver", "hero-rifle", "hero-smg", "wolf", "wolf-b", "bat", "bat-b", "boar", "boar-b"] as const) {
      const img = new Image();
      img.src = `/night/${name}.png`;
      this.sprites[name] = img;
    }
    for (const name of ["ground", "ruins", "marsh", "ridge", "cave", "snow", "village", "shore", "tree", "fern", "vine"] as const) {
      const img = new Image();
      img.src = name === "tree" || name === "fern" || name === "vine" ? `/night/${name}.png` : name === "ground" ? "/night/ground.jpg" : `/night/${name}.jpg`;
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

  private place() {
    if (this.chosen) return PLACES.find((place) => place.id === this.chosen) ?? PLACES[0];
    const span = Math.hypot(this.player.x, this.player.y);
    return PLACES[Math.floor(span / 980) % PLACES.length];
  }

  private drawJungle() {
    const ctx = this.ctx;
    const p = this.player;
    const here = this.place();
    ctx.fillStyle = here.sky;
    ctx.fillRect(0, 0, this.w, this.h);
    const ground = this.props[here.id === "jungle" ? "ground" : here.id];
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
    ctx.fillStyle = here.wash;
    ctx.fillRect(0, 0, this.w, this.h);
  }

  private drawMarks() {
    const ctx = this.ctx;
    const cell = 240;
    const p = this.player;
    const x0 = Math.floor((p.x - this.w) / cell);
    const y0 = Math.floor((p.y - this.h) / cell);
    const x1 = Math.floor((p.x + this.w) / cell);
    const y1 = Math.floor((p.y + this.h) / cell);
    ctx.lineWidth = 2;
    for (let iy = y0; iy <= y1; iy++) {
      for (let ix = x0; ix <= x1; ix++) {
        const n = this.hash(ix, iy);
        if (n < 0.84) continue;
        const x = this.sx(ix * cell + this.hash(ix + 2, iy) * 90);
        const y = this.sy(iy * cell + this.hash(ix, iy + 5) * 90);
        ctx.strokeStyle = n > 0.93 ? "rgba(150,36,28,0.7)" : "rgba(214,206,176,0.45)";
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 16 + n * 10, y + 4);
        ctx.stroke();
      }
    }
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
        const place = this.place().id;
        const treeAt = place === "ruins" ? 0.9 : place === "ridge" ? 0.86 : 0.8;
        const fernAt = place === "marsh" ? 0.5 : place === "ridge" ? 0.72 : 0.64;
        if (n > treeAt) this.drawProp("tree", px, py, (place === "ruins" ? 120 : 168) * s);
        else if (n > fernAt) this.drawProp("fern", px, py + 8, 58 * s);
      }
    }
  }

  private drawVines() {
    const here = this.place().id;
    if (here === "ruins" || here === "ridge" || here === "cave" || here === "snow" || here === "shore") return;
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
    if (enemy.flash > 0) {
      ctx.globalAlpha = enemy.flash * 4;
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.ellipse(ex, y, size * 0.22, size * 0.28, 0, 0, Math.PI * 2);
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
    this.coins.push({ x: enemy.x + 6, y: enemy.y, n: enemy.kind === "boar" ? 6 : enemy.kind === "bat" ? 2 : 3 });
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
      wolves: this.byKind.wolf,
      bats: this.byKind.bat,
      boars: this.byKind.boar,
      accuracy: this.shotsFired ? Math.round((this.shotsHit / this.shotsFired) * 100) : 0,
      streak: this.bestStreak,
      closeCalls: this.closeCalls,
      contract: this.contract,
    });
    this.push();
  }

  private score() {
    const base = Math.floor(this.time) * 10 + this.kills * 5;
    const mul = this.contract === "double" ? 1.6 : this.contract === "scarce" ? 1.45 : this.contract === "fog" ? 1.35 : 1;
    return Math.floor(base * mul);
  }

  private beamReach() {
    const fog = this.contract === "fog" ? 0.68 : 1;
    const wide = this.wide ? 0.72 : 1;
    return (188 + this.player.magnet * 0.25) * (1 + this.upgrades.beam * 0.14) * fog * wide;
  }

  private inBeam(x: number, y: number) {
    if (!this.lampOn || this.battery <= 0.02) return false;
    const ang = Math.atan2(y - this.player.y, x - this.player.x);
    let gap = ang - this.player.aim;
    while (gap > Math.PI) gap -= Math.PI * 2;
    while (gap < -Math.PI) gap += Math.PI * 2;
    const half = this.wide ? 0.5 : 0.24;
    return Math.hypot(x - this.player.x, y - this.player.y) < this.beamReach() && Math.abs(gap) < half;
  }

  private noiseBuf: AudioBuffer | null = null;
  private bus: GainNode | null = null;

  private master() {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    if (!this.audio) this.audio = new Ctx();
    if (this.audio.state === "suspended") void this.audio.resume();
    if (!this.noiseBuf) {
      this.noiseBuf = this.audio.createBuffer(1, this.audio.sampleRate, this.audio.sampleRate);
      const data = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (!this.bus) {
      const comp = this.audio.createDynamicsCompressor();
      comp.threshold.value = -10;
      comp.knee.value = 4;
      comp.ratio.value = 3.2;
      comp.attack.value = 0.002;
      comp.release.value = 0.09;
      this.bus = this.audio.createGain();
      this.bus.gain.value = 0.9;
      this.bus.connect(comp);
      comp.connect(this.audio.destination);
    }
    return this.audio;
  }

  private burst(freq: number, q: number, type: BiquadFilterType, gain: number, decay: number, delay = 0) {
    const ctx = this.audio;
    if (!ctx || !this.noiseBuf || !this.bus) return;
    const now = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    filter.Q.value = q;
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.exponentialRampToValueAtTime(gain, now + 0.003);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + decay);
    src.connect(filter);
    filter.connect(amp);
    amp.connect(this.bus);
    src.start(now);
    src.stop(now + decay + 0.02);
  }

  private bang(id: GunId) {
    if (this.muted || !this.master()) return;
    const shot = {
      pistol: { body: 150, drop: 48, boom: 0.55, crack: 2400, bite: 0.62, snap: 0.22, tail: 0.14, sub: 0.4 },
      revolver: { body: 105, drop: 36, boom: 0.9, crack: 1300, bite: 0.55, snap: 0.08, tail: 0.32, sub: 0.8 },
      shotgun: { body: 78, drop: 30, boom: 1, crack: 700, bite: 0.8, snap: 0.04, tail: 0.4, sub: 1 },
      carbine: { body: 170, drop: 58, boom: 0.48, crack: 2900, bite: 0.7, snap: 0.5, tail: 0.12, sub: 0.32 },
      rifle: { body: 160, drop: 46, boom: 0.62, crack: 3600, bite: 0.5, snap: 0.85, tail: 0.16, sub: 0.42 },
      lever: { body: 98, drop: 34, boom: 0.82, crack: 1100, bite: 0.5, snap: 0.1, tail: 0.3, sub: 0.78 },
      smg: { body: 190, drop: 80, boom: 0.28, crack: 2600, bite: 0.48, snap: 0.16, tail: 0.07, sub: 0.16 },
    }[id];
    this.burst(shot.body, 0.6, "lowpass", shot.sub, shot.tail);
    this.burst(shot.crack, 0.7, "bandpass", shot.bite, Math.max(0.05, shot.tail * 0.45));
    this.burst(4800, 0.4, "highpass", shot.snap, 0.035);
    const ctx = this.audio;
    if (!ctx || !this.bus) return;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    const now = ctx.currentTime;
    osc.type = "sine";
    osc.frequency.setValueAtTime(shot.body, now);
    osc.frequency.exponentialRampToValueAtTime(shot.drop, now + shot.tail * 0.8);
    amp.gain.setValueAtTime(shot.boom * (this.player.hurt > 0 ? 0.4 : 1), now);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + shot.tail);
    osc.connect(amp);
    amp.connect(this.bus);
    osc.start(now);
    osc.stop(now + shot.tail + 0.02);
    if (id === "revolver" || id === "lever") this.burst(1600, 6, "bandpass", 0.22, 0.02, 0.01);
    if (id === "shotgun") this.rack(0.42);
    if (id === "pistol" || id === "carbine" || id === "smg") this.burst(2100, 5, "highpass", 0.12, 0.018, 0.03);
  }

  private rack(delay = 0) {
    if (this.muted || !this.master()) return;
    this.burst(2400, 7, "highpass", 0.2, 0.02, delay);
    this.burst(700, 3, "bandpass", 0.16, 0.04, delay + 0.07);
  }

  private blip(freq: number, dur: number, type: OscillatorType, gain: number) {
    if (this.muted) return;
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    if (!this.audio) this.audio = new Ctx();
    const osc = this.audio.createOscillator();
    const amp = this.audio.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    const now = this.audio.currentTime;
    amp.gain.setValueAtTime(this.player.hurt > 0 ? gain * 0.35 : gain, now);
    amp.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(amp);
    amp.connect(this.audio.destination);
    osc.start();
    osc.stop(now + dur);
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
      gunName: this.gunSpec().name,
      trigger: this.gunSpec().trigger,
      place: this.place().name,
      ammo: this.mag[this.gun],
      mag: this.gunSpec().mag,
      reloading: this.reload > 0,
      phase: this.phase(),
      coins: this.purse,
      battery: this.battery,
      wide: this.wide,
      lamp: this.lampOn && this.battery > 0.02,
      kits: this.kits,
      flares: this.flareN,
      wires: this.wireN,
      muted: this.muted,
    });
  }

  private draw() {
    const ctx = this.ctx;
    const p = this.player;
    ctx.clearRect(0, 0, this.w, this.h);
    this.drawJungle();
    this.drawMarks();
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
    for (const coin of this.coins) {
      ctx.fillStyle = "#ffe08a";
      ctx.beginPath();
      ctx.arc(this.sx(coin.x), this.sy(coin.y), 3.2, 0, Math.PI * 2);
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
    const moving = Math.hypot(this.flow.x, this.flow.y) > 0.12;
    const wave = Math.sin(this.walk);
    const lift = moving ? wave * wave : 0;
    const s = this.scale();
    const spec = this.gunSpec();
    const hero = spec.look;
    const stepped = hero === "hero" || hero === "hero-shot";
    const stepName: SpriteName = hero === "hero-shot" ? "hero-shot-step" : "hero-step";
    const stepReady = stepped && !!this.sprites[stepName]?.complete && (this.sprites[stepName]?.naturalWidth ?? 0) > 0;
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
      ctx.arc(fx, fy, spec.flash, 0, Math.PI * 2);
      ctx.fill();
    }
    this.drawPlants(true);
    this.drawVines();
    this.darkness();
    this.drawPings();
    this.drawEyes();
    this.drawCaches();
    this.drawShots();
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
    const dim = this.contract === "fog" ? 0.94 : 0.86;
    g.fillStyle = `rgba(0,0,0,${dim})`;
    g.fillRect(0, 0, this.w, this.h);
    g.globalCompositeOperation = "destination-out";
    const s = this.scale();
    const hx = this.w / 2 + (Math.random() - 0.5) * this.shake;
    const hy = this.h / 2 - 18 * s + (Math.random() - 0.5) * this.shake;
    const reach = this.beamReach();
    const lit = this.lampOn && this.battery > 0.02 && !(this.battery < 0.18 && Math.sin(this.time * 46) > 0.35);
    g.save();
    g.translate(hx, hy);
    if (lit) {
      g.rotate(this.player.aim);
      const beam = g.createLinearGradient(0, 0, reach, 0);
      beam.addColorStop(0, "rgba(0,0,0,1)");
      beam.addColorStop(0.55, "rgba(0,0,0,0.72)");
      beam.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = beam;
      const spread = this.wide ? 0.38 : 0.18;
      g.beginPath();
      g.moveTo(-8, 0);
      g.lineTo(reach, -reach * spread);
      g.lineTo(reach, reach * spread);
      g.closePath();
      g.fill();
    }
    const pool = g.createRadialGradient(0, 22 * s, 8, 0, 24 * s, (lit ? 70 : 36) * s);
    pool.addColorStop(0, "rgba(0,0,0,1)");
    pool.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = pool;
    g.beginPath();
    g.arc(0, 24 * s, (lit ? 70 : 36) * s, 0, Math.PI * 2);
    g.fill();
    g.restore();
    for (const flare of this.flares) {
      const fx = this.sx(flare.x);
      const fy = this.sy(flare.y);
      const hole = g.createRadialGradient(fx, fy, 4, fx, fy, 90);
      hole.addColorStop(0, "rgba(0,0,0,1)");
      hole.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = hole;
      g.beginPath();
      g.arc(fx, fy, 90, 0, Math.PI * 2);
      g.fill();
    }
    this.ctx.drawImage(this.shade, 0, 0, this.w, this.h);
    if (lit) {
      this.ctx.save();
      this.ctx.translate(hx, hy);
      this.ctx.rotate(this.player.aim);
      const warm = this.ctx.createLinearGradient(0, 0, reach, 0);
      warm.addColorStop(0, "rgba(255,210,120,0.28)");
      warm.addColorStop(1, "rgba(255,210,120,0)");
      this.ctx.fillStyle = warm;
      const spread = this.wide ? 0.34 : 0.16;
      this.ctx.beginPath();
      this.ctx.moveTo(0, 0);
      this.ctx.lineTo(reach, -reach * spread);
      this.ctx.lineTo(reach, reach * spread);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.restore();
      for (let i = 0; i < 10; i++) {
        const t = (this.time * 0.35 + i * 0.17) % 1;
        const sway = Math.sin(this.time * 3 + i) * reach * 0.08;
        const x = hx + Math.cos(this.player.aim) * reach * t + Math.cos(this.player.aim + 1.57) * sway;
        const y = hy + Math.sin(this.player.aim) * reach * t + Math.sin(this.player.aim + 1.57) * sway;
        this.ctx.fillStyle = `rgba(255,220,160,${0.25 * (1 - t)})`;
        this.ctx.fillRect(x, y, 1.6, 1.6);
      }
    }
  }

  private drawPings() {
    const ctx = this.ctx;
    const p = this.player;
    ctx.strokeStyle = "rgba(255,255,255,0.08)";
    ctx.beginPath();
    ctx.arc(this.w / 2, this.h / 2, 78, 0, Math.PI * 2);
    ctx.stroke();
    for (const shell of this.shells) {
      ctx.fillStyle = "#c7b48a";
      ctx.fillRect(this.sx(shell.x), this.sy(shell.y), 3, 2);
    }
    for (const wire of this.wires) {
      ctx.strokeStyle = "rgba(125,206,160,0.8)";
      ctx.beginPath();
      ctx.arc(this.sx(wire.x), this.sy(wire.y), 10, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (const enemy of this.enemies) {
      const ex = this.sx(enemy.x);
      const ey = this.sy(enemy.y);
      if (ex > 8 && ey > 8 && ex < this.w - 8 && ey < this.h - 8) continue;
      const ang = Math.atan2(enemy.y - p.y, enemy.x - p.x);
      const x = this.w / 2 + Math.cos(ang) * Math.min(this.w, this.h) * 0.42;
      const y = this.h / 2 + Math.sin(ang) * Math.min(this.w, this.h) * 0.36;
      ctx.fillStyle = enemy.mood === "wind" ? "#ff4b32" : "#ffe36b";
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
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
      const warning = enemy.mood === "wind";
      const color = warning ? "#ff4b32" : enemy.kind === "boar" ? "#ffb03a" : enemy.kind === "bat" ? "#e7c8ff" : "#ffe36b";
      const eye = (warning ? 3.5 : 2.2) * s + 1.1;
      ctx.fillStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = warning ? 22 : 12;
      ctx.beginPath();
      ctx.arc(headX, headY, eye, 0, Math.PI * 2);
      ctx.arc(headX - face * (5 * s + 1.5), headY + 0.8, eye * 0.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }
  }

  private drawCaches() {
    const ctx = this.ctx;
    for (const cache of this.caches) {
      const x = this.sx(cache.x);
      const y = this.sy(cache.y);
      const pulse = 0.65 + Math.sin(this.time * 5 + cache.x) * 0.35;
      ctx.fillStyle = `rgba(255, 198, 96, ${0.9 * pulse})`;
      ctx.shadowColor = "#ffc45a";
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.arc(x, y, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }
  }

  private drawShots() {
    const ctx = this.ctx;
    const p = this.player;
    const spec = this.gunSpec();
    for (const bullet of this.bullets) {
      ctx.fillStyle = bullet.color;
      ctx.beginPath();
      ctx.arc(this.sx(bullet.x), this.sy(bullet.y), bullet.r, 0, Math.PI * 2);
      ctx.fill();
    }
    if (this.flash > 0) {
      const fx = this.w / 2 + Math.cos(p.aim) * 34;
      const fy = this.h / 2 - 10 + Math.sin(p.aim) * 34;
      ctx.fillStyle = `rgba(255,236,186,${this.flash / 0.06})`;
      ctx.beginPath();
      ctx.arc(fx, fy, spec.flash, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private prepAudio() {
    for (const name of ["pistol", "revolver", "shotgun", "rifle", "smg", "wolf", "bat", "boar", "death"]) {
      const base = new Audio(`/night/sfx/${name}.wav`);
      base.preload = "auto";
      this.voices[name] = [base];
    }
  }

  private arm() {
    const ctx = this.master();
    if (ctx?.state === "suspended") void ctx.resume();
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
    if (this.muted) return;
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
