import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = { title: 'HEARTH — Nairobi CBD office rentals in 3D', description: 'Explore Nairobi CBD office space in 3D and turn listing photos into cinematic walkthroughs.' };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
