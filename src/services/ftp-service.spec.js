import { describe, it, expect, vi, beforeEach } from 'vitest';
import { FTPService } from './ftp-service.js';

describe('FTPService.listFiles', () => {
  beforeEach(() => {
    // Reset service state
    FTPService.connected = false;
    FTPService._baseUrl = 'http://test.com';
    FTPService.user = 'test';
    FTPService.pass = 'test';
    vi.resetAllMocks();
  });

  it('should return error if not connected', async () => {
    const result = await FTPService.listFiles();
    expect(result).toEqual({ ok: false, error: 'Not connected', files: [] });
  });

  it('should return error if WebDAV PROPFIND throws', async () => {
    FTPService.connected = true;
    global.fetch = vi.fn().mockRejectedValue(new Error('Network error during PROPFIND'));

    const result = await FTPService.listFiles();

    expect(result).toEqual({ ok: false, error: 'Network error during PROPFIND', files: [] });
    expect(global.fetch).toHaveBeenCalledTimes(1);
    expect(global.fetch.mock.calls[0][1].method).toBe('PROPFIND');
  });

  it('should return error if HTTP plain listing fetch throws after PROPFIND fails with non-207 status', async () => {
    FTPService.connected = true;
    global.fetch = vi.fn()
      .mockResolvedValueOnce({ status: 405 }) // PROPFIND fails
      .mockRejectedValueOnce(new Error('Network error during HTTP listing')); // fallback fails

    const result = await FTPService.listFiles();

    expect(result).toEqual({ ok: false, error: 'Network error during HTTP listing', files: [] });
    expect(global.fetch).toHaveBeenCalledTimes(2);
    expect(global.fetch.mock.calls[0][1].method).toBe('PROPFIND');
    expect(global.fetch.mock.calls[1][1].method).toBeUndefined(); // defaults to GET for HTTP listing
  });

  it('should handle XML parsing errors gracefully when PROPFIND returns 207 but with invalid XML', async () => {
    FTPService.connected = true;
    const invalidXml = '<invalid><unclosed>';
    global.fetch = vi.fn().mockResolvedValue({
      status: 207,
      text: vi.fn().mockResolvedValue(invalidXml)
    });

    // Override DOMParser to simulate parsing error if the browser environment parsing doesn't throw but returns a document with an error node
    // In jsdom it doesn't throw, but returns a valid document. Wait, let's see how _parseWebDAV handles bad xml.
    // It uses doc.querySelectorAll('response'). If the XML is invalid, querySelectorAll('response') will just return empty NodeList.
    // So it will just return an empty array.
    const result = await FTPService.listFiles();
    expect(result).toEqual({ ok: true, files: [] });
  });

  it('should return parsed files if HTTP plain listing succeeds', async () => {
    FTPService.connected = true;
    const htmlListing = `
      <html>
        <body>
          <a href="file1.txt">file1.txt</a>
          <a href="dir/">dir/</a>
        </body>
      </html>
    `;
    global.fetch = vi.fn()
      .mockResolvedValueOnce({ status: 405 }) // PROPFIND fails
      .mockResolvedValueOnce({ text: vi.fn().mockResolvedValue(htmlListing) }); // HTTP plain listing succeeds

    const result = await FTPService.listFiles();
    expect(result.ok).toBe(true);
    expect(result.files.length).toBe(2);
    expect(result.files[0].name).toBe('file1.txt');
    expect(result.files[1].name).toBe('dir');
    expect(result.files[1].type).toBe('dir');
  });

  it('should return error if text() parsing throws during PROPFIND', async () => {
    FTPService.connected = true;
    global.fetch = vi.fn().mockResolvedValue({
      status: 207,
      text: vi.fn().mockRejectedValue(new Error('Failed to read response body'))
    });

    const result = await FTPService.listFiles();
    expect(result).toEqual({ ok: false, error: 'Failed to read response body', files: [] });
  });

});
