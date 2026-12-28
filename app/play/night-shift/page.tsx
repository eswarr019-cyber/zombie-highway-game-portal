'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { NightShift, type GroundCard, type GunCard, type NightHud, type Offer, type ShiftReport } from './engine';

function WalkStick({ onMove }: { onMove: (x: number, y: number) => void }) {
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const active = useRef(-1);
  const reach = 36;
  const place = (clientX: number, clientY: number, box: DOMRect) => {
    const cx = box.left + box.width / 2;
    const cy = box.top + box.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const mag = Math.hypot(dx, dy) || 1;
    const used = Math.min(mag, reach);
    dx = (dx / mag) * used;
    dy = (dy / mag) * used;
    setKnob({ x: dx, y: dy });
    onMove(dx / reach, dy / reach);
  };
  const release = () => {
    active.current = -1;
    setKnob({ x: 0, y: 0 });
    onMove(0, 0);
  };
  return (
    <div
      className="pointer-events-auto absolute bottom-8 left-4 flex h-28 w-28 touch-none items-center justify-center rounded-full border border-[#f6b24a]/60 bg-black/50 shadow-[0_0_28px_rgba(246,178,74,0.28)]"
      onPointerDown={(event) => {
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        active.current = event.pointerId;
        place(event.clientX, event.clientY, event.currentTarget.getBoundingClientRect());
      }}
      onPointerMove={(event) => {
        if (event.pointerId !== active.current) return;
        place(event.clientX, event.clientY, event.currentTarget.getBoundingClientRect());
      }}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <span className="pointer-events-none absolute text-[10px] tracking-[0.16em] text-[#f6b24a]/80">WALK</span>
      <span
        className="pointer-events-none absolute h-12 w-12 rounded-full bg-[#f6b24a] shadow-[0_6px_16px_rgba(0,0,0,0.45)]"
        style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
      />
    </div>
  );
}

export default function NightShiftPage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<NightShift | null>(null);
  const router = useRouter();
  const [hud, setHud] = useState<NightHud | null>(null);
  const [offers, setOffers] = useState<Offer[] | null>(null);
  const [paused, setPaused] = useState(false);
  const [best, setBest] = useState(0);
  const [run, setRun] = useState(0);
  const [over, setOver] = useState<ShiftReport | null>(null);
  const [shop, setShop] = useState<GunCard[] | null>(null);
  const [grounds, setGrounds] = useState<GroundCard[] | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem('user');
    if (!stored) router.push('/');
    const email = stored ? (JSON.parse(stored) as { email?: string }).email || '' : '';
    const localBest = Number(localStorage.getItem('lantern-night-best') || 0);
    setBest(localBest);
    if (email) {
      fetch(`/api/runs?game=night-shift&email=${encodeURIComponent(email)}`)
        .then((res) => res.json())
        .then((data) => {
          if (typeof data.best === 'number') setBest((current) => Math.max(current, data.best));
        })
        .catch(() => undefined);
    }
  }, [router]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const game = new NightShift(canvas, {
      onHud: setHud,
      onPick: setOffers,
      onOver: (result) => {
        setOver(result);
        const storedBest = Number(localStorage.getItem('lantern-night-best') || 0);
        if (result.score > storedBest) localStorage.setItem('lantern-night-best', String(result.score));
        setBest((current) => Math.max(current, result.score));
        const user = localStorage.getItem('user');
        const email = user ? (JSON.parse(user) as { email?: string }).email : '';
        if (!email) return;
        void fetch('/api/runs', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ gameId: 'night-shift', email, score: result.score, kills: result.kills, seconds: result.seconds }),
        });
      },
    });
    gameRef.current = game;
    return () => game.dispose();
  }, [run]);

  const minutes = hud ? `${Math.floor(hud.time / 60)}:${String(Math.floor(hud.time % 60)).padStart(2, '0')}` : '0:00';

  return (
    <div className="fixed inset-0 bg-[#100c18] text-[#f4efe6]">
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full touch-none" />
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute top-3 right-3 left-3 flex items-start justify-between gap-3">
          <div className="rounded-xl bg-black/55 px-3 py-2">
            <p className="text-3xl leading-none font-black">{minutes}</p>
            <p className="text-[11px] text-[#c8bfb2]">{hud?.phase ?? 'Quiet'} · {hud?.place ?? 'Black Jungle'}</p>
            <p className="text-[11px] text-[#c8bfb2]">{hud?.kills ?? 0} cleared · {hud?.coins ?? 0} coins · {Math.round((hud?.battery ?? 1) * 100)}% lamp</p>
            <div className="mt-1 h-1.5 w-28 overflow-hidden rounded-full bg-white/15">
              <div className="h-full bg-[#e85d4c]" style={{ width: `${Math.round(((hud?.hp ?? 0) / (hud?.maxHp || 1)) * 100)}%` }} />
            </div>
            <div className="mt-1 h-1.5 w-28 overflow-hidden rounded-full bg-white/15">
              <div className="h-full bg-[#f6b24a]" style={{ width: `${Math.round(((hud?.xp ?? 0) / (hud?.xpNeed || 1)) * 100)}%` }} />
            </div>
          </div>
          <div className="flex flex-col items-end">
          <button
            type="button"
            className="pointer-events-auto h-11 rounded-xl bg-black/55 px-4 text-sm font-semibold"
            onClick={() => {
              if (paused) {
                gameRef.current?.resume();
                setPaused(false);
              } else {
                gameRef.current?.pause();
                setPaused(true);
              }
            }}
          >
            {paused ? 'Resume' : 'Pause'}
          </button>
          <button
            type="button"
            className="pointer-events-auto mt-2 h-11 rounded-xl bg-black/55 px-4 text-sm font-semibold"
            onClick={() => setGrounds(gameRef.current?.grounds() ?? [])}
          >
            Ground
          </button>
          </div>
        </div>
          <WalkStick onMove={(x, y) => gameRef.current?.nudge(x, y)} />
          <div className="pointer-events-auto absolute right-2 bottom-44 flex max-w-[11rem] flex-wrap justify-end gap-1">
            {(
              [
                ['Lamp', () => gameRef.current?.toggleLamp(), hud?.lamp ? 'On' : 'Off'],
                [hud?.wide ? 'Wide' : 'Focus', () => gameRef.current?.toggleBeam(), ''],
                ['Kit', () => gameRef.current?.useKit(), String(hud?.kits ?? 0)],
                ['Flare', () => gameRef.current?.useFlare(), String(hud?.flares ?? 0)],
                ['Wire', () => gameRef.current?.useWire(), String(hud?.wires ?? 0)],
                [hud?.muted ? 'Muted' : 'Sound', () => gameRef.current?.toggleMute(), ''],
              ] as const
            ).map(([label, run, extra]) => (
              <button key={label} type="button" className="h-8 rounded-full bg-black/70 px-2 text-[11px] font-semibold" onClick={run}>
                {label}{extra ? ` ${extra}` : ''}
              </button>
            ))}
          </div>
          <div
            className="pointer-events-none absolute right-3 bottom-24 h-16 w-16 rounded-full p-[3px]"
            style={{ background: `conic-gradient(#fff ${Math.round(((hud?.ammo ?? 0) / (hud?.mag || 1)) * 100)}%, rgba(255,255,255,0.18) 0)` }}
          >
          <button
            type="button"
            className="pointer-events-auto h-full w-full touch-none rounded-full bg-[#e85d4c] text-sm font-semibold text-white"
            onPointerDown={(event) => {
              event.preventDefault();
              gameRef.current?.setFiring(true);
            }}
            onPointerUp={() => gameRef.current?.setFiring(false)}
            onPointerLeave={() => gameRef.current?.setFiring(false)}
            onPointerCancel={() => gameRef.current?.setFiring(false)}
          >
            Fire
          </button>
          </div>
          <button
            type="button"
            className="pointer-events-auto absolute bottom-8 left-1/2 h-14 -translate-x-1/2 touch-none rounded-full bg-[#7dcea0] px-5 text-sm font-semibold text-[#102018]"
            onPointerDown={(event) => {
              event.preventDefault();
              gameRef.current?.collect();
            }}
          >
            Collect
          </button>
          <button
            type="button"
            className="pointer-events-auto absolute right-3 bottom-6 flex h-14 min-w-[5.8rem] flex-col items-center justify-center rounded-full bg-[#f6b24a] px-3 text-sm leading-none font-semibold text-[#1b140c]"
            onClick={() => setShop(gameRef.current?.catalog() ?? [])}
          >
            {hud?.gunName ?? 'Pistol'}
            <span className="mt-0.5 block text-[10px] font-medium">{hud?.reloading ? 'Reloading' : hud?.trigger === 'auto' ? 'Hold' : 'Tap once'}</span>
          </button>
      </div>
      {shop ? (
        <div className="absolute inset-0 z-20 flex items-end justify-center bg-black/55 p-4">
          <section className="max-h-[70dvh] w-full max-w-md overflow-auto rounded-2xl border border-white/10 bg-[#17131f] p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-3xl font-black">Gun rack</h2>
              <p className="text-sm text-[#f6b24a]">{hud?.coins ?? 0} coins</p>
            </div>
            <div className="mt-3 grid gap-2">
              {shop.map((gun) => (
                <button
                  key={gun.id}
                  type="button"
                  className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-left"
                  onClick={() => {
                    gameRef.current?.buy(gun.id);
                    setShop(gameRef.current?.catalog() ?? []);
                  }}
                >
                  <span className="block font-semibold">{gun.name} · {gun.owned ? 'Equip' : `${gun.price} coins`}</span>
                  <span className="text-sm text-[#c8bfb2]">{gun.detail}</span>
                </button>
              ))}
            </div>
            <button type="button" className="mt-3 h-11 w-full rounded-xl bg-white/10" onClick={() => setShop(null)}>Close</button>
          </section>
        </div>
      ) : null}
      {grounds ? (
        <div className="absolute inset-0 z-20 flex items-end justify-center bg-black/55 p-4">
          <section className="w-full max-w-md rounded-2xl border border-white/10 bg-[#17131f] p-4">
            <h2 className="text-3xl font-black">Ground</h2>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {grounds.map((ground) => (
                <button
                  key={ground.id}
                  type="button"
                  className="rounded-xl border border-white/10 bg-white/5 px-3 py-3 text-left text-sm font-semibold"
                  onClick={() => {
                    gameRef.current?.setGround(ground.id);
                    setGrounds(null);
                  }}
                >
                  {ground.name}
                </button>
              ))}
            </div>
          </section>
        </div>
      ) : null}
      {offers ? (
        <div className="absolute inset-0 z-20 flex items-end justify-center bg-black/45 p-4">
          <section className="w-full max-w-md rounded-2xl border border-white/10 bg-[#17131f] p-4">
            <h2 className="text-3xl font-black">The wick grows</h2>
            <div className="mt-3 grid gap-2">
              {offers.map((offer) => (
                <button
                  key={offer.id}
                  type="button"
                  className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-left"
                  onClick={() => {
                    gameRef.current?.choose(offer.id);
                    setOffers(null);
                  }}
                >
                  <span className="block font-semibold">{offer.name}</span>
                  <span className="text-sm text-[#c8bfb2]">{offer.detail}</span>
                </button>
              ))}
            </div>
          </section>
        </div>
      ) : null}
      {over ? (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/55 p-4">
          <section className="w-full max-w-sm rounded-2xl border border-white/10 bg-[#17131f] p-5 text-center">
            <p className="text-xs tracking-[0.18em] text-[#f6b24a]">SHIFT OVER</p>
            <h2 className="text-5xl font-black">{over.score}</h2>
            <p className="text-sm text-[#c8bfb2]">{over.seconds}s · {over.kills} cleared · {over.accuracy}% hits · best {Math.max(best, over.score)}</p>
            <p className="mt-2 text-xs text-[#c8bfb2]">Wolves {over.wolves} · Bats {over.bats} · Boars {over.boars}</p>
            <p className="text-xs text-[#c8bfb2]">Streak {over.streak} · Close calls {over.closeCalls} · {over.contract}</p>
            <button type="button" className="mt-4 h-12 w-full rounded-xl bg-[#f6b24a] font-semibold text-[#1b140c]" onClick={() => { setOver(null); setOffers(null); setPaused(false); setShop(null); setRun((value) => value + 1); }}>
              Retry
            </button>
            <button type="button" className="mt-2 h-12 w-full rounded-xl border border-white/10 font-semibold" onClick={() => router.push('/dashboard')}>
              Back
            </button>
          </section>
        </div>
      ) : null}
    </div>
  );
}
