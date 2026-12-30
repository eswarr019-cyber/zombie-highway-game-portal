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
  { id: "scrambler", name: "Scrambler", price: 0, accel: 1, fuel: 100, grip: 1, air: 1.15, base: 38, wheel: 16, color: "#e23b32" },
  { id: "jeep", name: "Jeep", price: 90, accel: 0.84, fuel: 138, grip: 1.28, air: 0.72, base: 48, wheel: 17, color: "#3d7a4a" },
  { id: "truck", name: "Hauler", price: 180, accel: 0.7, fuel: 170, grip: 1.5, air: 0.48, base: 58, wheel: 19, color: "#2f4f73" },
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
  private airborne = false;
  private taken = new Set<number>();
  private dust: { x: number; y: number; life: number }[] = [];
  private audio: AudioContext | null = null;
  private engineGain: GainNode | null = null;
  private engineOsc: OscillatorNode | null = null;
  private camX = 0;
  private camY = 0;
  private viewX = 0;
  private spin = 0;
  private readonly art: Record<VehicleId, HTMLImageElement> = {
    scrambler: new Image(),
    jeep: new Image(),
    truck: new Image(),
  };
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
    this.art.scrambler.src = "/ridge/bike.png";
    this.art.jeep.src = "/ridge/jeep.png";
    this.art.truck.src = "/ridge/truck.png";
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
    this.body.x = 120;
    this.body.vx = 0;
    this.body.vy = 0;
    this.body.angVel = 0;
    this.airborne = false;
    this.stick();
    this.camX = this.body.x;
    this.camY = this.terrain(this.body.x);
  }

  private stick() {
    const spec = this.spec();
    const rear = this.terrain(this.body.x - spec.base) + spec.wheel;
    const front = this.terrain(this.body.x + spec.base) + spec.wheel;
    this.body.angle = Math.atan2(front - rear, spec.base * 2);
    this.body.y = (rear + front) / 2 + 18;
  }

  private frame = (now: number) => {
    const dt = Math.min(0.033, (now - this.last) / 1000);
    this.last = now;
    if (this.mode === "play") this.simulate(dt);
    this.camX = this.body.x;
    this.camY = this.terrain(this.body.x);
    this.draw();
    this.raf = requestAnimationFrame(this.frame);
  };

  private simulate(dt: number) {
    const b = this.body;
    const spec = this.spec();
    const gas = this.fuel > 0 ? this.gas : 0;
    if (!this.airborne) {
      const slope = Math.atan2(this.terrain(b.x + spec.base) - this.terrain(b.x - spec.base), spec.base * 2);
      const drive = gas * spec.accel * (1 + this.ranks.engine * 0.16) * 200;
      const brake = this.brake ? 260 : 0;
      b.vx += (drive - brake - Math.sin(slope) * 340) * dt;
      b.vx *= 1 - (0.4 + spec.grip * 0.12) * dt;
      if (b.vx < -24) b.vx = -24;
      b.x += b.vx * dt;
      if (b.x < 90) {
        b.x = 90;
        b.vx = Math.max(0, b.vx);
      }
      this.stick();
      this.airborne = false;
      this.spin += (b.vx * dt) / spec.wheel;
      if (gas && b.vx > 16) this.dust.push({ x: b.x - spec.base, y: this.terrain(b.x - spec.base) + 3, life: 0.28 });
    } else {
      this.stick();
      this.airborne = false;
    }
    if (gas) this.fuel -= (7.5 + spec.accel * 1.4) * dt;
    else if (Math.abs(b.vx) > 20) this.fuel -= 0.45 * dt;
    this.fuel = Math.max(0, this.fuel);
    this.collect();
    if (this.fuel <= 0 && Math.abs(b.vx) < 16) this.coastT += dt;
    else this.coastT = 0;
    if (this.coastT > 1.35 || b.y < this.terrain(b.x) - 520) this.finish();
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
    return Math.min(this.w, this.h) / 250;
  }

  private sx(x: number) {
    return (x - this.camX) * this.scale() + this.viewX;
  }

  private sy(y: number) {
    return this.h * 0.62 - (y - this.camY) * this.scale();
  }

  private draw() {
    const fit = this.fitVehicle();
    this.viewX = fit.viewX;
    const ctx = this.ctx;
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
    this.drawFar();
    this.drawGround();
    this.drawDrops();
    this.drawTrees();
    for (const puff of this.dust) {
      ctx.globalAlpha = puff.life * 2;
      ctx.fillStyle = "#c4b49a";
      ctx.beginPath();
      ctx.arc(this.sx(puff.x), this.sy(puff.y), 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    this.drawBike(fit);
    if (this.mode === "ready") {
      ctx.fillStyle = "#1b140c";
      ctx.font = "700 22px Outfit, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Hold gas", this.w / 2, this.h * 0.22);
    }
  }

  private drawFar() {
    const ctx = this.ctx;
    const horizon = this.h * 0.66;
    const ridge = (color: string, parallax: number, amp: number, base: number) => {
      ctx.beginPath();
      ctx.moveTo(0, horizon);
      for (let x = 0; x <= this.w + 8; x += 8) {
        const world = this.camX * parallax + x;
        const y = base - Math.sin(world * 0.008) * amp - Math.sin(world * 0.0031 + 1.2) * amp * 0.65;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(this.w, horizon);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    };
    ridge("#c5d5e2", 0.15, 26, horizon - 8);
    ridge("#9aadc0", 0.28, 34, horizon - 2);
  }

  private drawGround() {
    const ctx = this.ctx;
    const s = this.scale();
    const left = this.camX - 80 / s;
    const right = this.camX + (this.w + 80) / s;
    ctx.beginPath();
    ctx.moveTo(this.sx(left), this.h + 40);
    for (let x = left; x <= right; x += 4) ctx.lineTo(this.sx(x), this.sy(this.terrain(x)));
    ctx.lineTo(this.sx(right), this.h + 40);
    ctx.closePath();
    const dirt = ctx.createLinearGradient(0, this.h * 0.4, 0, this.h);
    dirt.addColorStop(0, "#6ea84a");
    dirt.addColorStop(0.08, "#c4a36a");
    dirt.addColorStop(1, "#8b6244");
    ctx.fillStyle = dirt;
    ctx.fill();
    ctx.beginPath();
    for (let x = left; x <= right; x += 4) {
      const px = this.sx(x);
      const py = this.sy(this.terrain(x));
      if (x === left) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = "#8a5a32";
    ctx.lineWidth = 22;
    ctx.lineCap = "round";
    ctx.stroke();
    ctx.strokeStyle = "#5f8f3e";
    ctx.lineWidth = 6;
    ctx.stroke();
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

  private fitVehicle() {
    const spec = this.spec();
    const img = this.art[spec.id];
    const aspect = img.naturalWidth > 0 ? img.naturalHeight / img.naturalWidth : 0.75;
    const rearX = this.body.x - spec.base;
    const frontX = this.body.x + spec.base;
    const angle = Math.atan2(this.terrain(frontX) - this.terrain(rearX), frontX - rearX);
    let drawW = Math.min(this.w * 0.5, (this.h * 0.4) / aspect);
    const padBase = Math.max(14, this.w * 0.04);
    drawW = Math.min(drawW, this.w - padBase * 2 - 8);
    const drawH = drawW * aspect;
    const tilt = Math.abs(Math.sin(angle)) * drawH * 0.45;
    const pad = Math.max(14, this.w * 0.04) + tilt;
    const half = drawW / 2;
    let viewX = this.w * 0.48;
    viewX = Math.max(pad + half, Math.min(this.w - pad - half, viewX));
    return { drawW, drawH, angle, viewX };
  }

  private drawBike(fit: { drawW: number; drawH: number; angle: number }) {
    const ctx = this.ctx;
    const spec = this.spec();
    const img = this.art[spec.id];
    const rearX = this.body.x - spec.base;
    const frontX = this.body.x + spec.base;
    const gy = (this.terrain(rearX) + this.terrain(frontX)) / 2;
    const mx = (rearX + frontX) / 2;
    ctx.save();
    ctx.translate(this.sx(mx), this.sy(gy));
    ctx.rotate(-fit.angle);
    ctx.fillStyle = "rgba(60,40,20,0.28)";
    ctx.beginPath();
    ctx.ellipse(0, 6, fit.drawW * 0.28, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    if (img.complete && img.naturalWidth > 0) {
      const lift = Math.max(6, fit.drawH * 0.03);
      ctx.drawImage(img, -fit.drawW / 2, -fit.drawH - lift, fit.drawW, fit.drawH);
      for (const wheel of this.tires(spec.id)) {
        const lx = -fit.drawW / 2 + wheel.x * fit.drawW;
        const ly = -fit.drawH + wheel.y * fit.drawH - lift;
        this.drawTire(lx, ly, wheel.r * fit.drawH);
      }
    }
    ctx.restore();
  }

  private tires(id: VehicleId) {
    if (id === "jeep") {
      return [
        { x: 0.16, y: 0.84, r: 0.15 },
        { x: 0.78, y: 0.84, r: 0.15 },
      ];
    }
    if (id === "truck") {
      return [
        { x: 0.17, y: 0.86, r: 0.13 },
        { x: 0.85, y: 0.86, r: 0.13 },
      ];
    }
    return [
      { x: 0.151, y: 0.895, r: 0.1 },
      { x: 0.84, y: 0.895, r: 0.1 },
    ];
  }

  private drawTire(x: number, y: number, rad: number) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    ctx.arc(0, 0, rad, 0, Math.PI * 2);
    ctx.fillStyle = "#161616";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, rad * 0.68, 0, Math.PI * 2);
    ctx.fillStyle = "#2c2c2c";
    ctx.fill();
    ctx.rotate(this.spin);
    ctx.strokeStyle = "#ece7df";
    ctx.lineWidth = Math.max(1.5, rad * 0.08);
    ctx.lineCap = "round";
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * rad * 0.2, Math.sin(a) * rad * 0.2);
      ctx.lineTo(Math.cos(a) * rad * 0.58, Math.sin(a) * rad * 0.58);
      ctx.stroke();
    }
    ctx.strokeStyle = "#3a3a3a";
    ctx.lineWidth = Math.max(2, rad * 0.16);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(0, 0, rad * 0.9, a, a + 0.22);
      ctx.stroke();
    }
    ctx.restore();
    ctx.beginPath();
    ctx.arc(x, y, rad * 0.16, 0, Math.PI * 2);
    ctx.fillStyle = "#d9d3c8";
    ctx.fill();
  }

  private drawTrees() {
    const ctx = this.ctx;
    const s = this.scale();
    const from = Math.floor((this.camX - 400) / 120);
    const to = from + 12;
    for (let i = from; i <= to; i++) {
      if (this.hash(i, 9) > 0.55) continue;
      const x = i * 120 + 30;
      if (Math.abs(x - this.body.x) < this.spec().base * 3) continue;
      const y = this.terrain(x);
      const px = this.sx(x);
      const py = this.sy(y);
      ctx.fillStyle = "#6b4a32";
      ctx.fillRect(px - 2 * s, py - 16 * s, 4 * s, 16 * s);
      ctx.fillStyle = "#2f6b3a";
      ctx.beginPath();
      ctx.moveTo(px, py - 42 * s);
      ctx.lineTo(px - 14 * s, py - 12 * s);
      ctx.lineTo(px + 14 * s, py - 12 * s);
      ctx.fill();
    }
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
