import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Game Portal',
  description: 'Play high-quality 3D games',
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
