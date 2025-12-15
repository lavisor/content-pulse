/**
 * Utility class for tracking scroll depth milestones
 */
export class ScrollDepthTracker {
  private milestones = [10, 25, 50, 75, 100];
  private reachedMilestones = new Set<number>();
  private maxDepthReached = 0;
  
  private onMilestoneReached?: (percent: number) => void;

  constructor(onMilestoneReached: (percent: number) => void) {
    this.onMilestoneReached = onMilestoneReached;
  }

  /**
   * Update scroll position and check for milestones
   */
  updateScroll(scrollTop: number, scrollHeight: number, clientHeight: number): void {
    // Calculate scroll percentage
    const maxScroll = scrollHeight - clientHeight;
    if (maxScroll <= 0) {
      return; // No scrolling needed for this content
    }
    
    const currentDepth = Math.round((scrollTop / maxScroll) * 100);
    
    // Update max depth
    if (currentDepth > this.maxDepthReached) {
      this.maxDepthReached = currentDepth;
      
      // Check for milestone achievements
      this.milestones.forEach(milestone => {
        if (currentDepth >= milestone && !this.reachedMilestones.has(milestone)) {
          this.reachedMilestones.add(milestone);
          this.onMilestoneReached?.(milestone);
        }
      });
    }
  }

  /**
   * Get the maximum scroll depth reached
   */
  getMaxDepth(): number {
    return this.maxDepthReached;
  }

  /**
   * Get all reached milestones
   */
  getReachedMilestones(): number[] {
    return Array.from(this.reachedMilestones).sort((a, b) => a - b);
  }

  /**
   * Reset tracking (for new document)
   */
  reset(): void {
    this.maxDepthReached = 0;
    this.reachedMilestones.clear();
  }
}
