export class TimeoutManager {
  private timeouts: Map<string, NodeJS.Timeout> = new Map();

  set(key: string, callback: () => void, ms: number) {
    this.clear(key);
    const timeout = setTimeout(() => {
      this.timeouts.delete(key);
      callback();
    }, ms);
    this.timeouts.set(key, timeout);
  }

  clear(key: string) {
    const existing = this.timeouts.get(key);
    if (existing) {
      clearTimeout(existing);
      this.timeouts.delete(key);
    }
  }

  clearAll() {
    for (const [key, timeout] of this.timeouts.entries()) {
      clearTimeout(timeout);
      this.timeouts.delete(key);
    }
  }
}