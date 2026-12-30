'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

type Game = {
  id: string;
  title: string;
  description: string;
  status: string;
  image_url: string;
  playable: boolean;
  play_path: string | null;
};

const FALLBACK: Game[] = [
  { id: 'night-shift', title: 'Night Shift', description: 'Eyes flare before the rush. Gold caches refill the gun. The night thickens, then breathes.', status: 'Play now', image_url: '/covers/night-shift.jpg', playable: true, play_path: '/play/night-shift' },
  { id: 'ridge-climb', title: 'Ridge Climb', description: 'A storm chases the rear wheel. Hit the gates, keep the heat, and stay ahead.', status: 'Play now', image_url: '/covers/ridge-climb.jpg', playable: true, play_path: '/play/ridge-climb' },
  { id: 'beat-lane', title: 'Beat Lane', description: 'One tap, on the beat. Miss it and the lane ends.', status: 'Next', image_url: '/covers/beat-lane.jpg', playable: false, play_path: null },
  { id: 'yard-line', title: 'Yard Line', description: 'Keep the path. Place lamps before the next wave crosses the yard.', status: 'Next', image_url: '/covers/yard-line.jpg', playable: false, play_path: null },
  { id: 'cold-deck', title: 'Cold Deck', description: 'A short card run. Build a hand, then spend it before the table turns.', status: 'Next', image_url: '/covers/cold-deck.jpg', playable: false, play_path: null },
];

export default function Dashboard() {
  const [user, setUser] = useState<{ email: string; name: string } | null>(null);
  const [games, setGames] = useState<Game[]>(FALLBACK);
  const [contract, setContract] = useState('clear');
  const router = useRouter();

  useEffect(() => {
    const stored = localStorage.getItem('user');
    if (!stored) {
      router.push('/');
      return;
    }
    setUser(JSON.parse(stored));
    setContract(localStorage.getItem('lantern-contract') || 'clear');

    fetch('/api/games')
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data) && data.length > 0 && data.some((game) => game.id === 'night-shift')) {
          setGames(data);
        }
      })
      .catch(() => undefined);
  }, [router]);

  const logout = () => {
    localStorage.removeItem('user');
    router.push('/');
  };

  if (!user) return <div className="min-h-screen flex items-center justify-center text-lg">Loading...</div>;

  return (
    <div className="min-h-screen bg-[#100c18] text-[#f4efe6]">
      <header className="border-b border-white/10 bg-[#100c18]/90 backdrop-blur sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <h1 className="text-2xl font-black tracking-tight text-[#f6b24a]">LANTERN</h1>
          <div className="flex items-center gap-2 sm:gap-4">
            <span className="text-[#c8bfb2] text-xs sm:text-sm hidden sm:inline">{user.email}</span>
            <button onClick={logout} className="px-3 py-2 text-xs sm:text-sm bg-white/10 hover:bg-white/15 rounded-lg transition">
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-3 sm:px-4 py-6">
        <h2 className="text-2xl sm:text-3xl font-bold mb-1">Your runs</h2>
        <p className="text-[#c8bfb2] text-sm mb-3">Five phone games. Night Shift is ready. The rest are next.</p>
        <div className="mb-6 flex flex-wrap gap-1">
          {[
            ['clear', 'Clear'],
            ['fog', 'Foggy'],
            ['scarce', 'Scarce ammo'],
            ['double', 'Double surge'],
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={contract === id ? 'h-8 rounded-full bg-[#f6b24a] px-3 text-xs font-semibold text-[#1b140c]' : 'h-8 rounded-full bg-white/10 px-3 text-xs'}
              onClick={() => {
                localStorage.setItem('lantern-contract', id);
                setContract(id);
              }}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {games.map((game) => {
            const card = game.id === 'ridge-climb'
              ? { ...game, title: 'Ridge Climb', description: 'A storm chases the rear wheel. Hit the gates, keep the heat, and stay ahead.', status: 'Play now', playable: true, play_path: '/play/ridge-climb' }
              : game;
            return (
            <div key={card.id} className="bg-[#17131f] border border-white/10 rounded-2xl overflow-hidden">
              <div className="aspect-video overflow-hidden bg-[#241c30]">
                <img src={card.image_url} alt="" className="w-full h-full object-cover" />
              </div>
              <div className="p-4">
                <h3 className="text-lg font-semibold mb-1">{card.title}</h3>
                <p className="text-[#c8bfb2] text-sm mb-3">{card.description}</p>
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-xs px-2.5 py-1 rounded-full ${card.playable ? 'bg-[#f6b24a]/20 text-[#f6b24a]' : 'bg-white/5 text-[#c8bfb2]'}`}>
                    {card.status}
                  </span>
                  <button
                    onClick={() => {
                      if (card.playable && card.play_path) router.push(card.play_path);
                    }}
                    className={`px-5 py-2.5 rounded-lg text-sm font-medium min-w-[80px] ${card.playable ? 'bg-[#f6b24a] text-[#1b140c]' : 'bg-white/10 text-[#c8bfb2]'}`}
                    disabled={!card.playable}
                  >
                    {card.playable ? 'Play' : 'Soon'}
                  </button>
                </div>
              </div>
            </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}
