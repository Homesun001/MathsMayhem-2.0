import type { FormValues, TopicId } from './data/vtuData';

export type ViewId =
  | 'homeView'
  | 'syllabusView'
  | 'solverView'
  | 'practiceView'
  | 'formulaView'
  | 'historyView'
  | 'settingsView';

export interface HistoryItem {
  id: number;
  topicId: TopicId;
  title: string;
  vals: FormValues;
  summary: string;
  time: string;
}

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}
