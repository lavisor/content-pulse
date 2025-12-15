import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import * as pdfjsLib from 'pdfjs-dist';
import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist';

@Injectable({
  providedIn: 'root'
})
export class PdfLoaderService {
  private pdfDocument: PDFDocumentProxy | null = null;
  
  public numPages$ = new BehaviorSubject<number>(0);
  public documentLoaded$ = new BehaviorSubject<boolean>(false);
  public documentTitle$ = new BehaviorSubject<string>('');
  public loadingProgress$ = new BehaviorSubject<number>(0);
  public error$ = new BehaviorSubject<string | null>(null);

  constructor() {
    // Set up PDF.js worker - using jsDelivr CDN as fallback
    pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;
  }

  /**
   * Load a PDF document from URL
   */
  async loadDocument(pdfUrl: string): Promise<void> {
    try {
      this.error$.next(null);
      this.documentLoaded$.next(false);
      this.loadingProgress$.next(0);

      const loadingTask = pdfjsLib.getDocument(pdfUrl);
      
      // Track loading progress
      loadingTask.onProgress = (progress: { loaded: number; total: number }) => {
        if (progress.total > 0) {
          const percent = (progress.loaded / progress.total) * 100;
          this.loadingProgress$.next(percent);
        }
      };

      this.pdfDocument = await loadingTask.promise;
      
      this.numPages$.next(this.pdfDocument.numPages);
      this.documentLoaded$.next(true);
      this.loadingProgress$.next(100);

      // Get document title from metadata
      const metadata = await this.pdfDocument.getMetadata();
      const title = (metadata.info as any)?.Title || this.extractTitleFromUrl(pdfUrl);
      this.documentTitle$.next(title);
      
    } catch (error) {
      console.error('Error loading PDF:', error);
      const errorMessage = error instanceof Error && error.message.includes('CORS') 
        ? 'Failed to load PDF: CORS policy blocked the request. The PDF server must allow cross-origin requests. Try using a PDF with proper CORS headers.'
        : 'Failed to load PDF document. Please check the URL and try again.';
      this.error$.next(errorMessage);
      this.documentLoaded$.next(false);
    }
  }

  /**
   * Get a specific page from the loaded document
   */
  async getPage(pageNumber: number): Promise<PDFPageProxy | null> {
    if (!this.pdfDocument) {
      console.error('No document loaded');
      return null;
    }

    try {
      return await this.pdfDocument.getPage(pageNumber);
    } catch (error) {
      console.error(`Error loading page ${pageNumber}:`, error);
      return null;
    }
  }

  /**
   * Get the currently loaded document
   */
  getDocument(): PDFDocumentProxy | null {
    return this.pdfDocument;
  }

  /**
   * Extract a reasonable title from the PDF URL
   */
  private extractTitleFromUrl(url: string): string {
    try {
      const urlObj = new URL(url);
      const pathname = urlObj.pathname;
      const filename = pathname.substring(pathname.lastIndexOf('/') + 1);
      return filename.replace('.pdf', '').replace(/[_-]/g, ' ') || 'PDF Document';
    } catch {
      return 'PDF Document';
    }
  }

  /**
   * Cleanup resources
   */
  cleanup(): void {
    if (this.pdfDocument) {
      this.pdfDocument.destroy();
      this.pdfDocument = null;
    }
    this.numPages$.next(0);
    this.documentLoaded$.next(false);
    this.documentTitle$.next('');
    this.loadingProgress$.next(0);
    this.error$.next(null);
  }
}
