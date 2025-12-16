import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { MatTableModule } from '@angular/material/table';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';

import { StorageService } from '../../services/storage.service';
import { AnalyticsSummary } from '../../models/analytics-summary.model';

@Component({
  selector: 'app-analytics-dashboard',
  standalone: true,
  imports: [CommonModule, MatTableModule, MatIconModule, MatButtonModule],
  templateUrl: './analytics-dashboard.component.html',
  styleUrl: './analytics-dashboard.component.scss'
})
export class AnalyticsDashboardComponent implements OnInit {
  users: AnalyticsSummary[] = [];
  displayedColumns: string[] = ['toEmail', 'pdfTitle', 'subject', 'totalSessions', 'lastVisited', 'maxScrollDepth', 'actions'];
  
  constructor(
    private storageService: StorageService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers(): void {
    this.users = this.storageService.getAllUsers();
  }

  viewUserAnalytics(user: AnalyticsSummary): void {
    // Use email as the key if available, otherwise use token
    const key = user.toEmail || user.token;
    this.router.navigate(['/analytics/user', key]);
  }

  getDisplayEmail(user: AnalyticsSummary): string {
    return user.toEmail || user.token || 'Anonymous';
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
}
