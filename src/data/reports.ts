export interface Competency {
  name: string;
  level: 'Novice' | 'Intermediate' | 'Advanced' | 'Expert';
}

export interface ReportTranscriptMessage {
  speaker: string;
  text: string;
  highlighted?: boolean;
}

export interface UserReport {
  _id?: string;
  reportId?: string; // Kept for backwards compatibility if needed
  module?: {
    _id: string;
    title: string;
  };
  overallScore?: string | number;
  interactionTime?: string;
  speakingPace?: {
    wpm: number;
    rating: string;
  };
  fillerWords?: {
    count: number;
    rating: string;
  };
  skills?: {
    communication?: string | number;
    problemSolving?: string | number;
    clarity?: string | number;
    bodyLanguage?: string | number;
    [key: string]: any;
  };
  transcript?: string;
  feedback?: string;
  
  // Frontend computed/extra fields & Unity/module dynamic fields
  date?: string;
  imageUrl?: string;
  lessonCompleted?: number;
  text?: string;
  responses?: any[];
  chatHistory?: any[];
  messages?: any[];
  score?: number | string;
  scores?: {
    communication?: number | string;
    problemSolving?: number | string;
    clarity?: number | string;
    bodyLanguage?: number | string;
    [key: string]: any;
  };
  communication?: number | string;
  problemSolving?: number | string;
  clarity?: number | string;
  bodyLanguage?: number | string;
  [key: string]: any;
}
