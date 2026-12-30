'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { RidgeClimb, RIDGE_UPGRADE_COST, RIDGE_VEHICLES, type GarageCard, type RidgeHud, type RidgeReport } from './engine';

export default function RidgePage() {
  const router = useRouter();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<RidgeClimb | null>(null);
  const [hud, setHud] = useState<RidgeHud | null>(null);
  const [over, setOver] = useState<RidgeReport | null>(null);
  const [garage, setGarage] = useState<GarageCard | null>(null);
  const [paused, setPaused] = useState(false);
  const [run, setRun] = useState(0);
  const [gasOn, setGasOn] = useState(false);
  const [brakeOn, setBrakeOn] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem('user');
    if (!stored) router.push('/');
  }, [router]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const game = new RidgeClimb(canvas, {
      onHud: setHud,
      onOver: (result) => {
        setOver(result);
        const user = localStorage.getItem('user');
        const email = user ? (JSON.parse(user) as { email?: string }).email : '';
        if (!email) return;
        void fetch('/api/runs', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ gameId: 'ridge-climb', email, score: result.distance, kills: result.flips, seconds: result.coins }),
        });
      },
    });
    gameRef.current = game;
    return () => game.dispose();
  }, [run]);

  const fuel = Math.round(((hud?.fuel ?? 0) / (hud?.maxFuel || 1)) * 100);

  return (
    <div className="fixed inset-0 z-10 bg-[#d7ecf8] text-[#1b140c]">
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full touch-none" />
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute top-3 right-3 left-3 flex items-start justify-between">
          <div className="rounded-xl bg-black/55 px-3 py-2 text-[#f4efe6]">
            <p className="text-3xl font-black leading-none">{hud?.distance ?? 0}m</p>
            <p className="text-[11px] text-[#c8bfb2]">{hud?.biome ?? 'Canyon'} · storm {hud?.storm ?? 0}m · heat {hud?.heat ?? 0}</p>
            <p className="text-[11px] text-[#f6b24a]">{hud?.coins ?? 0} coins · best {hud?.best ?? 0}m</p>
            <div className="mt-1 h-1.5 w-28 overflow-hidden rounded-full bg-white/15">
              <div className="h-full bg-[#e85d4c]" style={{ width: `${fuel}%` }} />
            </div>
          </div>
          <div className="flex flex-col items-end gap-2">
            <button type="button" className="pointer-events-auto h-10 rounded-full bg-black/60 px-4 text-sm text-[#f4efe6]" onClick={() => { if (paused) gameRef.current?.resume(); else gameRef.current?.pause(); setPaused((value) => !value); }}>{paused ? 'Resume' : 'Pause'}</button>
            <button type="button" className="pointer-events-auto h-10 rounded-full bg-black/60 px-4 text-sm text-[#f4efe6]" onClick={() => { gameRef.current?.pause(); setPaused(true); setGarage(gameRef.current?.garage() ?? null); }}>Garage</button>
          </div>
        </div>
        <button type="button" aria-label="Brake" className={`pointer-events-auto absolute bottom-6 left-4 flex h-24 w-24 touch-none select-none flex-col items-center justify-center rounded-[1.6rem] border-4 text-white shadow-[0_8px_0_#111820] transition-transform ${brakeOn ? 'translate-y-1 scale-95 border-white bg-[#3d5168] shadow-[0_3px_0_#111820]' : 'border-[#9eb0c4] bg-[#243044]'}`} onPointerDown={(event) => { event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); setBrakeOn(true); gameRef.current?.setBrake(1); }} onPointerUp={() => { setBrakeOn(false); gameRef.current?.setBrake(0); }} onPointerCancel={() => { setBrakeOn(false); gameRef.current?.setBrake(0); }}>
          <span className="text-3xl leading-none">▮</span>
          <span className="text-[11px] font-bold tracking-[0.16em]">BRAKE</span>
        </button>
        <button type="button" aria-label="Gas" className={`pointer-events-auto absolute right-4 bottom-6 flex h-28 w-28 touch-none select-none flex-col items-center justify-center rounded-[1.8rem] border-4 text-white shadow-[0_8px_0_#8a2418] transition-transform ${gasOn ? 'translate-y-1 scale-95 border-white bg-[#ff6a45] shadow-[0_3px_0_#8a2418]' : 'border-[#ffd0c2] bg-[#e23b32]'}`} onPointerDown={(event) => { event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); setGasOn(true); gameRef.current?.setGas(1); }} onPointerUp={() => { setGasOn(false); gameRef.current?.setGas(0); }} onPointerCancel={() => { setGasOn(false); gameRef.current?.setGas(0); }}>
          <span className="text-4xl leading-none">▲</span>
          <span className="text-xs font-bold tracking-[0.16em]">GAS</span>
        </button>
      </div>
      {garage ? (
        <div className="absolute inset-0 z-20 flex items-end justify-center bg-black/50 p-4">
          <section className="max-h-[74dvh] w-full max-w-md overflow-auto rounded-2xl bg-[#17131f] p-4 text-[#f4efe6]">
            <div className="flex items-center justify-between"><h2 className="text-3xl font-black">Garage</h2><p className="text-sm text-[#f6b24a]">{garage.coins} coins</p></div>
            <div className="mt-3 grid gap-2">
              {RIDGE_VEHICLES.map((item) => (
                <button key={item.id} type="button" className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-left" onClick={() => { gameRef.current?.buy(item.id); setGarage(gameRef.current?.garage() ?? null); }}>
                  <span className="block font-semibold">{item.name} · {garage.owned.includes(item.id) ? (garage.vehicle === item.id ? 'Driving' : 'Take it') : `${item.price} coins`}</span>
                </button>
              ))}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {([['engine', 'Engine'], ['tank', 'Tank'], ['tires', 'Tires'], ['shocks', 'Shocks']] as const).map(([id, label]) => (
                <button key={id} type="button" className="rounded-xl bg-white/10 px-3 py-3 text-left text-sm" onClick={() => { gameRef.current?.buy(id); setGarage(gameRef.current?.garage() ?? null); }}>
                  {label} {garage[id]}/5
                  <span className="block text-[#c8bfb2]">{garage[id] >= 5 ? 'Max' : `${RIDGE_UPGRADE_COST[garage[id]]} coins`}</span>
                </button>
              ))}
            </div>
            <button type="button" className="mt-3 h-11 w-full rounded-xl bg-[#f6b24a] font-semibold text-[#1b140c]" onClick={() => { setGarage(null); gameRef.current?.resume(); setPaused(false); }}>Close</button>
          </section>
        </div>
      ) : null}
      {over ? (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/55 p-4">
          <section className="w-full max-w-sm rounded-2xl bg-[#17131f] p-5 text-center text-[#f4efe6]">
            <p className="text-xs tracking-[0.18em] text-[#f6b24a]">RIDGE ENDED</p>
            <h2 className="text-5xl font-black">{over.distance}m</h2>
            <p className="text-sm text-[#c8bfb2]">{over.flips} flips · {over.coins} coins picked up · best {over.best}m</p>
            <button type="button" className="mt-4 h-12 w-full rounded-xl bg-[#f6b24a] font-semibold text-[#1b140c]" onClick={() => { setOver(null); setPaused(false); setRun((value) => value + 1); }}>Again</button>
            <button type="button" className="mt-2 h-12 w-full rounded-xl border border-white/10 font-semibold" onClick={() => router.push('/dashboard')}>Back</button>
          </section>
        </div>
      ) : null}
    </div>
  );
}
