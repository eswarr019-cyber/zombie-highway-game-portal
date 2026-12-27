'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

const games = [
  {
    id: 'zombie-highway',
    title: 'Zombie Highway Survival',
    description: 'Drive through zombie-infested highways. Shoot, collect fuel, and upgrade.',
    status: 'Play Now',
    image: '/games/zombie-highway.jpg',
    playable: true,
  },
  {
    id: 'galaxy-explorer',
    title: 'Galaxy Planet Explorer',
    description: 'Explore planets, collect resources, and unlock new galaxies.',
    status: 'Coming Soon',
    image: '/games/galaxy.jpg',
    playable: false,
  },
  {
    id: 'dino-island',
    title: 'Dinosaur Island Survival',
    description: 'Survive, hunt, build shelters, and escape dangerous dinosaurs.',
    status: 'Coming Soon',
    image: '/games/dino.jpg',
    playable: false,
  },
  {
    id: 'deep-sea',
    title: 'Deep Sea Treasure Hunter',
    description: 'Dive into underwater cities, discover treasure, and avoid sharks.',
    status: 'Coming Soon',
    image: '/games/deepsea.jpg',
    playable: false,
  },
  {
    id: 'offroad',
    title: 'Extreme Off-Road Challenge',
    description: 'Climb mountains, cross rivers, and conquer impossible tracks.',
    status: 'Coming Soon',
    image: '/games/offroad.jpg',
    playable: false,
  },
];

export default function Dashboard() {
  const [user, setUser] = useState<{ email: string; name: string } | null>(null);
  const router = useRouter();

  useEffect(() => {
    const stored = localStorage.getItem('user');
    if (!stored) {
      router.push('/');
      return;
    }
    setUser(JSON.parse(stored));
  }, [router]);

  const logout = () => {
    localStorage.removeItem('user');
    router.push('/');
  };

  const handlePlay = (gameId: string, playable: boolean) => {
    if (playable) {
      router.push('/play/zombie-highway');
    }
  };

  if (!user) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;

  return (
    <div className="min-h-screen bg-slate-950">
      <header className="border-b border-slate-800 bg-slate-900/50 backdrop-blur sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-2xl font-black tracking-tight bg-gradient-to-r from-red-500 to-orange-400 bg-clip-text text-transparent">
            DEADLANE
          </h1>
          <div className="flex items-center gap-4">
            <span className="text-slate-400 text-sm">{user.email}</span>
            <button
              onClick={logout}
              className="px-4 py-2 text-sm bg-slate-800 hover:bg-slate-700 rounded-lg transition"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-10">
        <h2 className="text-3xl font-bold mb-2">Your Games</h2>
        <p className="text-slate-400 mb-8">Survive the highways. Start with Zombie Highway Survival.</p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {games.map((game) => (
            <div
              key={game.id}
              className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden hover:border-red-500/50 transition group"
            >
              <div className="aspect-video overflow-hidden">
                <img
                  src={game.image}
                  alt={game.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                />
              </div>
              <div className="p-6">
                <h3 className="text-xl font-semibold mb-2">{game.title}</h3>
                <p className="text-slate-400 text-sm mb-4">{game.description}</p>
                <div className="flex items-center justify-between">
                  <span className={`text-xs px-3 py-1 rounded-full ${
                    game.playable
                      ? 'bg-green-500/20 text-green-300'
                      : 'bg-slate-800 text-slate-400'
                  }`}>
                    {game.status}
                  </span>
                  <button
                    onClick={() => handlePlay(game.id, game.playable)}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
                      game.playable
                        ? 'bg-red-600 hover:bg-red-500 opacity-100'
                        : 'bg-slate-700 text-slate-500 cursor-not-allowed opacity-0 group-hover:opacity-100'
                    }`}
                    disabled={!game.playable}
                  >
                    Play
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
