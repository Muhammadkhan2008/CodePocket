import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { AIService } from './ai-service';

describe('AIService', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', {
      getItem: vi.fn(),
      setItem: vi.fn(),
      clear: vi.fn()
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe('chat', () => {
    it('should return an error if API key is missing', async () => {
      localStorage.getItem.mockReturnValue('');

      const result = await AIService.chat('Hello');

      expect(result).toEqual({
        ok: false,
        error: '⚠️ No API key set. Add in Settings → AI.'
      });
    });
  });
});
