import { describe, it, expect, vi, beforeEach } from 'vitest';
import { FTPService } from './ftp-service.js';

describe('FTPService.connect', () => {
  beforeEach(() => {
    // Reset internal state
    FTPService.connected = false;
    FTPService.host = '';
    FTPService.port = 80;
    FTPService.user = '';
    FTPService.pass = '';
    FTPService.protocol = 'webdav';

    // Mock global fetch
    global.fetch = vi.fn();

    // Clear localStorage
    localStorage.clear();
  });

  it('should successfully connect with valid credentials and return HTTP 200', async () => {
    // Mock successful fetch response
    global.fetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
    });

    const result = await FTPService.connect('example.com', 21, 'testuser', 'testpass', 'webdav');

    // Assert fetch was called correctly
    expect(global.fetch).toHaveBeenCalledWith('http://example.com:21/', {
      method: 'GET',
      headers: { 'Authorization': 'Basic dGVzdHVzZXI6dGVzdHBhc3M=' } // Base64 'testuser:testpass'
    });

    // Assert internal state
    expect(FTPService.host).toBe('example.com');
    expect(FTPService.port).toBe(21);
    expect(FTPService.user).toBe('testuser');
    expect(FTPService.pass).toBe('testpass');
    expect(FTPService.protocol).toBe('webdav');
    expect(FTPService.connected).toBe(true);

    // Assert returned result
    expect(result).toEqual({ ok: true, message: '✅ Connected to example.com:21' });

    // Assert profile saved to localStorage
    const savedProfiles = JSON.parse(localStorage.getItem('cp_ftp_profiles'));
    expect(savedProfiles['example.com:21']).toEqual({
      host: 'example.com',
      port: 21,
      user: 'testuser',
      protocol: 'webdav'
    });
  });

  it('should save credentials and mark connected even if fetch throws (CORS/blocked)', async () => {
    // Mock fetch throwing an error
    global.fetch.mockRejectedValueOnce(new Error('Network Error'));

    const result = await FTPService.connect('example.com', '2121', 'user', 'pass');

    // Assert internal state
    expect(FTPService.connected).toBe(true);

    // Port should be parsed as int
    expect(FTPService.port).toBe(2121);

    // Assert returned result
    expect(result).toEqual({ ok: true, message: '✅ Credentials saved for example.com' });
  });

  it('should strip http/https from host and handle https protocol correctly', async () => {
    global.fetch.mockResolvedValueOnce({ ok: true });

    const result = await FTPService.connect('https://my-ftp.com', 80, 'u', 'p', 'https');

    expect(FTPService.host).toBe('my-ftp.com');
    expect(FTPService._baseUrl).toBe('https://my-ftp.com:80');
    expect(global.fetch).toHaveBeenCalledWith('https://my-ftp.com:80/', expect.any(Object));
  });

  it('should default to port 80 if invalid port provided', async () => {
    global.fetch.mockResolvedValueOnce({ ok: true });

    await FTPService.connect('ftp.com', 'invalid-port', 'u', 'p', 'http');

    expect(FTPService.port).toBe(80);
    expect(FTPService._baseUrl).toBe('http://ftp.com:80');
  });
});
