'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

export default function ZombieHighwayPlay() {
  const router = useRouter();
  const [user, setUser] = useState<string | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem('user');
    if (!stored) {
      router.push('/');
      return;
    }
    setUser(JSON.parse(stored).email);
  }, [router]);

  if (!user) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col text-slate-100">
      <header className="border-b border-slate-800 bg-slate-900/80 p-3 sm:p-4 flex items-center justify-between">
        <h1 className="text-lg sm:text-xl font-black bg-gradient-to-r from-red-500 to-orange-400 bg-clip-text text-transparent">
          DEADLANE
        </h1>
        <button
          onClick={() => router.push('/dashboard')}
          className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 rounded-lg text-sm"
        >
          Back
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="text-center max-w-lg w-full">
          <h2 className="text-2xl sm:text-3xl font-bold mb-4">Zombie Highway Survival</h2>
          <p className="text-slate-400 text-sm sm:text-base mb-6 leading-relaxed">
            The full 3D Unity WebGL game is ready in code (driving, shooting, zombies, fuel, health, upgrades) but needs to be exported from Unity and uploaded here.
          </p>
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-8">
            <p className="text-base sm:text-lg font-medium mb-2">Next step</p>
            <p className="text-sm text-slate-400">
              Open the Unity project, export a WebGL build, and place the files in the portal so the game loads directly in this page (works on mobile browsers too).
            </p>
          </div>
          <button
            onClick={() => router.push('/dashboard')}
            className="mt-6 w-full sm:w-auto px-6 py-3 bg-red-600 hover:bg-red-500 active:bg-red-700 rounded-lg font-medium"
          >
            Back to Games
          </button>
        </div>
      </main>
    </div>
  );
}
