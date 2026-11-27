export const ANSWER_THEMES = [
  { letter: 'A', top: '#4D8DFF', bottom: '#1F5FD6', shape: 'triangle' },
  { letter: 'B', top: '#3EE0B5', bottom: '#14A883', shape: 'diamond' },
  { letter: 'C', top: '#FFB45E', bottom: '#E77F1E', shape: 'circle' },
  { letter: 'D', top: '#F78AC4', bottom: '#D44C98', shape: 'square' },
  { letter: 'E', top: '#9A77F5', bottom: '#6A3DD6', shape: 'pentagon' },
  { letter: 'F', top: '#43D7EF', bottom: '#0FA3C4', shape: 'hexagon' },
] as const;

export type AnswerTheme = (typeof ANSWER_THEMES)[number];
export const themeFor = (index: number): AnswerTheme => ANSWER_THEMES[index % ANSWER_THEMES.length]!;
