import type { Metadata } from 'next';
import './globals.css';
import { Toaster } from 'react-hot-toast';

export const metadata: Metadata = {
  title: 'MediGuard AI — Intelligent Health Navigation',
  description: 'AI-powered healthcare navigation for Africa. Get instant medical guidance in your language.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
        <Toaster position="top-right" toastOptions={{
          style: { background: '#13131f', color: '#f0f0f8', border: '1px solid rgba(255,255,255,0.06)' },
        }} />
      </body>
    </html>
  );
}
