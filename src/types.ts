export enum MeetingStatus {
  RECORDING = 'recording',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  FAILED = 'failed'
}

export interface Meeting {
  id: string;
  title: string;
  createdAt: string;
  duration?: number;
  status: MeetingStatus;
  userId: string;
}

export interface Transcript {
  id: string;
  meetingId: string;
  text: string;
  segments?: {
    speaker: string;
    timestamp: string;
    text: string;
  }[];
}

export interface Summary {
  id: string;
  meetingId: string;
  overview: string;
  keyPoints: string[];
  actionItems: string[];
}
