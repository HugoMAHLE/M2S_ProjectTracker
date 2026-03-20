import { useAuthContext } from '../context/AuthContext';

/**
 * Custom hook to access authentication context
 * Provides user data, authentication status, and auth methods
 */
export function useAuth() {
  const context = useAuthContext();
  return context;
}
