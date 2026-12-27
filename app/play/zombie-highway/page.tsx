'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

export default function ZombieHighwayPlay() {
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem('user');
    if (!stored) {
      router.push('/');
      return;
    }
    setReady(true);
  }, [router]);

  if (!ready) return <div className="min-h-screen flex items-center justify-center bg-black text-white">Loading...</div>;

  return (
    <div className="min-h-screen bg-black flex flex-col">
      <header className="absolute top-0 left-0 right-0 z-10 p-3 flex justify-between items-center bg-black/40 backdrop-blur">
        <span className="font-black text-transparent bg-clip-text bg-gradient-to-r from-red-500 to-orange-400 text-lg">
          DEADLANE
        </span>
        <button
          onClick={() => router.push('/dashboard')}
          className="px-4 py-2 bg-slate-800/80 hover:bg-slate-700 rounded-lg text-sm text-white"
        >
          Back
        </button>
      </header>

      <iframe
        src="/games/zombie-highway/index.html"
        className="flex-1 w-full h-screen border-0"
        allow="fullscreen"
        title="Zombie Highway Survival"
      />
    </div>
  );
}
