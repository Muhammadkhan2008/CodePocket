import { describe, it, expect, beforeEach, vi } from 'vitest';
import { StorageService } from './storage-service.js';

describe('StorageService._migrate()', () => {
  beforeEach(() => {
    // Reset backend to default
    StorageService.backend = 'localStorage';
    vi.clearAllMocks();

    // Mock localStorage
    const localStorageMock = {
      getItem: vi.fn(),
      setItem: vi.fn(),
      clear: vi.fn()
    };
    vi.stubGlobal('localStorage', localStorageMock);

    // Mock StorageService._idbPut
    StorageService._idbPut = vi.fn().mockResolvedValue(undefined);
  });

  it('should migrate files when backend is indexeddb and localStorage has data', async () => {
    StorageService.backend = 'indexeddb';
    const mockFiles = {
      'file1.js': 'console.log("hello");',
      'file2.txt': 'hello world'
    };
    global.localStorage.getItem.mockReturnValue(JSON.stringify(mockFiles));

    // Mock Date.now() to make the `modified` field deterministic in assertions
    const mockDate = 1620000000000;
    const dateSpy = vi.spyOn(Date, 'now').mockReturnValue(mockDate);

    await StorageService._migrate();

    expect(global.localStorage.getItem).toHaveBeenCalledWith('codepocket_files');
    expect(StorageService._idbPut).toHaveBeenCalledTimes(2);
    expect(StorageService._idbPut).toHaveBeenCalledWith({
      path: 'file1.js',
      content: 'console.log("hello");',
      modified: mockDate
    });
    expect(StorageService._idbPut).toHaveBeenCalledWith({
      path: 'file2.txt',
      content: 'hello world',
      modified: mockDate
    });

    dateSpy.mockRestore();
  });

  it('should not migrate if localStorage has no data', async () => {
    StorageService.backend = 'indexeddb';
    global.localStorage.getItem.mockReturnValue(null);

    await StorageService._migrate();

    expect(global.localStorage.getItem).toHaveBeenCalledWith('codepocket_files');
    expect(StorageService._idbPut).not.toHaveBeenCalled();
  });

  it('should gracefully handle invalid JSON in localStorage', async () => {
    StorageService.backend = 'indexeddb';
    global.localStorage.getItem.mockReturnValue('invalid-json');

    // Shouldn't throw
    await expect(StorageService._migrate()).resolves.toBeUndefined();
    expect(StorageService._idbPut).not.toHaveBeenCalled();
  });

  it('should not migrate if backend is not indexeddb', async () => {
    StorageService.backend = 'localStorage';
    const mockFiles = { 'file1.js': 'content' };
    global.localStorage.getItem.mockReturnValue(JSON.stringify(mockFiles));

    await StorageService._migrate();

    expect(global.localStorage.getItem).toHaveBeenCalledWith('codepocket_files');
    expect(StorageService._idbPut).not.toHaveBeenCalled();
  });

  it('should gracefully handle if _idbPut throws an error', async () => {
    StorageService.backend = 'indexeddb';
    const mockFiles = { 'file1.js': 'content' };
    global.localStorage.getItem.mockReturnValue(JSON.stringify(mockFiles));

    // Simulate IDB failure
    StorageService._idbPut.mockRejectedValue(new Error('IndexedDB error'));

    // Shouldn't throw
    await expect(StorageService._migrate()).resolves.toBeUndefined();
    expect(StorageService._idbPut).toHaveBeenCalledTimes(1);
  });
});
