import type { Metadata } from 'next';
import './globals.css';
import { Toaster } from 'sonner';
import BotpressChatbot from '@/components/ui/botpress-chatbot';

export const metadata: Metadata = {
  title: 'InstaRoute - Fleet OS',
  description: 'AI-driven realtime fleet management',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-zinc-950 text-zinc-50 antialiased overflow-hidden">
        {children}
        <Toaster position="bottom-right" theme="dark" />
        
        {/* Ye component background mein safely script load karega */}
        <BotpressChatbot />
      </body>
    </html>
  );
}