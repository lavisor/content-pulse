import { Routes } from '@angular/router';
import { PdfViewerComponent } from './components/pdf-viewer/pdf-viewer.component';
import { AnalyticsDashboardComponent } from './components/analytics-dashboard/analytics-dashboard.component';
import { UserAnalyticsComponent } from './components/analytics-dashboard/user-analytics/user-analytics.component';

export const routes: Routes = [
  {
    path: '',
    redirectTo: '/analytics',
    pathMatch: 'full'
  },
  {
    path: 'viewer',
    component: PdfViewerComponent
  },
  {
    path: 'analytics',
    component: AnalyticsDashboardComponent
  },
  {
    path: 'analytics/user/:token',
    component: UserAnalyticsComponent
  }
];
