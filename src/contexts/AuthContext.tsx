import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { authService, User } from '../services/authService';

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; message?: string }>;
  register: (userData: {
    email: string;
    password: string;
    full_name: string;
    phone?: string;
    address?: string;
  }) => Promise<{ success: boolean; message?: string }>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Initialize auth state on app start
  useEffect(() => {
    initializeAuth();
  }, []);

  const initializeAuth = async () => {
    try {
      setIsLoading(true);

      // DEVELOPMENT: Clear stored auth data on app start to force login
      // Remove this in production to maintain user sessions
      if (__DEV__) {
        console.log('Development mode: Clearing stored authentication data');
        await authService.logout();
      }

      // PRODUCTION: Validate stored token with backend
      // Uncomment this block and remove the __DEV__ block above for production
      /*
      const isAuth = await authService.isAuthenticated();
      if (isAuth) {
        const token = await authService.getToken();
        if (token) {
          try {
            // Validate token with backend (you can implement this endpoint)
            const response = await fetch(`${API_ENDPOINTS.BASE_URL}/api/auth/validate`, {
              headers: { Authorization: `Bearer ${token}` }
            });
            if (response.ok) {
              const currentUser = await authService.getCurrentUser();
              setUser(currentUser);
            } else {
              // Token invalid, clear stored data
              await authService.logout();
            }
          } catch (error) {
            // Network error, clear stored data to be safe
            await authService.logout();
          }
        }
      }
      */

      const isAuth = await authService.isAuthenticated();
      if (isAuth) {
        const currentUser = await authService.getCurrentUser();
        setUser(currentUser);
      }
    } catch (error) {
      console.error('Error initializing auth:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (email: string, password: string) => {
    try {
      setIsLoading(true);
      const response = await authService.login(email, password);

      if (response.success && response.data) {
        setUser(response.data.user);
        return { success: true };
      }

      // Handle specific error cases with user-friendly messages
      let errorMessage = response.message || 'Login failed';

      if (response.message?.includes('Too many')) {
        errorMessage = 'Too many login attempts. Please wait a few minutes before trying again.';
      } else if (response.message?.includes('Invalid credentials')) {
        errorMessage = 'Invalid email or password. Please check your credentials and try again.';
      } else if (response.message?.includes('Network error')) {
        errorMessage = 'Connection failed. Please check your internet connection and try again.';
      }

      return {
        success: false,
        message: errorMessage
      };
    } catch (error: any) {
      console.error('Login error:', error);

      // Provide specific error messages based on error type
      let errorMessage = 'An unexpected error occurred';

      if (error.message?.includes('Network Error') || error.code === 'ERR_NETWORK') {
        errorMessage = 'Unable to connect to server. Please check your connection and try again.';
      } else if (error.response?.status === 429) {
        errorMessage = 'Too many login attempts. Please wait a few minutes before trying again.';
      } else if (error.response?.status === 401) {
        errorMessage = 'Invalid email or password. Please check your credentials.';
      } else if (error.response?.status >= 500) {
        errorMessage = 'Server error. Please try again in a few moments.';
      }

      return {
        success: false,
        message: errorMessage
      };
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (userData: {
    email: string;
    password: string;
    full_name: string;
    phone?: string;
    address?: string;
  }) => {
    try {
      setIsLoading(true);
      const response = await authService.register(userData);

      if (response.success && response.data) {
        setUser(response.data.user);
        return { success: true };
      }

      // Handle specific error cases with user-friendly messages
      let errorMessage = response.message || 'Registration failed';

      if (response.message?.includes('already exists')) {
        errorMessage = 'An account with this email already exists. Please try logging in instead.';
      } else if (response.message?.includes('Too many')) {
        errorMessage = 'Too many registration attempts. Please wait a few minutes before trying again.';
      } else if (response.message?.includes('Network error')) {
        errorMessage = 'Connection failed. Please check your internet connection and try again.';
      } else if (response.message?.includes('required')) {
        errorMessage = 'Please fill in all required fields.';
      }

      return {
        success: false,
        message: errorMessage
      };
    } catch (error: any) {
      console.error('Registration error:', error);

      // Provide specific error messages based on error type
      let errorMessage = 'An unexpected error occurred';

      if (error.message?.includes('Network Error') || error.code === 'ERR_NETWORK') {
        errorMessage = 'Unable to connect to server. Please check your connection and try again.';
      } else if (error.response?.status === 429) {
        errorMessage = 'Too many registration attempts. Please wait a few minutes before trying again.';
      } else if (error.response?.status === 400) {
        errorMessage = 'Invalid information provided. Please check your details and try again.';
      } else if (error.response?.status === 409) {
        errorMessage = 'An account with this email already exists. Please try logging in instead.';
      } else if (error.response?.status >= 500) {
        errorMessage = 'Server error. Please try again in a few moments.';
      }

      return {
        success: false,
        message: errorMessage
      };
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    try {
      setIsLoading(true);
      await authService.logout();
      setUser(null);
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const refreshUser = async () => {
    try {
      const currentUser = await authService.getCurrentUser();
      setUser(currentUser);
    } catch (error) {
      console.error('Error refreshing user:', error);
    }
  };

  const value: AuthContextType = {
    user,
    isLoading,
    isAuthenticated: !!user,
    login,
    register,
    logout,
    refreshUser,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};