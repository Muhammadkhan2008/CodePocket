import { describe, it, expect, vi, beforeEach } from 'vitest';
import { GitService } from '../src/services/git-service.js';

describe('GitService', () => {
  beforeEach(() => {
    // Reset GitService state
    GitService.token = 'test-token';
    GitService.owner = 'test-owner';
    GitService.repo = 'test-repo';
    GitService.branch = 'main';
    GitService.connected = true;

    // Reset fetch mock
    global.fetch = vi.fn();
  });

  describe('_api', () => {
    it('should throw an error when response is not ok and contains a message', async () => {
      const errorMessage = 'Not Found';
      global.fetch.mockResolvedValueOnce({
        ok: false,
        json: async () => ({ message: errorMessage })
      });

      await expect(GitService._api('GET', '/test-endpoint')).rejects.toThrow(errorMessage);

      expect(global.fetch).toHaveBeenCalledWith('https://api.github.com/test-endpoint', {
        method: 'GET',
        headers: {
          'Authorization': 'Bearer test-token',
          'Accept': 'application/vnd.github.v3+json',
          'Content-Type': 'application/json',
          'User-Agent': 'CodePocket'
        }
      });
    });

    it('should return data when response is ok', async () => {
      const responseData = { id: 1, name: 'test' };
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => responseData
      });

      const data = await GitService._api('GET', '/test-endpoint');

      expect(data).toEqual(responseData);
    });
  });
});
