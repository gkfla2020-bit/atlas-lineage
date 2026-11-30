import type { Metadata } from 'next';
import '@xyflow/react/dist/style.css';
import './globals.css';
import { buildBotanicalModel } from '@/lib/botanical/model';
// 숫자는 2026 화면과 같은 계산에서 가져온다(손으로 적지 않는다, #101).
const { counts } = buildBotanicalModel('en');
const paths = counts.live + counts.last + counts.ended + counts.gap;

export const metadata: Metadata = {
  title: 'ATLAS Lineage: what remains after a name disappears',
  description:
    `In 1999 the Daewoo Group was said to be over. Of its ${paths} pieces, ${counts.live} are still here; for ${counts.gap} there is no record of a successor. ` +
    'Read it through a 1998 terminal or the 2026 view. Every Korean fact cites a Seoul Economic Daily article; the 10 U.S. case studies cite SEC filings.',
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
