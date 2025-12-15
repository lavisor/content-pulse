import { Injectable } from '@angular/core';
import { Subject, Observable } from 'rxjs';
import { ViewerEvent, EventType } from '../models/viewer-event.model';

@Injectable({
  providedIn: 'root'
})
export class AnalyticsService {
  private eventsSubject = new Subject<ViewerEvent>();
  public events$: Observable<ViewerEvent> = this.eventsSubject.asObservable();

  constructor() {}

  /**
   * Generic method to send any event
   */
  sendEvent(eventName: EventType, payload: any): void {
    const event: ViewerEvent = {
      eventName,
      timestamp: Date.now(),
      payload
    };
    this.eventsSubject.next(event);
  }

  /**
   * Emit when a page becomes visible/active
   */
  pageOpened(pageNumber: number): void {
    this.sendEvent('page_opened', { pageNumber });
  }

  /**
   * Emit when a page is no longer active
   */
  pageClosed(pageNumber: number, timeSpentMs: number): void {
    this.sendEvent('page_closed', { pageNumber, timeSpentMs });
  }

  /**
   * Emit scroll depth milestone
   */
  scrollDepth(percent: number): void {
    this.sendEvent('scroll_depth', { percent });
  }

  /**
   * Emit time spent on a specific page
   */
  timeOnPage(pageNumber: number, timeSpentMs: number): void {
    this.sendEvent('time_on_page', { pageNumber, timeSpentMs });
  }

  /**
   * Emit when download button is clicked
   */
  downloadClicked(): void {
    this.sendEvent('download_clicked', {});
  }

  /**
   * Emit when viewer is closed/unloaded
   */
  viewerClosed(): void {
    this.sendEvent('viewer_closed', {});
  }

  /**
   * Emit when viewer tab/window gains focus
   */
  viewerFocused(): void {
    this.sendEvent('viewer_focused', {});
  }

  /**
   * Emit when viewer tab/window loses focus
   */
  viewerBlurred(): void {
    this.sendEvent('viewer_blurred', {});
  }
}
