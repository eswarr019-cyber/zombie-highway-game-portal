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
  { id: 'night-shift', title: 'Lantern Night', description: 'One lantern in a black yard. Gather the sparks, keep the flame alive, and burn the red things at the edge of the light.', status: 'Play now', image_url: '/covers/night-shift.jpg', playable: true, play_path: '/play/night-shift' },
  { id: 'ridge-climb', title: 'Ridge Climb', description: 'A 2D hill climb. Fuel, flips, and a garage you come back to.', status: 'Next', image_url: '/covers/ridge-climb.jpg', playable: false, play_path: null },
  { id: 'beat-lane', title: 'Beat Lane', description: 'One tap, on the beat. Miss it and the lane ends.', status: 'Next', image_url: '/covers/beat-lane.jpg', playable: false, play_path: null },
  { id: 'yard-line', title: 'Yard Line', description: 'Keep the path. Place lamps before the next wave crosses the yard.', status: 'Next', image_url: '/covers/yard-line.jpg', playable: false, play_path: null },
  { id: 'cold-deck', title: 'Cold Deck', description: 'A short card run. Build a hand, then spend it before the table turns.', status: 'Next', image_url: '/covers/cold-deck.jpg', playable: false, play_path: null },
];

export default function Dashboard() {
  const [user, setUser] = useState<{ email: string; name: string } | null>(null);
  const [games, setGames] = useState<Game[]>(FALLBACK);
  const [kit, setKit] = useState({ beam: 0, wick: 0, boots: 0, pulse: 0 });
  const [shop, setShop] = useState({ glass: 0, flask: 0, bell: 0, reservoir: 0 });
  const [form, setForm] = useState('round');
  const [coins, setCoins] = useState(0);
  const router = useRouter();

  useEffect(() => {
    const stored = localStorage.getItem('user');
    if (!stored) {
      router.push('/');
      return;
    }
    setUser(JSON.parse(stored));
    setCoins(Number(localStorage.getItem('lantern-purse') || 0));
    setForm(localStorage.getItem('lantern-form') || 'round');
    try {
      setKit({ beam: 0, wick: 0, boots: 0, pulse: 0, ...JSON.parse(localStorage.getItem('lantern-kit') || '{}') });
      setShop({ glass: 0, flask: 0, bell: 0, reservoir: 0, ...JSON.parse(localStorage.getItem('lantern-workshop') || '{}') });
    } catch {
      /* first visit */
    }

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
        <p className="text-[#c8bfb2] text-sm mb-3">Walk with the left stick. Turn the light with the right. Do not let it go out.</p>
        <div className="mb-2 flex flex-wrap gap-1">
          {(
            [
              ['round', 'Round'],
              ['spear', 'Spear'],
              ['halo', 'Halo'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={form === id ? 'h-8 rounded-full bg-[#f6b24a] px-3 text-xs font-semibold text-[#1b140c]' : 'h-8 rounded-full bg-white/10 px-3 text-xs'}
              onClick={() => {
                localStorage.setItem('lantern-form', id);
                setForm(id);
              }}
            >
              {label}
            </button>
          ))}
          {(
            [
              ['glass', 'Glass', 1, 120],
              ['flask', 'Flask', 1, 120],
              ['bell', 'Bell', 1, 120],
              ['reservoir', 'Reservoir', 3, 70],
            ] as const
          ).map(([id, label, max, cost]) => (
            <button
              key={id}
              type="button"
              className="h-8 rounded-full bg-white/10 px-3 text-xs"
              onClick={() => {
                if (shop[id] >= max || coins < cost) return;
                const next = { ...shop, [id]: shop[id] + 1 };
                const left = coins - cost;
                localStorage.setItem('lantern-workshop', JSON.stringify(next));
                localStorage.setItem('lantern-purse', String(left));
                setShop(next);
                setCoins(left);
              }}
            >
              {label} {shop[id]}/{max}
            </button>
          ))}
        </div>
        <div className="mb-6 flex flex-wrap gap-1">
          <span className="mr-1 self-center text-xs text-[#f6b24a]">{coins} coins</span>
          {(
            [
              ['beam', 'Light'],
              ['wick', 'Wick'],
              ['boots', 'Boots'],
              ['pulse', 'Pulse'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className="h-8 rounded-full bg-white/10 px-3 text-xs"
              onClick={() => {
                const cost = 40 + kit[id] * 30;
                if (kit[id] >= 5 || coins < cost) return;
                const next = { ...kit, [id]: kit[id] + 1 };
                const left = coins - cost;
                localStorage.setItem('lantern-kit', JSON.stringify(next));
                localStorage.setItem('lantern-purse', String(left));
                setKit(next);
                setCoins(left);
              }}
            >
              {label} {kit[id]}/5
            </button>
          ))}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {games.map((game) => (
            <div key={game.id} className="bg-[#17131f] border border-white/10 rounded-2xl overflow-hidden">
              <div className="aspect-video overflow-hidden bg-[#241c30]">
                <img src={game.image_url} alt="" className="w-full h-full object-cover" />
              </div>
              <div className="p-4">
                <h3 className="text-lg font-semibold mb-1">{game.title}</h3>
                <p className="text-[#c8bfb2] text-sm mb-3">{game.description}</p>
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-xs px-2.5 py-1 rounded-full ${game.playable ? 'bg-[#f6b24a]/20 text-[#f6b24a]' : 'bg-white/5 text-[#c8bfb2]'}`}>
                    {game.status}
                  </span>
                  <button
                    onClick={() => {
                      if (game.playable && game.play_path) router.push(game.play_path);
                    }}
                    className={`px-5 py-2.5 rounded-lg text-sm font-medium min-w-[80px] ${game.playable ? 'bg-[#f6b24a] text-[#1b140c]' : 'bg-white/10 text-[#c8bfb2]'}`}
                    disabled={!game.playable}
                  >
                    {game.playable ? 'Play' : 'Soon'}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
