import type { Metadata } from 'next';
import '@xyflow/react/dist/style.css';
import './globals.css';

export const metadata: Metadata = {
  title: 'ATLAS Lineage: what remains after a name disappears',
  description:
    'In 1999 the Daewoo Group was said to be over. Eight of its eighteen pieces are still here; five places are empty because there is no record. Read it through a 1998 terminal or the 2026 view. Every fact cites a Seoul Economic Daily article.',
  openGraph: {
    title: 'ATLAS Lineage: what remains after a name disappears',
    description: 'Where did the pieces of the Daewoo Group go? Every line cites a Seoul Economic Daily article.',
    type: 'website',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
