/**
 * Utility class for tracking page visibility using IntersectionObserver
 */
export class IntersectionTracker {
  private observer: IntersectionObserver | null = null;
  private activePages = new Map<number, number>(); // pageNumber -> startTime
  
  private onPageActive?: (pageNumber: number) => void;
  private onPageInactive?: (pageNumber: number, timeSpentMs: number) => void;

  constructor(
    onPageActive: (pageNumber: number) => void,
    onPageInactive: (pageNumber: number, timeSpentMs: number) => void,
    threshold: number = 0.5
  ) {
    this.onPageActive = onPageActive;
    this.onPageInactive = onPageInactive;

    this.observer = new IntersectionObserver(
      (entries) => this.handleIntersection(entries),
      {
        threshold,
        rootMargin: '0px'
      }
    );
  }

  /**
   * Start observing an element
   */
  observe(element: Element, pageNumber: number): void {
    if (this.observer) {
      element.setAttribute('data-page-number', pageNumber.toString());
      this.observer.observe(element);
    }
  }

  /**
   * Stop observing an element
   */
  unobserve(element: Element): void {
    if (this.observer) {
      this.observer.unobserve(element);
    }
  }

  /**
   * Handle intersection changes
   */
  private handleIntersection(entries: IntersectionObserverEntry[]): void {
    entries.forEach(entry => {
      const pageNumber = parseInt(entry.target.getAttribute('data-page-number') || '0', 10);
      
      if (entry.isIntersecting && entry.intersectionRatio >= 0.5) {
        // Page became active
        if (!this.activePages.has(pageNumber)) {
          this.activePages.set(pageNumber, Date.now());
          this.onPageActive?.(pageNumber);
        }
      } else {
        // Page left viewport
        if (this.activePages.has(pageNumber)) {
          const startTime = this.activePages.get(pageNumber)!;
          const timeSpent = Date.now() - startTime;
          this.activePages.delete(pageNumber);
          this.onPageInactive?.(pageNumber, timeSpent);
        }
      }
    });
  }

  /**
   * Close all active pages (e.g., when component is destroyed)
   */
  closeAllActivePages(): void {
    this.activePages.forEach((startTime, pageNumber) => {
      const timeSpent = Date.now() - startTime;
      this.onPageInactive?.(pageNumber, timeSpent);
    });
    this.activePages.clear();
  }

  /**
   * Cleanup observer
   */
  destroy(): void {
    this.closeAllActivePages();
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }
  }
}
