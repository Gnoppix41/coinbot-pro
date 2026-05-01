export class LoggerMask {
  static maskSensitive(data: any): any {
    if (typeof data !== 'object' || data === null) return data;
    const masked = { ...data };
    const sensitiveKeys = ['apiKey', 'apiSecret', 'secret', 'key', 'password', 'token', 'signature'];
    for (const key of sensitiveKeys) {
      if (masked[key]) {
        masked[key] = '***MASKED***';
      }
    }
    return masked;
  }

  static maskString(str: string): string {
    return str.replace(/[A-Za-z0-9]{16,}/g, '***MASKED***');
  }
}