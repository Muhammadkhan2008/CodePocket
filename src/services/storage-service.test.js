import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import "fake-indexeddb/auto";
import { StorageService } from './storage-service.js';

describe('StorageService', () => {
  beforeEach(() => {
    // Reset service state
    StorageService.backend = 'localStorage';
    StorageService.db = null;

    // Reset localStorage
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('init()', () => {
    it('should initialize with indexeddb on success', async () => {
      const result = await StorageService.init();
      expect(result.ok).toBe(true);
      expect(result.backend).toBe('indexeddb');
      expect(StorageService.backend).toBe('indexeddb');
      expect(StorageService.db).not.toBeNull();
    });

    it('should fallback to localStorage on indexeddb error', async () => {
      // Mock _initIDB to throw an error
      vi.spyOn(StorageService, '_initIDB').mockRejectedValueOnce(new Error('IDB error'));

      const result = await StorageService.init();

      expect(result.ok).toBe(true);
      expect(result.backend).toBe('localStorage');
      expect(StorageService.backend).toBe('localStorage');
    });

    it('should migrate files from localStorage to indexeddb', async () => {
      // Setup some files in localStorage
      localStorage.setItem('codepocket_files', JSON.stringify({
        '/test1.js': 'content1',
        '/test2.js': 'content2'
      }));

      await StorageService.init();

      // Verify they are in indexedDB
      const allFiles = await StorageService._idbGetAll();
      expect(allFiles.length).toBe(2);
      expect(allFiles.find(f => f.path === '/test1.js').content).toBe('content1');
      expect(allFiles.find(f => f.path === '/test2.js').content).toBe('content2');
    });
  });

  describe('File operations', () => {
    beforeEach(async () => {
      await StorageService.init();
    });

    it('should save and read a file successfully (IndexedDB + localStorage backup)', async () => {
      const saveResult = await StorageService.saveFile('/app.js', 'console.log("Hello");');
      expect(saveResult.ok).toBe(true);

      const readResult = await StorageService.readFile('/app.js');
      expect(readResult.ok).toBe(true);
      expect(readResult.content).toBe('console.log("Hello");');

      // Verify localStorage backup
      const lsBackup = JSON.parse(localStorage.getItem('codepocket_files') || '{}');
      expect(lsBackup['/app.js']).toBe('console.log("Hello");');
    });

    it('should handle saving with localStorage fallback', async () => {
      // Force localStorage fallback
      StorageService.backend = 'localStorage';
      StorageService.db = null;

      const saveResult = await StorageService.saveFile('/app.js', 'console.log("Fallback");');
      expect(saveResult.ok).toBe(true);

      const readResult = await StorageService.readFile('/app.js');
      expect(readResult.ok).toBe(true);
      expect(readResult.content).toBe('console.log("Fallback");');

      // Verify it was only saved to localStorage
      const lsBackup = JSON.parse(localStorage.getItem('codepocket_files') || '{}');
      expect(lsBackup['/app.js']).toBe('console.log("Fallback");');
    });

    it('should delete a file', async () => {
      await StorageService.saveFile('/app.js', 'test');

      const delResult = await StorageService.deleteFile('/app.js');
      expect(delResult.ok).toBe(true);

      const readResult = await StorageService.readFile('/app.js');
      expect(readResult.ok).toBe(false);
      expect(readResult.error).toBe('Not found');
    });

    it('should retrieve all files', async () => {
      await StorageService.saveFile('/file1.js', 'content1');
      await StorageService.saveFile('/file2.js', 'content2');

      const allResult = await StorageService.getAllFiles();
      expect(allResult.ok).toBe(true);
      expect(allResult.files).toHaveProperty('/file1.js', 'content1');
      expect(allResult.files).toHaveProperty('/file2.js', 'content2');
    });

    it('should handle reading non-existent file', async () => {
      const readResult = await StorageService.readFile('/missing.js');
      expect(readResult.ok).toBe(false);
      expect(readResult.error).toBe('Not found');
    });
  });

  describe('exportProject()', () => {
    beforeEach(async () => {
      await StorageService.init();

      // Since fake-indexeddb keeps state across describe blocks,
      // clear the files by getting all and deleting.
      const allResult = await StorageService.getAllFiles();
      if (allResult.ok && allResult.files) {
        for (const path of Object.keys(allResult.files)) {
          await StorageService.deleteFile(path);
        }
      }

      // Setup window/DOM globals needed for export
      global.URL.createObjectURL = vi.fn(() => 'blob:test-url');
      global.URL.revokeObjectURL = vi.fn();
    });

    it('should export all files successfully', async () => {
      await StorageService.saveFile('/main.js', 'code');

      const appendChildSpy = vi.spyOn(document.body, 'appendChild').mockImplementation(() => {});
      const removeChildSpy = vi.spyOn(document.body, 'removeChild').mockImplementation(() => {});

      const result = await StorageService.exportProject('test-export');

      expect(result.ok).toBe(true);
      expect(result.message).toContain('Exported 1 files');

      expect(global.URL.createObjectURL).toHaveBeenCalled();
      expect(appendChildSpy).toHaveBeenCalled();
      expect(removeChildSpy).toHaveBeenCalled();
      expect(global.URL.revokeObjectURL).toHaveBeenCalled();
    });
  });
});
