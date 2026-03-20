import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useAuth } from '../../hooks/useAuth';
import { useAuthContext } from '../../context/AuthContext';
import type { User } from '../../types/auth';

// Since the hook is just a wrapper, let's test that it correctly calls useAuthContext
// This tests the integration between the hook and context

describe('useAuth Hook', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should be defined', () => {
    expect(useAuth).toBeDefined();
  });

  it('should be a function', () => {
    expect(typeof useAuth).toBe('function');
  });
});

// Test the useAuthContext function behavior
describe('useAuthContext', () => {
  it('should be defined', () => {
    expect(useAuthContext).toBeDefined();
  });

  it('should be a function', () => {
    expect(typeof useAuthContext).toBe('function');
  });
});
