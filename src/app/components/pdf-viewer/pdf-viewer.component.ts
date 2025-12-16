import { Component, OnInit, OnDestroy, ViewChildren, QueryList, ElementRef, HostListener, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { Subscription } from 'rxjs';
import type { PDFPageProxy } from 'pdfjs-dist';

import { PdfLoaderService } from '../../services/pdf-loader.service';
import { AnalyticsService } from '../../services/analytics.service';
import { StorageService } from '../../services/storage.service';
import { IntersectionTracker } from '../../utils/intersection-tracker';
import { ScrollDepthTracker } from '../../utils/scroll-depth-tracker';
import { UserSession } from '../../models/user-session.model';
import { ViewerEvent } from '../../models/viewer-event.model';
import { ToolbarComponent } from './toolbar/toolbar.component';

@Component({
  selector: 'app-pdf-viewer',
  standalone: true,
  imports: [CommonModule, ToolbarComponent],
  templateUrl: './pdf-viewer.component.html',
  styleUrl: './pdf-viewer.component.scss'
})
export class PdfViewerComponent implements OnInit, OnDestroy, AfterViewInit {
  @ViewChildren('pageCanvas') pageCanvases!: QueryList<ElementRef<HTMLCanvasElement>>;
  
  pdfUrl: string = '';
  token: string = '';
  toEmail: string = '';
  subject: string = '';
  sessionId: string = '';
  
  numPages: number = 0;
  documentTitle: string = '';
  currentPage: number = 1;
  isLoading: boolean = true;
  loadingProgress: number = 0;
  errorMessage: string | null = null;
  
  pages: number[] = [];
  renderedPages = new Set<number>();
  
  private intersectionTracker: IntersectionTracker | null = null;
  private scrollDepthTracker: ScrollDepthTracker | null = null;
  private subscriptions: Subscription[] = [];
  private sessionEvents: ViewerEvent[] = [];
  private currentSession: UserSession | null = null;

  constructor(
    private route: ActivatedRoute,
    private pdfLoaderService: PdfLoaderService,
    private analyticsService: AnalyticsService,
    private storageService: StorageService
  ) {
    this.sessionId = this.generateUUID();
  }

  private generateUUID(): string {
    return crypto.randomUUID();
  }

  ngOnInit(): void {
    // Get URL parameters
    this.route.queryParams.subscribe(params => {
      this.pdfUrl = params['pdf'] || '';
      this.token = params['token'] || 'anonymous';
      this.toEmail = params['toEmail'] || '';
      this.subject = params['subject'] || '';
      
      if (this.pdfUrl) {
        this.loadPdf();
      } else {
        this.errorMessage = 'No PDF URL provided. Please provide a PDF URL in the query parameter.';
        this.isLoading = false;
      }
    });

    // Subscribe to PDF loader observables
    this.subscriptions.push(
      this.pdfLoaderService.numPages$.subscribe(numPages => {
        this.numPages = numPages;
        if (numPages > 0) {
          this.pages = Array.from({ length: numPages }, (_, i) => i + 1);
        }
      }),
      this.pdfLoaderService.documentTitle$.subscribe(title => {
        this.documentTitle = title;
        if (this.currentSession) {
          this.currentSession.pdfTitle = title;
          this.saveSession();
        }
      }),
      this.pdfLoaderService.loadingProgress$.subscribe(progress => {
        this.loadingProgress = progress;
      }),
      this.pdfLoaderService.error$.subscribe(error => {
        this.errorMessage = error;
        if (error) {
          this.isLoading = false;
        }
      }),
      this.pdfLoaderService.documentLoaded$.subscribe(loaded => {
        if (loaded) {
          this.isLoading = false;
          this.initializeTracking();
          // Trigger initial render after view is ready
          setTimeout(() => this.checkVisiblePages(), 0);
        }
      })
    );

    // Subscribe to analytics events and store them
    this.subscriptions.push(
      this.analyticsService.events$.subscribe(event => {
        this.sessionEvents.push(event);
        this.saveSession();
      })
    );

    // Initialize session
    this.currentSession = {
      sessionId: this.sessionId,
      timestamp: Date.now(),
      pdfUrl: this.pdfUrl,
      pdfTitle: '',
      token: this.token,
      toEmail: this.toEmail,
      subject: this.subject,
      events: []
    };
  }

  ngAfterViewInit(): void {
    // Wait for pages to be rendered, then setup intersection observers
    this.pageCanvases.changes.subscribe(() => {
      this.setupIntersectionObservers();
    });
  }

  async loadPdf(): Promise<void> {
    this.isLoading = true;
    await this.pdfLoaderService.loadDocument(this.pdfUrl);
  }

  initializeTracking(): void {
    // Initialize intersection tracker for page visibility
    this.intersectionTracker = new IntersectionTracker(
      (pageNumber) => {
        this.currentPage = pageNumber;
        this.analyticsService.pageOpened(pageNumber);
      },
      (pageNumber, timeSpentMs) => {
        this.analyticsService.pageClosed(pageNumber, timeSpentMs);
        this.analyticsService.timeOnPage(pageNumber, timeSpentMs);
      }
    );

    // Initialize scroll depth tracker
    this.scrollDepthTracker = new ScrollDepthTracker(
      (percent) => {
        this.analyticsService.scrollDepth(percent);
      }
    );
  }

  setupIntersectionObservers(): void {
    if (!this.intersectionTracker) return;
    
    this.pageCanvases.forEach((canvasRef, index) => {
      const pageNumber = index + 1;
      const container = canvasRef.nativeElement.parentElement;
      if (container) {
        this.intersectionTracker!.observe(container, pageNumber);
      }
    });
  }

  private calculateOptimalScale(page: PDFPageProxy): number {
    // Get page dimensions at scale 1.0
    const pageViewport = page.getViewport({ scale: 1.0 });
    
    // Calculate available width (viewport width minus padding)
    const containerWidth = window.innerWidth - 80; // 80px total padding (40px each side)
    
    // Calculate scale to fit page width to container
    const scale = containerWidth / pageViewport.width;
    
    // Cap scale between 0.5 and 2.5 for readability
    // Min 0.5 prevents too much zoom out, Max 2.5 prevents over-zooming
    return Math.min(Math.max(scale, 0.5), 2.5);
  }

  async renderPage(pageNumber: number, canvas: HTMLCanvasElement): Promise<void> {
    if (this.renderedPages.has(pageNumber)) {
      return; // Already rendered
    }

    const page = await this.pdfLoaderService.getPage(pageNumber);
    if (!page) return;

    // Use optimal scale calculation and reduce by 40%
    const baseScale = this.calculateOptimalScale(page);
    const scale = baseScale * 0.6; // 40% reduction
    const viewport = page.getViewport({ scale });
    const context = canvas.getContext('2d');
    
    if (!context) return;

    canvas.height = viewport.height;
    canvas.width = viewport.width;

    const renderContext = {
      canvasContext: context,
      viewport: viewport
    };

    await page.render(renderContext as any).promise;
    this.renderedPages.add(pageNumber);
  }

  onPageVisible(index: number): void {
    const pageNumber = index + 1;
    const canvas = this.pageCanvases.toArray()[index]?.nativeElement;
    if (canvas && !this.renderedPages.has(pageNumber)) {
      this.renderPage(pageNumber, canvas);
    }
  }

  @HostListener('window:scroll', ['$event'])
  onScroll(): void {
    if (this.scrollDepthTracker) {
      const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
      const scrollHeight = document.documentElement.scrollHeight;
      const clientHeight = document.documentElement.clientHeight;
      
      this.scrollDepthTracker.updateScroll(scrollTop, scrollHeight, clientHeight);
    }

    // Lazy load pages as user scrolls
    this.checkVisiblePages();
  }

  checkVisiblePages(): void {
    this.pageCanvases.forEach((canvasRef, index) => {
      const element = canvasRef.nativeElement;
      const rect = element.getBoundingClientRect();
      const isVisible = rect.top < window.innerHeight && rect.bottom > 0;
      
      if (isVisible) {
        this.onPageVisible(index);
      }
    });
  }

  @HostListener('window:focus')
  onFocus(): void {
    this.analyticsService.viewerFocused();
  }

  @HostListener('window:blur')
  onBlur(): void {
    this.analyticsService.viewerBlurred();
  }

  @HostListener('window:beforeunload')
  onBeforeUnload(): void {
    this.cleanupBeforeExit();
  }

  @HostListener('window:resize', ['$event'])
  onResize(event?: Event): void {
    // Re-render visible pages on resize with new scale
    this.renderedPages.clear();
    this.checkVisiblePages();
  }

  onDownload(): void {
    this.analyticsService.downloadClicked();
    
    // Trigger download
    if (this.pdfUrl) {
      const link = document.createElement('a');
      link.href = this.pdfUrl;
      link.download = this.documentTitle || 'document.pdf';
      link.target = '_blank';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  }

  private saveSession(): void {
    if (this.currentSession) {
      this.currentSession.events = [...this.sessionEvents];
      this.storageService.saveSession(this.currentSession);
    }
  }

  private cleanupBeforeExit(): void {
    // Close all active pages
    if (this.intersectionTracker) {
      this.intersectionTracker.closeAllActivePages();
    }

    // Emit viewer closed event
    this.analyticsService.viewerClosed();

    // Final save
    setTimeout(() => {
      this.saveSession();
    }, 0);
  }

  ngOnDestroy(): void {
    this.cleanupBeforeExit();

    // Cleanup observers
    if (this.intersectionTracker) {
      this.intersectionTracker.destroy();
    }

    // Cleanup subscriptions
    this.subscriptions.forEach(sub => sub.unsubscribe());

    // Cleanup PDF loader
    this.pdfLoaderService.cleanup();
  }
}
