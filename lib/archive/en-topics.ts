/**
 * en.sedaily.com 사이트맵 제목·주소를 이 아카이브의 회사에 잇는 규칙(v4, 2026-11-29).
 * 제목이나 주소에 지금 이름(또는 1998 이름)이 그대로 있을 때만 잇는다. 뜻을 짐작하지 않는다.
 * `company`는 앱의 회사 key(daewoo.json 계열사 id · us-corpus.json 회사 id).
 */
export interface EnTopic {
  id: string;
  company: string | null;
  label: { en: string; ko: string };
  pattern: RegExp;
  /** 이름은 같지만 이 회사가 아닌 글(예: 과일 사과, 'Lehman-level' 같은 비유, Kodak 상표 의류). */
  exclude?: RegExp;
}

export const EN_TOPICS: readonly EnTopic[] = [
  { id: 'daewoo', company: null, label: { en: 'Daewoo', ko: '대우' }, pattern: /\bdaewoo\b/i },
  { id: 'hanwha-ocean', company: 'daewoo-shipbuilding', label: { en: 'Hanwha Ocean', ko: '한화오션' }, pattern: /hanwha[ -]ocean|\bdsme\b|daewoo[ -]shipbuilding/i },
  { id: 'posco-international', company: 'daewoo-international', label: { en: 'POSCO International', ko: '포스코인터내셔널' }, pattern: /posco[ -]international/i },
  { id: 'daewoo-enc', company: 'daewoo-enc', label: { en: 'Daewoo E&C', ko: '대우건설' }, pattern: /daewoo[ -](e&c|e-c|ec|enc|engineering)\b/i },
  { id: 'kai', company: 'daewoo-heavy-aerospace', label: { en: 'Korea Aerospace Industries', ko: '한국항공우주산업' }, pattern: /korea[ -]aerospace|\bkai\b/i, exclude: /korea aerospace (university|administration)/i },
  { id: 'hd-construction-equipment', company: 'daewoo-machinery', label: { en: 'HD Hyundai Construction Equipment', ko: 'HD현대건설기계' }, pattern: /hd[ -]hyundai[ -](infracore|construction[ -]equipment)|doosan[ -]infracore/i },
  { id: 'gm-korea', company: 'daewoo-motor', label: { en: 'GM Korea', ko: '한국GM' }, pattern: /gm[ -]korea|general[ -]motors[ -]korea/i },
  { id: 'kg-mobility', company: 'ssangyong-motor', label: { en: 'KG Mobility', ko: 'KG 모빌리티' }, pattern: /kg[ -]mobility|ssangyong[ -]motor/i },
  { id: 'mirae-asset-securities', company: 'daewoo-securities', label: { en: 'Mirae Asset Securities', ko: '미래에셋증권' }, pattern: /mirae[ -]asset[ -]securities/i },
  { id: 'hyundai-card', company: 'diners-club-korea', label: { en: 'Hyundai Card', ko: '현대카드' }, pattern: /hyundai[ -]card/i },
  { id: 'winia', company: 'daewoo-electronics', label: { en: 'Winia', ko: '위니아' }, pattern: /\bwinia\b/i },
  { id: 'woori-financial-capital', company: 'daewoo-capital', label: { en: 'Woori Financial Capital', ko: '우리금융캐피탈' }, pattern: /woori[ -](financial[ -])?capital/i },
  { id: 'kyungnam-enterprises', company: 'kyungnam-enterprises', label: { en: 'Kyungnam Enterprises', ko: '경남기업' }, pattern: /kyungnam[ -]enterprises/i },
  { id: 'ajin-electronic-components', company: 'daewoo-electronic-components', label: { en: 'AJIN Electronic Components', ko: '아진전자부품' }, pattern: /ajin[ -]electronic/i },
  { id: 'apple', company: 'us-apple', label: { en: 'Apple', ko: '애플' }, pattern: /\bapple\b/i, exclude: /apple (farm|orchard|crack|grower|harvest|price|cider|vinegar|festival|peel|fed|flavou?red|distilled|spirits?)|apple and pear|green apple|taste the apple|miryang|cheongsong|chungsong|fruit/i },
  { id: 'microsoft', company: 'us-microsoft', label: { en: 'Microsoft', ko: '마이크로소프트' }, pattern: /\bmicrosoft\b/i },
  { id: 'amazon', company: 'us-amazon', label: { en: 'Amazon', ko: '아마존' }, pattern: /\bamazon\b/i },
  { id: 'berkshire', company: 'us-berkshire', label: { en: 'Berkshire Hathaway', ko: '버크셔 해서웨이' }, pattern: /\bberkshire\b|warren[ -]buffett/i, exclude: /korean berkshire|berkshire k\b|black pork|little warren buffett/i },
  { id: 'walmart', company: 'us-walmart', label: { en: 'Walmart', ko: '월마트' }, pattern: /\bwalmart\b/i },
  { id: 'enron', company: 'us-enron', label: { en: 'Enron', ko: '엔론' }, pattern: /\benron\b/i },
  { id: 'worldcom', company: 'us-worldcom', label: { en: 'WorldCom', ko: '월드컴' }, pattern: /\bworldcom\b/i },
  { id: 'lehman', company: 'us-lehman', label: { en: 'Lehman Brothers', ko: '리먼 브러더스' }, pattern: /\blehman\b/i, exclude: /lehman (level|collection)/i },
  { id: 'blockbuster', company: 'us-blockbuster', label: { en: 'Blockbuster', ko: '블록버스터' }, pattern: /blockbuster[ -](inc|video|entertainment|llc)\b/i },
  { id: 'kodak', company: 'us-kodak', label: { en: 'Kodak', ko: '코닥' }, pattern: /\bkodak\b/i, exclude: /kodak (apparel|t shirts)|t shirts/i },
];

/** 제목+주소 글자에서 맞는 주제 id 목록. 주소의 '-'는 띄어쓰기로 본다. */
export function matchTopics(text: string): string[] {
  const t = text.replace(/[-_/]+/g, ' ');
  return EN_TOPICS.filter((x) => (x.pattern.test(t) || x.pattern.test(text)) && !(x.exclude && (x.exclude.test(t) || x.exclude.test(text)))).map((x) => x.id);
}

export const topicById = new Map(EN_TOPICS.map((t) => [t.id, t]));
