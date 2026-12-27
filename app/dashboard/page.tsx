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

export default function Dashboard() {
  const [user, setUser] = useState<{ email: string; name: string } | null>(null);
  const [games, setGames] = useState<Game[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const stored = localStorage.getItem('user');
    if (!stored) {
      router.push('/');
      return;
    }
    setUser(JSON.parse(stored));

    fetch('/api/games')
      .then(res => res.json())
      .then(data => {
        setGames(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [router]);

  const logout = () => {
    localStorage.removeItem('user');
    router.push('/');
  };

  const handlePlay = (game: Game) => {
    if (game.playable && game.play_path) {
      router.push(game.play_path);
    }
  };

  if (!user) return <div className="min-h-screen flex items-center justify-center text-lg">Loading...</div>;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <h1 className="text-xl sm:text-2xl font-black tracking-tight bg-gradient-to-r from-red-500 to-orange-400 bg-clip-text text-transparent">
            DEADLANE
          </h1>
          <div className="flex items-center gap-2 sm:gap-4">
            <span className="text-slate-400 text-xs sm:text-sm hidden sm:inline">{user.email}</span>
            <button
              onClick={logout}
              className="px-3 py-2 text-xs sm:text-sm bg-slate-800 hover:bg-slate-700 rounded-lg transition"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-3 sm:px-4 py-6 sm:py-10">
        <h2 className="text-2xl sm:text-3xl font-bold mb-1">Your Games</h2>
        <p className="text-slate-400 text-sm sm:text-base mb-6 sm:mb-8">Survive the highways. Start with Zombie Highway Survival.</p>

        {loading ? (
          <p className="text-slate-400">Loading games...</p>
        ) : games.length === 0 ? (
          <p className="text-slate-400">No games found. Check database connection.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {games.map((game) => (
              <div
                key={game.id}
                className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden active:border-red-500/70 transition"
              >
                <div className="aspect-video overflow-hidden bg-slate-800">
                  <img
                    src={game.image_url}
                    alt={game.title}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                </div>
                <div className="p-4 sm:p-6">
                  <h3 className="text-lg sm:text-xl font-semibold mb-1 sm:mb-2">{game.title}</h3>
                  <p className="text-slate-400 text-xs sm:text-sm mb-3 sm:mb-4 line-clamp-2">{game.description}</p>
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-xs px-2.5 py-1 rounded-full ${
                      game.playable
                        ? 'bg-green-500/20 text-green-300'
                        : 'bg-slate-800 text-slate-400'
                    }`}>
                      {game.status}
                    </span>
                    <button
                      onClick={() => handlePlay(game)}
                      className={`px-5 py-2.5 rounded-lg text-sm font-medium transition min-w-[80px] ${
                        game.playable
                          ? 'bg-red-600 hover:bg-red-500 text-white'
                          : 'bg-slate-700 text-slate-500 cursor-not-allowed'
                      }`}
                      disabled={!game.playable}
                    >
                      {game.playable ? 'Play' : 'Soon'}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
