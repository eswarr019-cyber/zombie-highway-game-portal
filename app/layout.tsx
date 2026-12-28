import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Lantern',
  description: 'Short 2D runs for a phone. Start with Night Shift.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
