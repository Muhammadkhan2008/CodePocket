import { describe, it, expect, beforeEach } from 'vitest';
import { FTPService } from './ftp-service.js';

describe('FTPService', () => {
  beforeEach(() => {
    // Reset state before each test
    FTPService.connected = false;
    FTPService.host = '';
    FTPService.port = 80;
    FTPService.user = '';
    FTPService.pass = '';
    FTPService.protocol = 'webdav';
    FTPService.currentPath = '/';
  });

  describe('listFiles', () => {
    it('should return error if not connected', async () => {
      FTPService.connected = false;
      const result = await FTPService.listFiles('/path');
      expect(result).toEqual({ ok: false, error: 'Not connected', files: [] });
    });

    it('should return error if fetch throws an exception', async () => {
      FTPService.connected = true;
      FTPService._baseUrl = 'http://test:80';

      // Mock global.fetch to throw an error
      const originalFetch = global.fetch;
      global.fetch = async () => {
        throw new Error('Network error');
      };

      try {
        const result = await FTPService.listFiles('/path');
        expect(result).toEqual({ ok: false, error: 'Network error', files: [] });
      } finally {
        // Restore global.fetch
        global.fetch = originalFetch;
      }
    });
  });
});
