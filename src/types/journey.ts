export interface JourneyScene {
  id: string;
  index: number;
  chapterLabel: string;
  heading: string;
  description: string;
  progressStart: number;
  progressEnd: number;
  align: 'left' | 'right' | 'center';
  theme: 'light' | 'dark';
}

export interface EditableStat {
  id: string;
  label: string;
  value: string;
  note: string;
}

export interface NavItem {
  label: string;
  targetProgress: number;
  sectionId: string;
}
