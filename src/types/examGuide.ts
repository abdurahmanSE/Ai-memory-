export interface ExamScene {
  id: string;
  title: string;
  subtitle: string;
  durationSeconds: number; // e.g. 18s for total 90s
  startTime: number; // cumulative start time
  narration: string;
  keyPoints: string[];
  iconName: string;
  bgGradient: string;
}

export interface ChecklistItem {
  id: string;
  category: 'laptop' | 'environment' | 'rules' | 'mindset';
  title: string;
  description: string;
  completed: boolean;
}
