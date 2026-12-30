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
  storm: number;
  heat: number;
  biome: string;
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
  private holdGas = 0;
  private holdBrake = 0;
  private touchGas = 0;
  private touchBrake = 0;
  private pointers = new Map<number, "gas" | "brake">();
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
  private smoothY = 210;
  private pose = 0;
  private tireGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private grit: AudioBufferSourceNode | null = null;
  private wasBrake = false;
  private storm = -260;
  private heat = 0;
  private boosts = new Set<number>();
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
    this.canvas.addEventListener("pointerdown", this.onSideDown);
    this.canvas.addEventListener("pointerup", this.onSideUp);
    this.canvas.addEventListener("pointercancel", this.onSideUp);
    const probe = {
      getYaw: () => this.body.angle,
      getSpeed: () => this.body.vx,
      getX: () => this.body.x,
      setKeys: (codes: string[]) => {
        this.holdGas = codes.some((code) => code === "KeyD" || code === "ArrowRight" || code === "KeyW") ? 1 : 0;
        this.holdBrake = codes.some((code) => code === "KeyA" || code === "ArrowLeft" || code === "KeyS") ? 1 : 0;
        this.applyInput();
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
    this.canvas.removeEventListener("pointerdown", this.onSideDown);
    this.canvas.removeEventListener("pointerup", this.onSideUp);
    this.canvas.removeEventListener("pointercancel", this.onSideUp);
    this.engineOsc?.stop();
    this.grit?.stop();
    const probe = (window as unknown as { __controlsTest?: { getX?: () => number } }).__controlsTest;
    if (probe?.getX) delete (window as unknown as { __controlsTest?: unknown }).__controlsTest;
  }

  setGas(value: number) {
    this.holdGas = value > 0 ? 1 : 0;
    this.applyInput();
  }

  setBrake(value: number) {
    this.holdBrake = value > 0 ? 1 : 0;
    this.applyInput();
  }

  private applyInput() {
    this.gas = this.holdGas || this.touchGas ? 1 : 0;
    this.brake = this.holdBrake || this.touchBrake ? 1 : 0;
    if (this.gas || this.brake) {
      this.arm();
      if (this.mode === "ready") this.mode = "play";
    }
  }

  private readonly onSideDown = (event: PointerEvent) => {
    const rect = this.canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    this.pointers.set(event.pointerId, x < rect.width * 0.46 ? "brake" : "gas");
    this.canvas.setPointerCapture(event.pointerId);
    this.readTouch();
  };

  private readonly onSideUp = (event: PointerEvent) => {
    this.pointers.delete(event.pointerId);
    this.readTouch();
  };

  private readTouch() {
    const sides = [...this.pointers.values()];
    this.touchGas = sides.includes("gas") ? 1 : 0;
    this.touchBrake = sides.includes("brake") ? 1 : 0;
    this.applyInput();
  }

  pause() {
    if (this.mode === "play" || this.mode === "ready") this.mode = "pause";
    this.holdGas = 0;
    this.holdBrake = 0;
    this.touchGas = 0;
    this.touchBrake = 0;
    this.pointers.clear();
    this.gas = 0;
    this.brake = 0;
    this.hum(0, 0);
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
    const spec = this.spec();
    const rear = this.terrain(this.body.x - spec.base);
    const front = this.terrain(this.body.x + spec.base);
    this.body.angle = Math.atan2(front - rear, spec.base * 2);
    this.body.y = (rear + front) / 2 + spec.wheel;
    this.camX = this.body.x;
    this.camY = this.body.y;
    this.smoothY = this.body.y;
    this.pose = 0;
    this.storm = this.body.x - 340;
    this.heat = 0;
    this.boosts.clear();
  }

  private axle(side: -1 | 1) {
    const spec = this.spec();
    return {
      x: this.body.x + side * Math.cos(this.body.angle) * spec.base,
      y: this.body.y + side * Math.sin(this.body.angle) * spec.base,
    };
  }

  private solveWheels() {
    const b = this.body;
    const spec = this.spec();
    let hit = false;
    for (let pass = 0; pass < 3; pass++) {
      for (const side of [-1, 1] as const) {
        const wheel = this.axle(side);
        const ground = this.terrain(wheel.x) + spec.wheel;
        if (wheel.y >= ground) continue;
        hit = true;
        const err = ground - wheel.y;
        b.y += err * 0.7;
        const lever = side * spec.base * Math.cos(b.angle);
        if (Math.abs(lever) > 6) b.angle += (err / lever) * 0.22;
        if (b.vy < 40) b.vy = 0;
        b.angVel *= 0.8;
      }
    }
    return hit;
  }

  private frame = (now: number) => {
    const dt = Math.min(0.033, (now - this.last) / 1000);
    this.last = now;
    if (this.mode === "play") this.simulate(dt);
    this.camX = this.body.x;
    this.smoothY += (this.body.y - this.smoothY) * Math.min(1, dt * 5);
    this.camY = this.smoothY;
    this.draw();
    this.raf = requestAnimationFrame(this.frame);
  };

  private simulate(dt: number) {
    const b = this.body;
    const spec = this.spec();
    const gas = this.fuel > 0 ? this.gas : 0;
    const rear = this.axle(-1);
    const front = this.axle(1);
    const rearDown = rear.y <= this.terrain(rear.x) + spec.wheel + 1;
    const frontDown = front.y <= this.terrain(front.x) + spec.wheel + 1;
    const grounded = rearDown || frontDown;
    this.airborne = !grounded;
    b.vy -= 1200 * dt;
    if (grounded) {
      const drive = gas * spec.accel * (1 + this.ranks.engine * 0.16) * 380;
      const brake = this.brake ? 700 : 36;
      b.vx += (drive - brake - Math.sin(b.angle) * 220) * dt;
      b.vx *= 1 - (0.45 + spec.grip * 0.05) * dt;
      if (rearDown && frontDown) {
        const slope = Math.atan2(this.terrain(front.x) - this.terrain(rear.x), Math.max(8, front.x - rear.x));
        b.angVel += (slope - b.angle) * 10 * dt;
        b.angVel += (gas * 1.5 - this.brake * 2.1) * dt;
      } else {
        b.angVel += (gas * 2.8 - this.brake * 3.2) * dt;
      }
      b.angVel *= 1 - 2.2 * dt;
    } else {
      b.angVel += (gas * 4.2 - this.brake * 4.6) * spec.air * dt;
      b.vx += gas * 30 * dt;
      this.airSpin += b.angVel * dt;
    }
    b.vx = Math.max(-16, Math.min(460, b.vx));
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.angle += b.angVel * dt;
    if (b.x < 90) {
      b.x = 90;
      b.vx = Math.max(0, b.vx);
    }
    const contact = this.solveWheels();
    if (contact) {
      if (Math.abs(this.airSpin) > Math.PI * 1.7) {
        this.flips += 1;
        this.bank += 3;
        this.blip(420, 880);
      }
      this.airSpin = 0;
    }
    this.spin += (b.vx * dt) / spec.wheel;
    if (gas && grounded && b.vx > 20) this.dust.push({ x: this.axle(-1).x, y: this.terrain(this.axle(-1).x) + 3, life: 0.28 });
    const headX = b.x - Math.sin(b.angle) * 34;
    const headY = b.y + Math.cos(b.angle) * 34;
    if (headY < this.terrain(headX)) this.finish();
    if (gas) this.fuel -= (7.5 + spec.accel * 1.4) * dt;
    else if (Math.abs(b.vx) > 20) this.fuel -= 0.45 * dt;
    this.fuel = Math.max(0, this.fuel);
    this.collect();
    this.gates();
    this.heat = Math.max(0, Math.min(1, this.heat + (b.vx > 70 ? 0.45 : -0.35) * dt));
    const chase = 46 + Math.min(220, Math.max(0, b.x) / 22);
    this.storm += chase * dt;
    if (b.x - spec.base < this.storm) this.finish();
    if (this.fuel <= 0 && Math.abs(b.vx) < 16) this.coastT += dt;
    else this.coastT = 0;
    if (this.coastT > 1.35 || b.y < this.terrain(b.x) - 520) this.finish();
    for (const puff of this.dust) puff.life -= dt;
    this.dust = this.dust.filter((puff) => puff.life > 0).slice(-24);
    if (this.brake && !this.wasBrake) this.chirp();
    this.wasBrake = this.brake > 0;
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
        const gain = 1 + Math.floor(this.heat * 3);
        this.bank += gain;
        this.coins += gain;
        this.blip(760, 1100);
      }
    }
  }

  private gates() {
    const b = this.body;
    const from = Math.floor(b.x / 260) - 1;
    const to = from + 4;
    for (let i = from; i <= to; i++) {
      if (i < 2 || this.boosts.has(i) || this.hash(i, 11) < 0.62) continue;
      const x = i * 260 + 30;
      if (Math.abs(x - b.x) > 34) continue;
      this.boosts.add(i);
      b.vx += 110 + this.ranks.engine * 10;
      this.heat = Math.min(1, this.heat + 0.3);
      this.fuel = Math.min(this.maxFuel, this.fuel + 8);
      this.blip(520, 860);
    }
  }

  private zone() {
    const stage = Math.floor(Math.max(0, this.body.x) / 1400);
    const road = [
      { name: "1 Canyon", sky0: "#8ec6ef", sky1: "#f3e2c2", dirt: "#c4a36a", grass: "#7eaf55", deep: "#8b6244", far: "#9aadc0", tree: "#2f6b3a", sun: "#ffe7b0" },
      { name: "2 Pines", sky0: "#6ea0c8", sky1: "#d7e6c4", dirt: "#8d6a42", grass: "#4e8a3c", deep: "#6d4e32", far: "#7f9484", tree: "#1d4a30", sun: "#fff4d2" },
      { name: "3 Switchbacks", sky0: "#d7c39a", sky1: "#efe0c4", dirt: "#b88858", grass: "#8a9a48", deep: "#7a5a34", far: "#b3a48c", tree: "#5a6a32", sun: "#fff1c4" },
      { name: "4 Dusk ridge", sky0: "#3d2b58", sky1: "#e39a68", dirt: "#a86b49", grass: "#6d7a3c", deep: "#7a4a34", far: "#6d5674", tree: "#243024", sun: "#ffb07a" },
      { name: "5 Night cut", sky0: "#101722", sky1: "#24344c", dirt: "#3c4554", grass: "#2d4a38", deep: "#2a3038", far: "#1b2736", tree: "#132018", sun: "#e4ecff" },
      { name: "6 Storm shelf", sky0: "#2a3344", sky1: "#6d7c88", dirt: "#6a6258", grass: "#5d6a48", deep: "#4a433c", far: "#4e5a66", tree: "#2a3328", sun: "#d5dde4" },
      { name: "7 Ice", sky0: "#d5e4ee", sky1: "#f4f7fb", dirt: "#c5d0d8", grass: "#eef3f6", deep: "#8ea0ae", far: "#b7c6d2", tree: "#6d8aa0", sun: "#ffffff" },
      { name: "8 Broken road", sky0: "#4a342c", sky1: "#c47a52", dirt: "#8a4e32", grass: "#6a5a32", deep: "#5a3424", far: "#7a5348", tree: "#3a2a22", sun: "#ffd0a0" },
    ];
    if (stage < road.length) return road[stage];
    const n = stage - road.length;
    const dark = Math.max(8, 22 - n * 2);
    return {
      name: `${stage + 1} High ridge`,
      sky0: `rgb(${dark},${dark + 4},${dark + 16})`,
      sky1: `rgb(${dark + 28},${dark + 18},${dark + 12})`,
      dirt: `rgb(${90 - Math.min(40, n * 4)},${62 - Math.min(24, n * 2)},${48 - Math.min(16, n)})`,
      grass: `rgb(${70 - Math.min(30, n * 3)},${64 - Math.min(20, n)},${40})`,
      deep: "#2a221c",
      far: `rgb(${40 + (n % 5) * 4},${36},${48})`,
      tree: "#1a1814",
      sun: n % 2 === 0 ? "#ffb07a" : "#dfe7ff",
    };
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
      storm: Math.max(0, Math.floor((this.body.x - this.storm) / 10)),
      heat: Math.round(this.heat * 100),
      biome: this.zone().name,
    });
  }

  private terrain(x: number) {
    const travel = Math.max(0, x);
    const hard = Math.min(7, travel / 1400);
    const wave =
      Math.sin(travel * (0.0065 + hard * 0.0018)) * (34 + hard * 26) +
      Math.sin(travel * (0.014 + hard * 0.0045) + 0.8) * (12 + hard * 18) +
      Math.sin(travel * (0.0028 + hard * 0.00035) + 1.4) * (42 + hard * 20);
    const span = 480;
    const chunk = Math.floor(travel / span);
    const along = (travel - chunk * span) / span;
    const kind = this.hash(chunk, 4);
    const bell = Math.sin(along * Math.PI);
    const rise = (18 + hard * 16) * bell;
    const feature = kind > 0.72 ? -rise : kind > 0.38 ? rise * 0.65 : rise * 0.2;
    return 210 + wave * 0.5 + feature;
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
    return Math.min(this.w, this.h) / 210;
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
    const zone = this.zone();
    const sky = ctx.createLinearGradient(0, 0, 0, this.h);
    sky.addColorStop(0, zone.sky0);
    sky.addColorStop(0.62, zone.sky1);
    sky.addColorStop(1, zone.dirt);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, this.w, this.h);
    ctx.fillStyle = zone.sun;
    ctx.beginPath();
    ctx.arc(this.w * 0.78, this.h * 0.16, 26, 0, Math.PI * 2);
    ctx.fill();
    this.drawFar();
    this.drawGround();
    this.drawDrops();
    this.drawGates();
    this.drawTrees();
    for (const puff of this.dust) {
      ctx.globalAlpha = puff.life * 2;
      ctx.fillStyle = "#c4b49a";
      ctx.beginPath();
      ctx.arc(this.sx(puff.x), this.sy(puff.y), 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    this.drawBike();
    this.drawStorm();
    if (this.mode === "ready") {
      ctx.fillStyle = "#1b140c";
      ctx.font = "700 22px Outfit, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Right side gas. Left side brake.", this.w / 2, this.h * 0.2);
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
    ridge(this.zone().far, 0.15, 26, horizon - 8);
    ridge("#7d8b99", 0.28, 34, horizon - 2);
  }

  private drawGround() {
    const ctx = this.ctx;
    const s = this.scale();
    const left = this.camX - (this.viewX + 160) / s;
    const right = this.camX + (this.w - this.viewX + 160) / s;
    ctx.beginPath();
    ctx.moveTo(0, this.h + 40);
    for (let x = left; x <= right; x += 6) ctx.lineTo(this.sx(x), this.sy(this.terrain(x)));
    ctx.lineTo(this.w, this.h + 40);
    ctx.closePath();
    const zone = this.zone();
    const dirt = ctx.createLinearGradient(0, this.h * 0.35, 0, this.h);
    dirt.addColorStop(0, zone.grass);
    dirt.addColorStop(0.14, zone.dirt);
    dirt.addColorStop(1, zone.deep);
    ctx.fillStyle = dirt;
    ctx.fill();
    ctx.beginPath();
    let started = false;
    for (let x = left; x <= right; x += 6) {
      const px = this.sx(x);
      const py = this.sy(this.terrain(x));
      if (!started) {
        ctx.moveTo(px, py);
        started = true;
      } else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = zone.grass;
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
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
    const scale = this.scale();
    const tail = (spec.base * 1.75 + spec.wheel) * scale + 28;
    const nose = (spec.base + spec.wheel) * scale + 48;
    let mid = this.w * 0.42;
    mid = Math.max(tail, Math.min(this.w - nose, mid));
    return { viewX: mid };
  }

  private drawBike() {
    const ctx = this.ctx;
    const spec = this.spec();
    const scale = this.scale();
    const rear = this.axle(-1);
    const front = this.axle(1);
    const rad = spec.wheel * scale;
    const rs = { x: this.sx(rear.x), y: this.sy(rear.y) };
    const fs = { x: this.sx(front.x), y: this.sy(front.y) };
    const midX = (rs.x + fs.x) / 2;
    const midY = (rs.y + fs.y) / 2;
    const angle = Math.atan2(fs.y - rs.y, fs.x - rs.x);
    const base = Math.hypot(fs.x - rs.x, fs.y - rs.y) / 2;
    ctx.save();
    ctx.translate(midX, midY);
    ctx.rotate(angle);
    if (spec.id === "truck") this.drawTruckBody(base, rad);
    else if (spec.id === "jeep") this.drawJeepBody(base, rad);
    else this.drawScramblerBody(base, rad);
    this.drawTire(-base, 0, rad);
    this.drawTire(base, 0, rad);
    ctx.restore();
  }

  private drawScramblerBody(base: number, rad: number) {
    const ctx = this.ctx;
    const s = Math.max(0.9, rad / 16);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.fillStyle = "#b7b1a6";
    ctx.beginPath();
    ctx.ellipse(-base * 1.42, -rad * 0.05, rad * 0.62, rad * 0.22, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#2a241c";
    ctx.beginPath();
    ctx.ellipse(-base * 1.78, rad * 0.02, rad * 0.16, rad * 0.12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#3a332c";
    ctx.lineWidth = 7 * s;
    ctx.beginPath();
    ctx.moveTo(-base, 0);
    ctx.lineTo(-base * 0.05, -rad * 0.9);
    ctx.stroke();
    ctx.strokeStyle = "#e7b04a";
    ctx.lineWidth = 4 * s;
    ctx.beginPath();
    ctx.moveTo(-base * 0.55, -rad * 0.22);
    ctx.lineTo(-base * 0.16, -rad * 1.35);
    ctx.stroke();
    ctx.fillStyle = "#1c1814";
    ctx.beginPath();
    ctx.moveTo(-base * 0.08, -rad * 0.85);
    ctx.lineTo(-base * 0.28, -rad * 1.9);
    ctx.lineTo(base * 0.12, -rad * 1.15);
    ctx.lineTo(base * 0.48, -rad * 0.62);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#343a42";
    ctx.beginPath();
    ctx.roundRect(-base * 0.34, -rad * 1.22, base * 0.7, rad * 0.78, 6 * s);
    ctx.fill();
    ctx.strokeStyle = "#1b140c";
    ctx.lineWidth = 2 * s;
    for (let fin = 0; fin < 4; fin++) {
      const finY = -rad * 1.08 + fin * rad * 0.16;
      ctx.beginPath();
      ctx.moveTo(-base * 0.28, finY);
      ctx.lineTo(base * 0.22, finY);
      ctx.stroke();
    }
    ctx.fillStyle = "#c42722";
    ctx.beginPath();
    ctx.ellipse(-base * 0.02, -rad * 1.95, rad * 1.25, rad * 0.52, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f4efe6";
    ctx.beginPath();
    ctx.roundRect(-rad * 0.05, -rad * 2.18, rad * 0.72, rad * 0.46, 3 * s);
    ctx.fill();
    ctx.fillStyle = "#1b140c";
    ctx.font = `700 ${Math.round(11 * s)}px sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText("7", rad * 0.3, -rad * 1.84);
    ctx.fillStyle = "#16120e";
    ctx.beginPath();
    ctx.ellipse(-base * 0.42, -rad * 1.58, rad * 1.05, rad * 0.26, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#d9d3c8";
    ctx.lineWidth = 5 * s;
    ctx.beginPath();
    ctx.moveTo(base * 0.08, 0);
    ctx.lineTo(base * 0.5, -rad * 2.15);
    ctx.moveTo(base * 0.95, 0);
    ctx.lineTo(base * 0.62, -rad * 2.25);
    ctx.stroke();
    ctx.strokeStyle = "#c42722";
    ctx.lineWidth = 5 * s;
    ctx.beginPath();
    ctx.arc(base, 0, rad * 1.18, -2.35, -0.5);
    ctx.stroke();
    ctx.strokeStyle = "#1b140c";
    ctx.lineWidth = 4 * s;
    ctx.beginPath();
    ctx.moveTo(base * 0.55, -rad * 2.2);
    ctx.lineTo(base * 1.05, -rad * 2.55);
    ctx.stroke();
    ctx.fillStyle = "#f6e7a2";
    ctx.beginPath();
    ctx.arc(base * 0.72, -rad * 1.45, rad * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#c9c3b6";
    ctx.lineWidth = 4 * s;
    ctx.beginPath();
    ctx.arc(-base, 0, rad * 1.15, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    this.rider(s, -base * 0.08, -rad * 1.7);
  }

  private drawJeepBody(base: number, rad: number) {
    const ctx = this.ctx;
    ctx.fillStyle = "#3d7a4a";
    ctx.beginPath();
    ctx.roundRect(-base * 1.15, -rad * 2.3, base * 2.3, rad * 1.7, 8);
    ctx.fill();
    ctx.fillStyle = "#d7eef8";
    ctx.beginPath();
    ctx.moveTo(-base * 0.1, -rad * 2.15);
    ctx.lineTo(base * 0.7, -rad * 2.15);
    ctx.lineTo(base * 0.95, -rad * 1.15);
    ctx.lineTo(-base * 0.1, -rad * 1.15);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#1e3324";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-base, 0);
    ctx.lineTo(base, 0);
    ctx.stroke();
    ctx.fillStyle = "#f4efe6";
    ctx.beginPath();
    ctx.arc(base * 0.85, -rad * 0.7, rad * 0.22, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawTruckBody(base: number, rad: number) {
    const ctx = this.ctx;
    ctx.fillStyle = "#8d96a3";
    ctx.beginPath();
    ctx.roundRect(-base * 1.35, -rad * 1.35, base * 1.5, rad * 1.15, 4);
    ctx.fill();
    ctx.fillStyle = "#2f4f73";
    ctx.beginPath();
    ctx.roundRect(base * 0.05, -rad * 2.5, base * 1.15, rad * 2.3, 5);
    ctx.fill();
    ctx.fillStyle = "#d5e8f5";
    ctx.fillRect(base * 0.35, -rad * 2.15, base * 0.6, rad * 0.7);
    ctx.fillStyle = "#1b140c";
    ctx.fillRect(base * 0.7, -rad * 3.05, 4, rad * 0.6);
  }

  private rider(s: number, x: number, y: number) {
    const ctx = this.ctx;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.fillStyle = "#1b140c";
    ctx.beginPath();
    ctx.moveTo(x - 2 * s, y + 2 * s);
    ctx.lineTo(x - 20 * s, y + 16 * s);
    ctx.lineTo(x - 8 * s, y + 26 * s);
    ctx.lineTo(x + 4 * s, y + 24 * s);
    ctx.lineTo(x - 4 * s, y + 14 * s);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#f7f1e8";
    ctx.beginPath();
    ctx.moveTo(x - 2 * s, y + 2 * s);
    ctx.quadraticCurveTo(x + 16 * s, y - 6 * s, x + 10 * s, y - 24 * s);
    ctx.lineTo(x + 2 * s, y - 20 * s);
    ctx.quadraticCurveTo(x + 4 * s, y - 4 * s, x - 4 * s, y + 6 * s);
    ctx.fill();
    ctx.fillStyle = "#c42722";
    ctx.beginPath();
    ctx.moveTo(x + 2 * s, y - 4 * s);
    ctx.lineTo(x + 10 * s, y - 16 * s);
    ctx.lineTo(x + 6 * s, y - 18 * s);
    ctx.lineTo(x - 1 * s, y - 6 * s);
    ctx.fill();
    ctx.strokeStyle = "#f7f1e8";
    ctx.lineWidth = 5 * s;
    ctx.beginPath();
    ctx.moveTo(x + 8 * s, y - 16 * s);
    ctx.lineTo(x + 32 * s, y - 4 * s);
    ctx.stroke();
    ctx.fillStyle = "#f6b24a";
    ctx.beginPath();
    ctx.arc(x + 12 * s, y - 32 * s, 9 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#1b140c";
    ctx.beginPath();
    ctx.ellipse(x + 16 * s, y - 31 * s, 5 * s, 3.4 * s, 0.25, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawGates() {
    const ctx = this.ctx;
    const from = Math.floor((this.camX - 80) / 260) - 1;
    const to = from + 6;
    for (let i = from; i <= to; i++) {
      if (i < 2 || this.boosts.has(i) || this.hash(i, 11) < 0.62) continue;
      const x = i * 260 + 30;
      const y = this.terrain(x) + 28;
      const px = this.sx(x);
      const py = this.sy(y);
      ctx.strokeStyle = "rgba(246,178,74,0.95)";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(px - 16, this.sy(this.terrain(x)));
      ctx.lineTo(px - 16, py - 18);
      ctx.lineTo(px + 16, py - 18);
      ctx.lineTo(px + 16, this.sy(this.terrain(x)));
      ctx.stroke();
      ctx.fillStyle = "rgba(246,226,160,0.85)";
      ctx.beginPath();
      ctx.arc(px, py - 8, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawStorm() {
    const edge = this.sx(this.storm);
    if (edge <= 0) return;
    const ctx = this.ctx;
    const wash = ctx.createLinearGradient(0, 0, edge, 0);
    wash.addColorStop(0, "rgba(12,10,18,0.78)");
    wash.addColorStop(0.78, "rgba(28,22,40,0.4)");
    wash.addColorStop(1, "rgba(246,178,74,0)");
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, edge, this.h);
    ctx.strokeStyle = "rgba(246,178,74,0.9)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(edge, 0);
    ctx.lineTo(edge, this.h);
    ctx.stroke();
  }

  private drawTire(x: number, y: number, rad: number) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    ctx.arc(0, 0, rad, 0, Math.PI * 2);
    ctx.fillStyle = "#1a1a1a";
    ctx.fill();
    ctx.rotate(this.spin);
    ctx.fillStyle = "#3a3a3a";
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * rad * 0.86, Math.sin(a) * rad * 0.86, rad * 0.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(0, 0, rad * 0.62, 0, Math.PI * 2);
    ctx.fillStyle = "#d9d3c8";
    ctx.fill();
    ctx.strokeStyle = "#2a241c";
    ctx.lineWidth = Math.max(1.5, rad * 0.06);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * rad * 0.16, Math.sin(a) * rad * 0.16);
      ctx.lineTo(Math.cos(a) * rad * 0.55, Math.sin(a) * rad * 0.55);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(0, 0, rad * 0.14, 0, Math.PI * 2);
    ctx.fillStyle = "#e23b32";
    ctx.fill();
    ctx.restore();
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
      const stage = Math.floor(Math.max(0, x) / 1400);
      const tree = this.zone().tree;
      const rock = this.hash(i, 2) < Math.min(0.55, stage * 0.08);
      if (rock) {
        ctx.fillStyle = stage > 5 ? "#d5dee6" : "#8a7560";
        ctx.beginPath();
        ctx.moveTo(px - 10 * s, py);
        ctx.lineTo(px - 4 * s, py - 12 * s);
        ctx.lineTo(px + 12 * s, py);
        ctx.fill();
        continue;
      }
      ctx.fillStyle = "#6b4a32";
      ctx.fillRect(px - 2 * s, py - 16 * s, 4 * s, 16 * s);
      ctx.fillStyle = tree;
      const tall = 28 + Math.min(stage, 6) * 4;
      const spread = (10 + Math.min(stage, 5)) * s;
      ctx.beginPath();
      ctx.moveTo(px, py - (tall + 14) * s);
      ctx.lineTo(px - spread, py - 12 * s);
      ctx.lineTo(px + spread, py - 12 * s);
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
      const tone = this.audio.createGain();
      osc.type = "sawtooth";
      osc.frequency.value = 62;
      tone.gain.value = 0;
      const body = this.audio.createBiquadFilter();
      body.type = "lowpass";
      body.frequency.value = 420;
      osc.connect(body);
      body.connect(tone);
      tone.connect(this.audio.destination);
      osc.start();
      this.engineOsc = osc;
      this.engineGain = tone;
      const seconds = 1;
      const buffer = this.audio.createBuffer(1, this.audio.sampleRate * seconds, this.audio.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const grit = this.audio.createBufferSource();
      grit.buffer = buffer;
      grit.loop = true;
      const dirt = this.audio.createBiquadFilter();
      dirt.type = "lowpass";
      dirt.frequency.value = 320;
      this.tireGain = this.audio.createGain();
      this.tireGain.gain.value = 0;
      grit.connect(dirt);
      dirt.connect(this.tireGain);
      this.tireGain.connect(this.audio.destination);
      const air = this.audio.createBiquadFilter();
      air.type = "bandpass";
      air.frequency.value = 900;
      this.windGain = this.audio.createGain();
      this.windGain.gain.value = 0;
      grit.connect(air);
      air.connect(this.windGain);
      this.windGain.connect(this.audio.destination);
      grit.start();
      this.grit = grit;
    }
  }

  private hum(gas: number, speed: number) {
    if (!this.engineOsc || !this.engineGain || !this.audio) return;
    const now = this.audio.currentTime;
    const rpm = 58 + Math.min(speed, 420) * 0.42 + gas * 78;
    this.engineOsc.frequency.setTargetAtTime(rpm, now, 0.08);
    this.engineGain.gain.setTargetAtTime(gas ? 0.055 : speed > 24 ? 0.022 : 0, now, 0.08);
    this.tireGain?.gain.setTargetAtTime(Math.min(0.045, speed * 0.00012), now, 0.08);
    this.windGain?.gain.setTargetAtTime(Math.min(0.03, speed * 0.00008), now, 0.1);
  }

  private chirp() {
    this.arm();
    const ctx = this.audio;
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 1200;
    osc.type = "square";
    const now = ctx.currentTime;
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(80, now + 0.12);
    gain.gain.setValueAtTime(0.03, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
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
