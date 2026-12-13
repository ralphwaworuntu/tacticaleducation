export type RankingUser = {
  id: string;
  name: string;
  email: string;
};

export type RankingSummary = {
  user: RankingUser;
  tryoutCount: number;
  tryoutAvg: number;
  practiceCount: number;
  practiceAvg: number;
  cermatCount: number;
  cermatAvg: number;
};

export type RankingTryoutItem = {
  id: string;
  score: number | null;
  createdAt: string;
  startedAt: string;
  completedAt?: string | null;
  user: RankingUser;
  tryout: { name: string };
};

export type RankingPracticeItem = {
  id: string;
  score: number | null;
  createdAt: string;
  completedAt?: string | null;
  user: RankingUser;
  set: { title: string };
};

export type RankingCermatItem = {
  id: string;
  averageScore: number | null;
  startedAt: string;
  finishedAt?: string | null;
  mode: 'NUMBER' | 'LETTER' | 'IMAGE';
  user: RankingUser;
};

export type RankingResponse = {
  summary: RankingSummary[];
  tryouts: RankingTryoutItem[];
  practices: RankingPracticeItem[];
  cermat: RankingCermatItem[];
};

export type RankingOptions = {
  tryouts: Array<{ id: string; name: string; createdAt: string }>;
  practices: Array<{ id: string; title: string; createdAt: string }>;
};

export const toInputDateTime = (value?: string | null) => {
  if (!value) return '';
  const date = new Date(value);
  const pad = (num: number) => String(num).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(
    date.getMinutes(),
  )}`;
};
