export type VehicleId = "scrambler" | "jeep" | "truck";

export type RidgeHud = {
  distance: number;
  fuel: number;
  maxFuel: number;
  speed: number;
  coins: number;
  flips: number;
  vehicle: string;
  best: number;
};

export type RidgeReport = {
  distance: number;
  coins: number;
  flips: number;
  best: number;
};

export type GarageCard = {
  coins: number;
  vehicle: VehicleId;
  owned: VehicleId[];
  engine: number;
  tank: number;
  tires: number;
  shocks: number;
};

type Body = { x: number; y: number; vx: number; vy: number; angle: number; angVel: number };
type Spec = { id: VehicleId; name: string; price: number; accel: number; fuel: number; grip: number; air: number; base: number; wheel: number; color: string };
type Pickup = { x: number; kind: "fuel" | "coin" };

const VEHICLES: Spec[] = [
  { id: "scrambler", name: "Scrambler", price: 0, accel: 1, fuel: 100, grip: 1, air: 1.15, base: 34, wheel: 13, color: "#f6b24a" },
  { id: "jeep", name: "Jeep", price: 90, accel: 0.84, fuel: 138, grip: 1.28, air: 0.72, base: 40, wheel: 14, color: "#7dcea0" },
  { id: "truck", name: "Hauler", price: 180, accel: 0.7, fuel: 170, grip: 1.5, air: 0.48, base: 48, wheel: 16, color: "#d98b6a" },
];

const UPGRADE_COST = [40, 70, 110, 160, 220];

export class RidgeClimb {
  private ctx: CanvasRenderingContext2D;
  private raf = 0;
  private last = 0;
  private mode: "ready" | "play" | "pause" | "over" = "ready";
  private w = 1;
  private h = 1;
  private gas = 0;
  private brake = 0;
  private body: Body = { x: 80, y: 200, vx: 0, vy: 0, angle: 0, angVel: 0 };
  private fuel = 100;
  private maxFuel = 100;
  private flips = 0;
  private airSpin = 0;
  private coins = 0;
  private bank = 0;
  private best = 0;
  private vehicle: VehicleId = "scrambler";
  private owned = new Set<VehicleId>(["scrambler"]);
  private ranks = { engine: 0, tank: 0, tires: 0, shocks: 0 };
  private wreckT = 0;
  private coastT = 0;
  private taken = new Set<number>();
  private dust: { x: number; y: number; life: number }[] = [];
  private audio: AudioContext | null = null;
  private engineGain: GainNode | null = null;
  private engineOsc: OscillatorNode | null = null;
  private camX = 0;
  private camY = 0;
  private readonly onResize = () => this.resize();
  private readonly onKeyDown = (event: KeyboardEvent) => {
    if (event.code === "KeyD" || event.code === "ArrowRight" || event.code === "KeyW" || event.code === "ArrowUp") this.setGas(1);
    if (event.code === "KeyA" || event.code === "ArrowLeft" || event.code === "KeyS" || event.code === "ArrowDown") this.setBrake(1);
  };
  private readonly onKeyUp = (event: KeyboardEvent) => {
    if (event.code === "KeyD" || event.code === "ArrowRight" || event.code === "KeyW" || event.code === "ArrowUp") this.setGas(0);
    if (event.code === "KeyA" || event.code === "ArrowLeft" || event.code === "KeyS" || event.code === "ArrowDown") this.setBrake(0);
  };

  constructor(
    private canvas: HTMLCanvasElement,
    private hooks: { onHud: (hud: RidgeHud) => void; onOver: (report: RidgeReport) => void },
  ) {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("canvas");
    this.ctx = ctx;
    this.load();
    this.resize();
    this.place();
    window.addEventListener("resize", this.onResize);
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
    const probe = {
      getYaw: () => this.body.angle,
      getSpeed: () => this.body.vx,
      getX: () => this.body.x,
      setKeys: (codes: string[]) => {
        this.gas = codes.some((code) => code === "KeyD" || code === "ArrowRight" || code === "KeyW") ? 1 : 0;
        this.brake = codes.some((code) => code === "KeyA" || code === "ArrowLeft" || code === "KeyS") ? 1 : 0;
        if (this.gas) this.arm();
        if (this.mode === "ready" && (this.gas || this.brake)) this.mode = "play";
      },
    };
    (window as unknown as { __controlsTest?: typeof probe }).__controlsTest = probe;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
    this.push();
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    window.removeEventListener("resize", this.onResize);
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("keyup", this.onKeyUp);
    this.engineOsc?.stop();
    const probe = (window as unknown as { __controlsTest?: { getX?: () => number } }).__controlsTest;
    if (probe?.getX) delete (window as unknown as { __controlsTest?: unknown }).__controlsTest;
  }

  setGas(value: number) {
    this.gas = value > 0 ? 1 : 0;
    if (this.gas) {
      this.arm();
      if (this.mode === "ready") this.mode = "play";
    }
  }

  setBrake(value: number) {
    this.brake = value > 0 ? 1 : 0;
    if (this.brake && this.mode === "ready") this.mode = "play";
  }

  pause() {
    if (this.mode === "play" || this.mode === "ready") this.mode = "pause";
    this.gas = 0;
    this.brake = 0;
  }

  resume() {
    if (this.mode === "pause") this.mode = "play";
  }

  garage(): GarageCard {
    return {
      coins: this.bank,
      vehicle: this.vehicle,
      owned: [...this.owned],
      engine: this.ranks.engine,
      tank: this.ranks.tank,
      tires: this.ranks.tires,
      shocks: this.ranks.shocks,
    };
  }

  buy(id: VehicleId | "engine" | "tank" | "tires" | "shocks") {
    if (id === "scrambler" || id === "jeep" || id === "truck") {
      const spec = VEHICLES.find((item) => item.id === id)!;
      if (!this.owned.has(id)) {
        if (this.bank < spec.price) return false;
        this.bank -= spec.price;
        this.owned.add(id);
      }
      this.vehicle = id;
      this.save();
      this.push();
      return true;
    }
    const rank = this.ranks[id];
    if (rank >= 5) return false;
    const cost = UPGRADE_COST[rank];
    if (this.bank < cost) return false;
    this.bank -= cost;
    this.ranks[id] += 1;
    this.save();
    this.push();
    return true;
  }

  private load() {
    try {
      const raw = JSON.parse(localStorage.getItem("ridge-garage") || "{}") as Partial<GarageCard>;
      this.bank = Math.max(0, raw.coins || 0);
      this.ranks = {
        engine: Math.min(5, raw.engine || 0),
        tank: Math.min(5, raw.tank || 0),
        tires: Math.min(5, raw.tires || 0),
        shocks: Math.min(5, raw.shocks || 0),
      };
      const owned = (raw.owned || ["scrambler"]).filter((id): id is VehicleId => VEHICLES.some((item) => item.id === id));
      this.owned = new Set(owned.length ? owned : ["scrambler"]);
      if (raw.vehicle && this.owned.has(raw.vehicle)) this.vehicle = raw.vehicle;
      this.best = Number(localStorage.getItem("ridge-best") || 0);
    } catch {
      this.owned = new Set(["scrambler"]);
    }
    const spec = this.spec();
    this.maxFuel = spec.fuel + this.ranks.tank * 16;
    this.fuel = this.maxFuel;
  }

  private save() {
    const card = this.garage();
    localStorage.setItem("ridge-garage", JSON.stringify(card));
  }

  private spec() {
    return VEHICLES.find((item) => item.id === this.vehicle)!;
  }

  private place() {
    const spec = this.spec();
    this.body.x = 70;
    this.body.vx = 0;
    this.body.vy = 0;
    this.body.angle = 0;
    this.body.angVel = 0;
    this.body.y = this.terrain(70) + spec.wheel + 28;
  }

  private frame = (now: number) => {
    const dt = Math.min(0.033, (now - this.last) / 1000);
    this.last = now;
    if (this.mode === "play") this.simulate(dt);
    this.draw();
    this.raf = requestAnimationFrame(this.frame);
  };

  private simulate(dt: number) {
    const b = this.body;
    const spec = this.spec();
    const gas = this.fuel > 0 ? this.gas : 0;
    b.vy -= 980 * dt;
    let grounded = 0;
    for (const side of [-1, 1] as const) {
      const wx = b.x + Math.cos(b.angle) * side * spec.base;
      const wy = b.y - 16 + Math.sin(b.angle) * side * 6;
      const floor = this.terrain(wx);
      const sunk = floor - (wy - spec.wheel);
      if (sunk > 0) {
        grounded += 1;
        b.y += sunk * 0.62;
        if (b.vy < 40) b.vy = Math.min(220, sunk * 9);
        const shock = 1 - this.ranks.shocks * 0.12;
        b.angVel += side * Math.min(sunk, 24) * 0.018 * shock;
        const drive = gas * spec.accel * (1 + this.ranks.engine * 0.16) * 260;
        b.vx += drive * dt;
        b.angVel += gas * 1.35 * spec.air * dt;
        if (this.brake) {
          b.vx -= Math.sign(b.vx || 1) * 220 * dt;
          b.angVel -= 2.1 * dt;
        }
        const ahead = this.terrain(b.x + 36) - this.terrain(b.x - 12);
        if (ahead > 10) b.vx -= ahead * 0.85 * dt;
        if (gas || Math.abs(b.vx) > 40) this.dust.push({ x: wx, y: floor + 2, life: 0.35 });
      }
    }
    if (!grounded) {
      b.angVel += (gas - this.brake) * 3.1 * spec.air * dt;
      this.airSpin += b.angVel * dt;
    } else {
      const turns = Math.floor(Math.abs(this.airSpin) / (Math.PI * 2));
      if (turns > 0) {
        this.flips += turns;
        this.bank += turns * 4;
        this.blip(520, 880);
      }
      this.airSpin = 0;
      const drag = 0.22 + spec.grip * (1 + this.ranks.tires * 0.1) * 0.08;
      b.vx *= 1 - drag * dt;
    }
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.angle += b.angVel * dt;
    b.angVel *= 0.992;
    if (b.x < 40) {
      b.x = 40;
      b.vx = Math.max(0, b.vx);
    }
    if (gas) this.fuel -= (7.5 + spec.accel * 1.4) * dt;
    else if (Math.abs(b.vx) > 20) this.fuel -= 0.45 * dt;
    this.fuel = Math.max(0, this.fuel);
    this.collect();
    const upright = Math.cos(b.angle);
    if (grounded && upright < -0.25) this.wreckT += dt;
    else this.wreckT = 0;
    if (this.fuel <= 0 && Math.abs(b.vx) < 18) this.coastT += dt;
    else this.coastT = 0;
    if (this.wreckT > 0.85 || this.coastT > 1.35 || b.y < this.terrain(b.x) - 420) this.finish();
    for (const puff of this.dust) puff.life -= dt;
    this.dust = this.dust.filter((puff) => puff.life > 0).slice(-24);
    this.hum(gas, Math.abs(b.vx));
    this.push();
  }

  private collect() {
    const b = this.body;
    const from = Math.floor(b.x / 150) - 2;
    const to = from + 6;
    for (let i = from; i <= to; i++) {
      if (i < 1 || this.taken.has(i)) continue;
      const drop = this.drop(i);
      if (!drop) continue;
      const y = this.terrain(drop.x) + 18;
      if (Math.hypot(drop.x - b.x, y - b.y) > 36) continue;
      this.taken.add(i);
      if (drop.kind === "fuel") {
        this.fuel = Math.min(this.maxFuel, this.fuel + 28);
        this.blip(340, 520);
      } else {
        this.bank += 1;
        this.coins += 1;
        this.blip(760, 1100);
      }
    }
  }

  private drop(i: number): Pickup | null {
    const n = this.hash(i, 3);
    if (n < 0.58) return null;
    return { x: i * 150 + 40, kind: n > 0.84 ? "fuel" : "coin" };
  }

  private finish() {
    if (this.mode === "over") return;
    this.mode = "over";
    this.gas = 0;
    this.brake = 0;
    const distance = Math.floor(this.body.x / 10);
    if (distance > this.best) {
      this.best = distance;
      localStorage.setItem("ridge-best", String(this.best));
    }
    this.save();
    this.hum(0, 0);
    this.hooks.onOver({ distance, coins: this.coins, flips: this.flips, best: this.best });
    this.push();
  }

  private push() {
    const spec = this.spec();
    this.hooks.onHud({
      distance: Math.max(0, Math.floor(this.body.x / 10)),
      fuel: this.fuel,
      maxFuel: this.maxFuel,
      speed: Math.max(0, Math.round(this.body.vx / 8)),
      coins: this.bank,
      flips: this.flips,
      vehicle: spec.name,
      best: this.best,
    });
  }

  private terrain(x: number) {
    const hills = Math.sin(x * 0.011) * 54 + Math.sin(x * 0.0041 + 0.6) * 96 + Math.sin(x * 0.023) * 16;
    const teeth = Math.sin(x * 0.008) ** 2 * 38;
    return 180 + hills * 0.42 + teeth;
  }

  private hash(x: number, y: number) {
    const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return n - Math.floor(n);
  }

  private resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = this.canvas.clientWidth || 390;
    this.h = this.canvas.clientHeight || 844;
    this.canvas.width = Math.max(1, Math.floor(this.w * dpr));
    this.canvas.height = Math.max(1, Math.floor(this.h * dpr));
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  private scale() {
    return Math.max(this.w, this.h) / 620;
  }

  private sx(x: number) {
    return (x - this.camX) * this.scale() + this.w * 0.28;
  }

  private sy(y: number) {
    return this.h * 0.58 - (y - this.camY) * this.scale();
  }

  private draw() {
    const ctx = this.ctx;
    const b = this.body;
    const follow = 1 - Math.exp(-0.08);
    this.camX += (b.x + b.vx * 0.18 - this.camX) * (this.mode === "play" ? follow : 1);
    this.camY += (b.y - this.camY) * follow;
    const sky = ctx.createLinearGradient(0, 0, 0, this.h);
    sky.addColorStop(0, "#8ec6ef");
    sky.addColorStop(0.55, "#d7ecf8");
    sky.addColorStop(1, "#f3e2c2");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, this.w, this.h);
    ctx.fillStyle = "rgba(255,244,210,0.9)";
    ctx.beginPath();
    ctx.arc(this.w * 0.78, this.h * 0.16, 28, 0, Math.PI * 2);
    ctx.fill();
    this.drawRange(0.35, "#9bb7c9", 70);
    this.drawRange(0.62, "#6e8f72", 30);
    this.drawGround();
    this.drawDrops();
    for (const puff of this.dust) {
      ctx.globalAlpha = puff.life * 2;
      ctx.fillStyle = "#c4b49a";
      ctx.beginPath();
      ctx.arc(this.sx(puff.x), this.sy(puff.y), 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    this.drawBike();
    if (this.mode === "ready") {
      ctx.fillStyle = "rgba(12,18,16,0.35)";
      ctx.fillRect(0, 0, this.w, this.h);
      ctx.fillStyle = "#1b140c";
      ctx.font = "700 28px Outfit, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Hold gas", this.w / 2, this.h * 0.42);
    }
  }

  private drawRange(parallax: number, color: string, lift: number) {
    const ctx = this.ctx;
    ctx.fillStyle = color;
    ctx.beginPath();
    const left = this.camX - 200;
    ctx.moveTo(0, this.h);
    for (let i = 0; i <= 24; i++) {
      const x = left + i * 80;
      const y = 120 + Math.sin(x * 0.004) * 36 + lift;
      ctx.lineTo(this.sx(this.camX + (x - this.camX) * parallax), this.sy(y));
    }
    ctx.lineTo(this.w, this.h);
    ctx.fill();
  }

  private drawGround() {
    const ctx = this.ctx;
    const s = this.scale();
    const left = this.camX - 80 / s;
    const right = this.camX + (this.w + 80) / s;
    ctx.beginPath();
    ctx.moveTo(this.sx(left), this.h + 40);
    for (let x = left; x <= right; x += 10) ctx.lineTo(this.sx(x), this.sy(this.terrain(x)));
    ctx.lineTo(this.sx(right), this.h + 40);
    ctx.closePath();
    const dirt = ctx.createLinearGradient(0, this.h * 0.4, 0, this.h);
    dirt.addColorStop(0, "#6ea84a");
    dirt.addColorStop(0.08, "#c4a36a");
    dirt.addColorStop(1, "#8b6244");
    ctx.fillStyle = dirt;
    ctx.fill();
  }

  private drawDrops() {
    const ctx = this.ctx;
    const from = Math.floor((this.camX - 100) / 150);
    const to = from + 8;
    for (let i = from; i <= to; i++) {
      if (this.taken.has(i)) continue;
      const drop = this.drop(i);
      if (!drop) continue;
      const x = this.sx(drop.x);
      const y = this.sy(this.terrain(drop.x) + 18);
      if (drop.kind === "fuel") {
        ctx.fillStyle = "#e85d4c";
        ctx.fillRect(x - 6, y - 10, 12, 16);
        ctx.fillStyle = "#f6b24a";
        ctx.fillRect(x - 3, y - 14, 6, 4);
      } else {
        ctx.fillStyle = "#f6b24a";
        ctx.beginPath();
        ctx.arc(x, y, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  private drawBike() {
    const ctx = this.ctx;
    const b = this.body;
    const spec = this.spec();
    const s = this.scale();
    ctx.save();
    ctx.translate(this.sx(b.x), this.sy(b.y));
    ctx.rotate(-b.angle);
    const base = spec.base * s;
    const wheel = spec.wheel * s;
    const wheelAt = (side: number) => {
      ctx.save();
      ctx.translate(side * base, 16 * s);
      ctx.rotate(b.x / spec.wheel);
      ctx.fillStyle = "#1b140c";
      ctx.beginPath();
      ctx.arc(0, 0, wheel, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#f4efe6";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-wheel * 0.7, 0);
      ctx.lineTo(wheel * 0.7, 0);
      ctx.moveTo(0, -wheel * 0.7);
      ctx.lineTo(0, wheel * 0.7);
      ctx.stroke();
      ctx.restore();
    };
    ctx.strokeStyle = "#2a2118";
    ctx.lineWidth = 4 * s;
    ctx.beginPath();
    ctx.moveTo(-base, 16 * s);
    ctx.lineTo(base * 0.2, -6 * s);
    ctx.lineTo(base, 16 * s);
    ctx.stroke();
    ctx.fillStyle = spec.color;
    if (spec.id === "truck") ctx.fillRect(-base * 0.2, -18 * s, base * 1.1, 22 * s);
    else if (spec.id === "jeep") ctx.fillRect(-base * 0.15, -16 * s, base * 0.9, 18 * s);
    else ctx.fillRect(-4 * s, -8 * s, 22 * s, 8 * s);
    ctx.fillStyle = "#2a2118";
    ctx.beginPath();
    ctx.arc(base * 0.15, -20 * s, 6 * s, 0, Math.PI * 2);
    ctx.fill();
    wheelAt(-1);
    wheelAt(1);
    ctx.restore();
  }

  private arm() {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    if (!this.audio) this.audio = new Ctx();
    if (this.audio.state === "suspended") void this.audio.resume();
    if (!this.engineOsc && this.audio) {
      const osc = this.audio.createOscillator();
      const gain = this.audio.createGain();
      osc.type = "sawtooth";
      osc.frequency.value = 70;
      gain.gain.value = 0;
      osc.connect(gain);
      gain.connect(this.audio.destination);
      osc.start();
      this.engineOsc = osc;
      this.engineGain = gain;
    }
  }

  private hum(gas: number, speed: number) {
    if (!this.engineOsc || !this.engineGain || !this.audio) return;
    const now = this.audio.currentTime;
    this.engineOsc.frequency.setTargetAtTime(68 + speed * 0.35 + gas * 30, now, 0.05);
    this.engineGain.gain.setTargetAtTime(gas ? 0.045 : speed > 30 ? 0.02 : 0, now, 0.05);
  }

  private blip(from: number, to: number) {
    this.arm();
    const ctx = this.audio;
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const now = ctx.currentTime;
    osc.type = "sine";
    osc.frequency.setValueAtTime(from, now);
    osc.frequency.exponentialRampToValueAtTime(to, now + 0.08);
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }
}

export const RIDGE_VEHICLES = VEHICLES;
export const RIDGE_UPGRADE_COST = UPGRADE_COST;
