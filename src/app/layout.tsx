import type { Metadata } from 'next';
import { Barlow_Condensed, Inter } from 'next/font/google';
import './globals.css';
const inter = Inter({ subsets: ['latin'], variable: '--f-body', display: 'swap' });
const display = Barlow_Condensed({ subsets: ['latin'], weight: ['500', '600', '700'], variable: '--f-display', display: 'swap' });
export const metadata: Metadata = { title: 'HEARTH — Nairobi CBD office rentals in 3D', description: 'Explore Nairobi CBD office space in 3D and turn listing photos into cinematic walkthroughs.' };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className={`${inter.variable} ${display.variable}`}><body>{children}</body></html>;
}
