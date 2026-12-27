'use client';

import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

export default function PlayPage() {
  const params = useParams();
  const router = useRouter();
  const gameId = params.gameId as string;
  const [user, setUser] = useState<string | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem('user');
    if (!stored) {
      router.push('/');
      return;
    }
    setUser(JSON.parse(stored).email);
  }, [router]);

  if (!user) return null;

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col">
      <header className="border-b border-slate-800 bg-slate-900/50 p-4 flex items-center justify-between">
        <h1 className="text-xl font-black bg-gradient-to-r from-red-500 to-orange-400 bg-clip-text text-transparent">
          DEADLANE
        </h1>
        <button
          onClick={() => router.push('/dashboard')}
          className="px-4 py-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-sm"
        >
          Back to Games
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center p-8">
        <div className="text-center max-w-2xl">
          <h2 className="text-3xl font-bold mb-4">Zombie Highway Survival</h2>
          <p className="text-slate-400 mb-6">
            The full Unity WebGL build is being prepared. The complete game scripts (driving, shooting, zombies, fuel, health, and upgrades) are ready in the repository under zombie-highway-unity/.
          </p>
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8">
            <p className="text-lg mb-2">Prototype ready</p>
            <p className="text-sm text-slate-500">
              Export the Unity project to WebGL and drop the build files here to make it fully playable in the browser.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
