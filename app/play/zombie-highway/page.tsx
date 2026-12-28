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
    <div className="relative h-screen w-screen overflow-hidden bg-black">
      <iframe
        src="/games/zombie-highway/index.html"
        className="absolute inset-0 h-full w-full border-0"
        allow="autoplay; fullscreen"
        title="Zombie Highway Survival"
      />
      <button
        onClick={() => router.push('/dashboard')}
        className="absolute top-2 left-2 z-20 rounded-full bg-black/70 px-3 py-1.5 text-xs font-semibold text-white"
      >
        Back
      </button>
    </div>
  );
}
