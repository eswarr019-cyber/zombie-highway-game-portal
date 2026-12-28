'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { LanternGame, type LanternHud, type LanternOffer, type RunReport } from './lantern';

const BEST_KEY = 'lantern-night-best';

function WalkStick({ label, className, onMove }: { label: string; className: string; onMove: (x: number, y: number) => void }) {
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
      className={`pointer-events-auto absolute bottom-6 flex h-28 w-28 touch-none items-center justify-center rounded-full border border-[#f6b24a]/60 bg-black/50 ${className}`}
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
      <span className="pointer-events-none absolute text-[10px] tracking-[0.16em] text-[#f6b24a]/80">{label}</span>
      <span className="pointer-events-none absolute h-12 w-12 rounded-full bg-[#f6b24a]" style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }} />
    </div>
  );
}

export default function NightShiftPage() {
  const router = useRouter();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<LanternGame | null>(null);
  const [hud, setHud] = useState<LanternHud | null>(null);
  const [offers, setOffers] = useState<LanternOffer[] | null>(null);
  const [paused, setPaused] = useState(false);
  const [over, setOver] = useState<RunReport | null>(null);
  const [best, setBest] = useState(0);
  const [run, setRun] = useState(0);

  useEffect(() => {
    setBest(Number(localStorage.getItem(BEST_KEY) || 0));
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const game = new LanternGame(canvas, {
      onHud: setHud,
      onOffer: setOffers,
      onOver: (result) => {
        setOver(result);
        const stored = Number(localStorage.getItem(BEST_KEY) || 0);
        if (result.score > stored) {
          localStorage.setItem(BEST_KEY, String(result.score));
          setBest(result.score);
        }
      },
    });
    gameRef.current = game;
    const aim = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      const rect = canvas.getBoundingClientRect();
      game.aimScreen(event.clientX - rect.left, event.clientY - rect.top);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setPaused((value) => {
          if (value) game.resume();
          else game.pause();
          return !value;
        });
      }
    };
    window.addEventListener('pointermove', aim);
    window.addEventListener('keydown', onKey);
    return () => {
      game.dispose();
      window.removeEventListener('pointermove', aim);
      window.removeEventListener('keydown', onKey);
    };
  }, [run]);

  const minutes = hud ? `${Math.floor(hud.time / 60)}:${String(Math.floor(hud.time % 60)).padStart(2, '0')}` : '0:00';

  return (
    <div className="fixed inset-0 z-10 bg-[#070b14] text-[#f4efe6]">
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full touch-none" />
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute top-3 right-3 left-3 flex items-start justify-between gap-3">
          <div className="rounded-xl bg-black/55 px-3 py-2">
            <p className="text-3xl font-black leading-none">{hud?.score ?? 0}</p>
            <p className="text-[11px] text-[#c8bfb2]">
              {minutes} · {hud?.form ?? 'Round'} · tier {hud?.tier ?? 1} · x{hud?.combo ?? 1}
            </p>
            <p className="text-[11px] text-[#ffe08a]">Ember {hud?.ember ?? 0} · Oil {hud?.oil ?? 0} · Pulse {hud?.pulseRank ?? 0}</p>
            <p className="text-[11px] text-[#f6b24a]">{hud?.mission ?? 'Gather sparks'}</p>
            <div className="mt-1 h-1.5 w-28 overflow-hidden rounded-full bg-white/15">
              <div className="h-full bg-[#f6b24a]" style={{ width: `${Math.round((hud?.missionPct ?? 0) * 100)}%` }} />
            </div>
            <div className="mt-1 h-1.5 w-28 overflow-hidden rounded-full bg-white/15">
              <div className="h-full bg-[#ffe08a]" style={{ width: `${Math.round(((hud?.energy ?? 0) / (hud?.maxEnergy || 1)) * 100)}%` }} />
            </div>
          </div>
          <button
            type="button"
            className="pointer-events-auto h-10 rounded-full bg-black/60 px-4 text-sm"
            onClick={() => {
              if (paused) gameRef.current?.resume();
              else gameRef.current?.pause();
              setPaused((value) => !value);
            }}
          >
            {paused ? 'Resume' : 'Pause'}
          </button>
        </div>
        <WalkStick label="WALK" className="left-4" onMove={(x, y) => gameRef.current?.nudge(x, y)} />
        <WalkStick label="LIGHT" className="right-4" onMove={(x, y) => gameRef.current?.steer(x, y)} />
        <button
          type="button"
          className="pointer-events-auto absolute bottom-10 left-1/2 h-16 w-16 -translate-x-1/2 rounded-full p-[3px]"
          style={{ background: `conic-gradient(#fff6d0 ${Math.round((hud?.ready ?? 0) * 100)}%, rgba(255,255,255,0.15) 0)` }}
          onPointerDown={(event) => {
            event.preventDefault();
            gameRef.current?.pulse();
          }}
        >
          <span className="flex h-full w-full items-center justify-center rounded-full bg-[#f6b24a] text-xs font-semibold text-[#1b140c]">Pulse</span>
        </button>
      </div>
      {paused && !over && !offers ? (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/50">
          <p className="text-5xl font-black">Paused</p>
        </div>
      ) : null}
      {offers ? (
        <div className="absolute inset-0 z-20 flex items-end justify-center bg-black/45 p-4">
          <section className="w-full max-w-md rounded-2xl border border-white/10 bg-[#121826] p-4">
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
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/60 p-4">
          <section className="w-full max-w-sm rounded-2xl border border-white/10 bg-[#121826] p-5 text-center">
            <p className="text-xs tracking-[0.18em] text-[#f6b24a]">THE LIGHT DIED</p>
            <h2 className="text-5xl font-black">{over.score}</h2>
            <p className="text-sm text-[#c8bfb2]">
              {over.seconds}s · {over.orbs} sparks · {over.burned} burned
            </p>
            <p className="mt-1 text-xs text-[#c8bfb2]">
              Best chain x{over.bestCombo} · {over.coins} coins · best {Math.max(best, over.score)}
            </p>
            <button
              type="button"
              className="mt-4 h-12 w-full rounded-xl bg-[#f6b24a] font-semibold text-[#1b140c]"
              onClick={() => {
                setOver(null);
                setOffers(null);
                setPaused(false);
                setRun((value) => value + 1);
              }}
            >
              Again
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
