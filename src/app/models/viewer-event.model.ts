export interface ViewerEvent {
  eventName: string;
  timestamp: number;
  payload: any;
}

export type EventType = 
  | 'page_opened'
  | 'page_closed'
  | 'scroll_depth'
  | 'time_on_page'
  | 'download_clicked'
  | 'viewer_closed'
  | 'viewer_focused'
  | 'viewer_blurred';

export interface PageEvent {
  pageNumber: number;
  timeSpentMs?: number;
}

export interface ScrollDepthEvent {
  percent: number;
}
