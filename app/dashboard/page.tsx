'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

const games = [
  {
    id: 'zombie-highway',
    title: 'Zombie Highway Survival',
    description: 'Drive through zombie-infested highways. Shoot, collect fuel, and upgrade.',
    status: 'In Development',
    image: '🚗',
  },
  {
    id: 'galaxy-explorer',
    title: 'Galaxy Planet Explorer',
    description: 'Explore planets, collect resources, and unlock new galaxies.',
    status: 'Coming Soon',
    image: '🌌',
  },
  {
    id: 'dino-island',
    title: 'Dinosaur Island Survival',
    description: 'Survive, hunt, build shelters, and escape dangerous dinosaurs.',
    status: 'Coming Soon',
    image: '🦖',
  },
  {
    id: 'deep-sea',
    title: 'Deep Sea Treasure Hunter',
    description: 'Dive into underwater cities, discover treasure, and avoid sharks.',
    status: 'Coming Soon',
    image: '🦈',
  },
  {
    id: 'offroad',
    title: 'Extreme Off-Road Challenge',
    description: 'Climb mountains, cross rivers, and conquer impossible tracks.',
    status: 'Coming Soon',
    image: '🏔️',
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
              className="bg-slate-900 border border-slate-800 rounded-2xl p-6 hover:border-red-500/50 transition group"
            >
              <div className="text-5xl mb-4">{game.image}</div>
              <h3 className="text-xl font-semibold mb-2">{game.title}</h3>
              <p className="text-slate-400 text-sm mb-4">{game.description}</p>
              <div className="flex items-center justify-between">
                <span className={`text-xs px-3 py-1 rounded-full ${
                  game.status === 'In Development'
                    ? 'bg-amber-500/20 text-amber-300'
                    : 'bg-slate-800 text-slate-400'
                }`}>
                  {game.status}
                </span>
                <button
                  className="px-4 py-2 bg-red-600 hover:bg-red-500 rounded-lg text-sm font-medium opacity-0 group-hover:opacity-100 transition"
                  disabled={game.status !== 'In Development'}
                >
                  Play
                </button>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
