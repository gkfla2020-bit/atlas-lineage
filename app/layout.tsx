import type { Metadata } from 'next';
import '@xterm/xterm/css/xterm.css';
import '@xyflow/react/dist/style.css';
import './globals.css';

export const metadata: Metadata = {
  title: 'ATLAS Lineage: 1998 Terminal (mockup)',
  description:
    'Where the Daewoo Group companies went, explorable through a 1998-style terminal and a modern lineage graph. Every fact links to a Seoul Economic Daily article.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
