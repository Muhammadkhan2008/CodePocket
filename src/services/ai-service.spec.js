import { describe, it, expect, beforeEach, vi } from 'vitest';
import { AIService } from './ai-service.js';

describe('AIService', () => {
  describe('setApiKey', () => {
    beforeEach(() => {
      // Mock localStorage
      global.localStorage = {
        setItem: vi.fn(),
        getItem: vi.fn(),
        removeItem: vi.fn(),
        clear: vi.fn(),
      };

      // Reset AIService state before each test
      AIService.apiKey = '';
      AIService.provider = 'gemini';
    });

    it('should set API key with default provider (gemini)', () => {
      const result = AIService.setApiKey('test-api-key');

      expect(AIService.apiKey).toBe('test-api-key');
      expect(AIService.provider).toBe('gemini');
      expect(global.localStorage.setItem).toHaveBeenCalledWith('cp_ai_key', 'test-api-key');
      expect(global.localStorage.setItem).toHaveBeenCalledWith('cp_ai_provider', 'gemini');
      expect(result).toEqual({ ok: true, message: '✅ gemini API key saved' });
    });

    it('should set API key with a specific provider', () => {
      const result = AIService.setApiKey('another-api-key', 'openai');

      expect(AIService.apiKey).toBe('another-api-key');
      expect(AIService.provider).toBe('openai');
      expect(global.localStorage.setItem).toHaveBeenCalledWith('cp_ai_key', 'another-api-key');
      expect(global.localStorage.setItem).toHaveBeenCalledWith('cp_ai_provider', 'openai');
      expect(result).toEqual({ ok: true, message: '✅ openai API key saved' });
    });
  });
});
