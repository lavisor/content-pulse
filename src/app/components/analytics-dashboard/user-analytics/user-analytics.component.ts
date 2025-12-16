import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatExpansionModule } from '@angular/material/expansion';

import { StorageService } from '../../../services/storage.service';
import { AnalyticsSummary, PageAnalytics, SessionSummary } from '../../../models/analytics-summary.model';

@Component({
  selector: 'app-user-analytics',
  standalone: true,
  imports: [
    CommonModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    MatExpansionModule
  ],
  templateUrl: './user-analytics.component.html',
  styleUrl: './user-analytics.component.scss'
})
export class UserAnalyticsComponent implements OnInit {
  token: string = '';
  summary: AnalyticsSummary | null = null;
  sessions: SessionSummary[] = [];
  pageAnalytics: PageAnalytics[] = [];
  pdfUrl: string = '';
  
  displayedColumns: string[] = ['sessionId', 'timestamp', 'duration', 'pagesViewed', 'maxScrollDepth', 'eventCount'];

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private storageService: StorageService
  ) {}

  ngOnInit(): void {
    this.route.params.subscribe(params => {
      this.token = params['token'];
      this.loadAnalytics();
    });
  }

  loadAnalytics(): void {
    const data = this.storageService.getUserAnalytics(this.token);
    if (data) {
      this.summary = data.summary;
      this.sessions = data.sessions;
      this.pageAnalytics = data.pageAnalytics;
      // Get PDF URL from the most recent session
      if (this.sessions.length > 0) {
        this.pdfUrl = this.sessions[0].pdfUrl;
      }
    } else {
      this.router.navigate(['/analytics']);
    }
  }

  viewPdf(): void {
    if (this.pdfUrl) {
      // Open PDF in a new window with the viewer
      const viewerUrl = `/viewer?pdf=${encodeURIComponent(this.pdfUrl)}&token=${encodeURIComponent(this.token)}`;
      window.open(viewerUrl, '_blank');
    }
  }

  goBack(): void {
    this.router.navigate(['/analytics']);
  }

  formatTime(ms: number): string {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);

    if (hours > 0) {
      return `${hours}h ${minutes % 60}m`;
    } else if (minutes > 0) {
      return `${minutes}m ${seconds % 60}s`;
    } else {
      return `${seconds}s`;
    }
  }

  formatDate(timestamp: number): string {
    return new Date(timestamp).toLocaleString();
  }

  getMaxTimeSpent(): number {
    if (this.pageAnalytics.length === 0) return 0;
    return Math.max(...this.pageAnalytics.map(p => p.timeSpent));
  }

  getBarWidth(timeSpent: number): number {
    const max = this.getMaxTimeSpent();
    return max > 0 ? (timeSpent / max) * 100 : 0;
  }

  getMaxViewCount(): number {
    if (this.pageAnalytics.length === 0) return 0;
    return Math.max(...this.pageAnalytics.map(p => p.viewCount));
  }

  getViewCountBarWidth(viewCount: number): number {
    const max = this.getMaxViewCount();
    return max > 0 ? (viewCount / max) * 100 : 0;
  }
}
