import { Poppins, Assistant } from 'next/font/google';
import '@/styles/tokens.css';
import '@/styles/base.css';

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['600', '700'],
  variable: '--font-poppins',
  display: 'swap',
});

const assistant = Assistant({
  subsets: ['latin'],
  weight: ['400', '600', '700'],
  variable: '--font-assistant',
  display: 'swap',
});

export const metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
  title: {
    default: 'SupplyPep',
    template: '%s — SupplyPep',
  },
  description:
    'Carefully selected lab and research supplies, curated packs, and transparent batch documentation.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${poppins.variable} ${assistant.variable}`}>
      <body>{children}</body>
    </html>
  );
}
