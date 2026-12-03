import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ThemeService, THEMES } from './theme-service.js';

describe('ThemeService', () => {
  beforeEach(() => {
    // Reset document element style before each test
    document.documentElement.style.cssText = '';
    // Reset localStorage
    localStorage.clear();
    // Reset ThemeService state
    ThemeService.current = 'catppuccin-mocha';
    ThemeService.cmCompartment = null;
  });

  describe('apply', () => {
    it('should return an error for an invalid theme', () => {
      const result = ThemeService.apply('invalid-theme-name');
      expect(result).toEqual({ ok: false, error: 'Theme "invalid-theme-name" not found' });
    });

    it('should update document.documentElement.style with the theme\'s CSS variables', () => {
      const themeName = 'dracula';
      const theme = THEMES[themeName];

      const result = ThemeService.apply(themeName);

      expect(result.ok).toBe(true);
      expect(result.theme).toBe(theme.label);

      const root = document.documentElement;
      for (const [key, val] of Object.entries(theme.vars)) {
        expect(root.style.getPropertyValue(key)).toBe(val);
      }
    });

    it('should update ThemeService.current and localStorage', () => {
      const themeName = 'monokai';

      ThemeService.apply(themeName);

      expect(ThemeService.current).toBe(themeName);
      expect(localStorage.getItem('cp_theme')).toBe(themeName);
    });

    it('should call editorView.dispatch with reconfigured compartment if cmCompartment and theme.cm are present', () => {
      const themeName = 'catppuccin-mocha';
      const theme = THEMES[themeName];

      // Setup mock compartment and editor view
      const mockReconfigure = vi.fn().mockReturnValue('mock-effect');
      ThemeService.cmCompartment = { reconfigure: mockReconfigure };

      const mockDispatch = vi.fn();
      const mockEditorView = { dispatch: mockDispatch };

      ThemeService.apply(themeName, mockEditorView);

      expect(mockReconfigure).toHaveBeenCalledWith(theme.cm);
      expect(mockDispatch).toHaveBeenCalledWith({ effects: 'mock-effect' });
    });

    it('should not call editorView.dispatch if theme.cm is null', () => {
      const themeName = 'dracula'; // Dracula has cm: null

      // Setup mock compartment and editor view
      const mockReconfigure = vi.fn();
      ThemeService.cmCompartment = { reconfigure: mockReconfigure };

      const mockDispatch = vi.fn();
      const mockEditorView = { dispatch: mockDispatch };

      ThemeService.apply(themeName, mockEditorView);

      expect(mockReconfigure).not.toHaveBeenCalled();
      expect(mockDispatch).not.toHaveBeenCalled();
    });
  });
});
