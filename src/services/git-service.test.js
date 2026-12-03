import { describe, it, expect, beforeEach } from 'vitest';
import { GitService } from './git-service.js';

describe('GitService.init', () => {
  beforeEach(() => {
    // Reset GitService state
    GitService.token = '';
    GitService.owner = '';
    GitService.repo = '';
    GitService.branch = 'main';
    GitService.connected = false;

    // Clear localStorage
    localStorage.clear();
  });

  it('should initialize correctly with valid parameters', () => {
    const result = GitService.init('test-token', 'test-owner', 'test-repo', 'dev');

    expect(result.ok).toBe(true);
    expect(result.message).toBe('✅ Git: test-owner/test-repo');

    expect(GitService.token).toBe('test-token');
    expect(GitService.owner).toBe('test-owner');
    expect(GitService.repo).toBe('test-repo');
    expect(GitService.branch).toBe('dev');
    expect(GitService.connected).toBe(true);

    expect(localStorage.getItem('cp_git_config')).toBe(JSON.stringify({ owner: 'test-owner', repo: 'test-repo', branch: 'dev' }));
    expect(localStorage.getItem('cp_git_token')).toBe('test-token');
  });

  it('should default branch to main if not provided', () => {
    GitService.init('test-token', 'test-owner', 'test-repo');
    expect(GitService.branch).toBe('main');
  });

  it('should handle missing parameters', () => {
    const result = GitService.init('', 'test-owner', 'test-repo');

    expect(result.ok).toBe(false);
    expect(result.message).toBe('Missing config');
    expect(GitService.connected).toBe(false);

    expect(localStorage.getItem('cp_git_config')).toBeNull();
    expect(localStorage.getItem('cp_git_token')).toBeNull();
  });
});
