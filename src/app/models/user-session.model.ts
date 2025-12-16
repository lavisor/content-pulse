import { ViewerEvent } from './viewer-event.model';

export interface UserSession {
  sessionId: string;
  timestamp: number;
  pdfUrl: string;
  pdfTitle?: string;
  token: string;
  toEmail?: string;
  subject?: string;
  events: ViewerEvent[];
}

export interface UserSessionData {
  token: string;
  toEmail?: string;
  subject?: string;
  pdfTitle?: string;
  sessions: UserSession[];
}

export interface StorageData {
  [key: string]: UserSessionData;
}
