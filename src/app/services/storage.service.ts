import { Injectable } from '@angular/core';
import { UserSession, UserSessionData, StorageData } from '../models/user-session.model';
import { AnalyticsSummary, PageAnalytics, SessionSummary } from '../models/analytics-summary.model';
import { ViewerEvent } from '../models/viewer-event.model';

@Injectable({
  providedIn: 'root'
})
export class StorageService {
  private readonly STORAGE_KEY = 'pdf-analytics';

  constructor() {}

  /**
   * Save a session for a specific user (grouped by email if available, otherwise by token)
   */
  saveSession(session: UserSession): void {
    const data = this.getAllData();
    
    // Use email as the key if available, otherwise use token
    const key = session.toEmail || session.token;
    
    if (!data[key]) {
      data[key] = {
        token: session.token,
        toEmail: session.toEmail,
        subject: session.subject,
        sessions: []
      };
    }
    
    // Update toEmail, subject, and pdfTitle if they exist in the new session
    if (session.toEmail) {
      data[key].toEmail = session.toEmail;
    }
    if (session.subject) {
      data[key].subject = session.subject;
    }
    if (session.pdfTitle) {
      data[key].pdfTitle = session.pdfTitle;
    }
    
    // Check if session already exists, update it; otherwise add new
    const existingIndex = data[key].sessions.findIndex(s => s.sessionId === session.sessionId);
    if (existingIndex >= 0) {
      data[key].sessions[existingIndex] = session;
    } else {
      data[key].sessions.push(session);
    }
    
    this.saveAllData(data);
  }

  /**
   * Get all sessions for a specific key (email or token)
   */
  getSessionsByToken(key: string): UserSession[] {
    const data = this.getAllData();
    return data[key]?.sessions || [];
  }

  /**
   * Get all users with their basic info (grouped by email if available)
   */
  getAllUsers(): AnalyticsSummary[] {
    const data = this.getAllData();
    const summaries: AnalyticsSummary[] = [];

    for (const key in data) {
      const userData = data[key];
      const summary = this.calculateUserSummary(userData);
      summaries.push(summary);
    }

    // Sort by last visited (most recent first)
    return summaries.sort((a, b) => b.lastVisited - a.lastVisited);
  }

  /**
   * Get detailed analytics for a specific user (by email or token)
   */
  getUserAnalytics(key: string): {
    summary: AnalyticsSummary;
    sessions: SessionSummary[];
    pageAnalytics: PageAnalytics[];
  } | null {
    const sessions = this.getSessionsByToken(key);
    if (sessions.length === 0) {
      return null;
    }

    const data = this.getAllData();
    const userData = data[key];
    const summary = this.calculateUserSummary(userData);
    const sessionSummaries = sessions.map(s => this.calculateSessionSummary(s));
    const pageAnalytics = this.calculatePageAnalytics(sessions);

    return {
      summary,
      sessions: sessionSummaries,
      pageAnalytics
    };
  }

  /**
   * Calculate summary statistics for a user
   */
  private calculateUserSummary(userData: UserSessionData): AnalyticsSummary {
    let totalTimeSpent = 0;
    let lastVisited = 0;
    let maxScrollDepth = 0;
    const pagesViewed = new Set<number>();

    userData.sessions.forEach(session => {
      lastVisited = Math.max(lastVisited, session.timestamp);
      
      session.events.forEach(event => {
        if (event.eventName === 'time_on_page' && event.payload.timeSpentMs) {
          totalTimeSpent += event.payload.timeSpentMs;
        }
        if (event.eventName === 'page_opened' && event.payload.pageNumber) {
          pagesViewed.add(event.payload.pageNumber);
        }
        if (event.eventName === 'scroll_depth' && event.payload.percent) {
          maxScrollDepth = Math.max(maxScrollDepth, event.payload.percent);
        }
      });
    });

    return {
      token: userData.token,
      toEmail: userData.toEmail,
      subject: userData.subject,
      pdfTitle: userData.pdfTitle,
      lastVisited,
      totalSessions: userData.sessions.length,
      totalTimeSpent,
      pagesViewed,
      maxScrollDepth
    };
  }

  /**
   * Calculate summary for a single session
   */
  private calculateSessionSummary(session: UserSession): SessionSummary {
    let duration = 0;
    let maxScrollDepth = 0;
    const pagesViewed: number[] = [];
    const pageSet = new Set<number>();

    session.events.forEach(event => {
      if (event.eventName === 'time_on_page' && event.payload.timeSpentMs) {
        duration += event.payload.timeSpentMs;
      }
      if (event.eventName === 'page_opened' && event.payload.pageNumber) {
        if (!pageSet.has(event.payload.pageNumber)) {
          pagesViewed.push(event.payload.pageNumber);
          pageSet.add(event.payload.pageNumber);
        }
      }
      if (event.eventName === 'scroll_depth' && event.payload.percent) {
        maxScrollDepth = Math.max(maxScrollDepth, event.payload.percent);
      }
    });

    return {
      sessionId: session.sessionId,
      timestamp: session.timestamp,
      pdfUrl: session.pdfUrl,
      pdfTitle: session.pdfTitle,
      duration,
      pagesViewed: pagesViewed.sort((a, b) => a - b),
      maxScrollDepth,
      eventCount: session.events.length
    };
  }

  /**
   * Calculate page-by-page analytics across all sessions
   */
  private calculatePageAnalytics(sessions: UserSession[]): PageAnalytics[] {
    const pageMap = new Map<number, { timeSpent: number; viewCount: number }>();

    sessions.forEach(session => {
      session.events.forEach(event => {
        if (event.eventName === 'page_opened' && event.payload.pageNumber) {
          const pageNum = event.payload.pageNumber;
          if (!pageMap.has(pageNum)) {
            pageMap.set(pageNum, { timeSpent: 0, viewCount: 0 });
          }
          const stats = pageMap.get(pageNum)!;
          stats.viewCount++;
        }
        if (event.eventName === 'time_on_page' && event.payload.pageNumber && event.payload.timeSpentMs) {
          const pageNum = event.payload.pageNumber;
          if (!pageMap.has(pageNum)) {
            pageMap.set(pageNum, { timeSpent: 0, viewCount: 0 });
          }
          const stats = pageMap.get(pageNum)!;
          stats.timeSpent += event.payload.timeSpentMs;
        }
      });
    });

    const analytics: PageAnalytics[] = [];
    pageMap.forEach((stats, pageNumber) => {
      analytics.push({
        pageNumber,
        timeSpent: stats.timeSpent,
        viewCount: stats.viewCount
      });
    });

    return analytics.sort((a, b) => a.pageNumber - b.pageNumber);
  }

  /**
   * Get all data from localStorage
   */
  private getAllData(): StorageData {
    const stored = localStorage.getItem(this.STORAGE_KEY);
    return stored ? JSON.parse(stored) : {};
  }

  /**
   * Save all data to localStorage
   */
  private saveAllData(data: StorageData): void {
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(data));
  }

  /**
   * Clear all analytics data (optional - for testing)
   */
  clearAll(): void {
    localStorage.removeItem(this.STORAGE_KEY);
  }
}
