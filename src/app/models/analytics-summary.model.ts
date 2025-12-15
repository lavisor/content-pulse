export interface AnalyticsSummary {
  token: string;
  toEmail?: string;
  subject?: string;
  lastVisited: number;
  totalSessions: number;
  totalTimeSpent: number;
  pagesViewed: Set<number>;
  maxScrollDepth: number;
}

export interface PageAnalytics {
  pageNumber: number;
  timeSpent: number;
  viewCount: number;
}

export interface SessionSummary {
  sessionId: string;
  timestamp: number;
  pdfUrl: string;
  duration: number;
  pagesViewed: number[];
  maxScrollDepth: number;
  eventCount: number;
}
