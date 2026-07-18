import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ThemeService, THEMES } from '../theme-service.js';

describe('ThemeService', () => {
  beforeEach(() => {
    // Reset localStorage mock
    localStorage.clear();
    // Reset document.documentElement.style.setProperty mock
    document.documentElement.style.setProperty = vi.fn();
  });

  describe('apply', () => {
    it('should return error if theme is not found', () => {
      const result = ThemeService.apply('non-existent-theme');
      expect(result).toEqual({ ok: false, error: 'Theme "non-existent-theme" not found' });
    });

    it('should apply valid theme', () => {
      const result = ThemeService.apply('catppuccin-mocha');
      expect(result).toEqual({ ok: true, theme: THEMES['catppuccin-mocha'].label });
      expect(localStorage.getItem('cp_theme')).toBe('catppuccin-mocha');
      // Should call setProperty for each CSS variable
      expect(document.documentElement.style.setProperty).toHaveBeenCalled();
    });
  });
});
