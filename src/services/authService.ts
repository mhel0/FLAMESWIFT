import axios from 'axios';
import * as SecureStore from 'expo-secure-store';
import { API_ENDPOINTS, STORAGE_KEYS } from '../../shared/constants';

export interface User {
  id: string;
  email: string;
  full_name: string;
  phone?: string;
  address?: string;
  role: 'admin' | 'customer';
}

export interface AuthResponse {
  success: boolean;
  data?: {
    token: string;
    user: User;
  };
  message?: string;
}

class AuthService {
  private token: string | null = null;

  // Store token securely
  private async storeToken(token: string): Promise<void> {
    try {
      await SecureStore.setItemAsync(STORAGE_KEYS.AUTH_TOKEN, token);
      this.token = token;
    } catch (error) {
      console.error('Error storing token:', error);
    }
  }

  // Get stored token
  private async getStoredToken(): Promise<string | null> {
    try {
      const token = await SecureStore.getItemAsync(STORAGE_KEYS.AUTH_TOKEN);
      this.token = token;
      return token;
    } catch (error) {
      console.error('Error getting token:', error);
      return null;
    }
  }

  // Remove stored token
  private async removeToken(): Promise<void> {
    try {
      await SecureStore.deleteItemAsync(STORAGE_KEYS.AUTH_TOKEN);
      this.token = null;
    } catch (error) {
      console.error('Error removing token:', error);
    }
  }

  // Store user data
  private async storeUserData(user: User): Promise<void> {
    try {
      await SecureStore.setItemAsync(STORAGE_KEYS.USER_DATA, JSON.stringify(user));
    } catch (error) {
      console.error('Error storing user data:', error);
    }
  }

  // Get stored user data
  async getStoredUserData(): Promise<User | null> {
    try {
      const userData = await SecureStore.getItemAsync(STORAGE_KEYS.USER_DATA);
      return userData ? JSON.parse(userData) : null;
    } catch (error) {
      console.error('Error getting user data:', error);
      return null;
    }
  }

  // Remove stored user data
  private async removeUserData(): Promise<void> {
    try {
      await SecureStore.deleteItemAsync(STORAGE_KEYS.USER_DATA);
    } catch (error) {
      console.error('Error removing user data:', error);
    }
  }

  // Login via backend API
  async login(email: string, password: string): Promise<AuthResponse> {
    try {
      console.log('🔐 AuthService: Starting login attempt');
      console.log('📧 Email:', email);
      console.log('🌐 API URL:', `${API_ENDPOINTS.BASE_URL}/api/auth/login`);

      const requestPayload = {
        email,
        password,
      };
      console.log('📤 Request payload:', { ...requestPayload, password: '[HIDDEN]' });

      const response = await axios.post(`${API_ENDPOINTS.BASE_URL}/api/auth/login`, requestPayload, {
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'MobileApp/1.0',
        },
        timeout: 10000, // 10 second timeout
      });

      console.log('📥 Response status:', response.status);
      console.log('📥 Response data:', response.data);

      if (response.data.success && response.data.data) {
        const { token, user } = response.data.data;
        console.log('✅ Login successful, storing credentials');

        await this.storeToken(token);
        await this.storeUserData(user);

        return {
          success: true,
          data: {
            token,
            user,
          },
        };
      }

      console.log('⚠️ Login failed - no success/data in response');
      return {
        success: false,
        message: response.data.message || 'Login failed',
      };
    } catch (error: any) {
      console.error('❌ Login error details:', {
        message: error.message,
        code: error.code,
        response: error.response ? {
          status: error.response.status,
          statusText: error.response.statusText,
          data: error.response.data,
          headers: error.response.headers,
        } : null,
        request: error.request ? {
          url: error.request._url,
          method: error.request._method,
        } : null,
        config: error.config ? {
          url: error.config.url,
          method: error.config.method,
          headers: error.config.headers,
        } : null,
      });

      if (error.response) {
        // Server responded with error status
        console.error('🚨 Server error response:', error.response.status, error.response.data);
        return {
          success: false,
          message: error.response.data?.message || `Server error: ${error.response.status}`,
        };
      } else if (error.request) {
        // Network error - no response received
        console.error('🌐 Network error - no response received');
        console.error('🔍 Possible causes:');
        console.error('   - Backend server not running');
        console.error('   - Wrong API URL:', API_ENDPOINTS.BASE_URL);
        console.error('   - Network connectivity issues');
        console.error('   - Firewall blocking connection');
        return {
          success: false,
          message: 'Network error. Please check your connection and API URL.',
        };
      } else {
        // Other error
        console.error('⚠️ Other axios error:', error.message);
        return {
          success: false,
          message: 'An unexpected error occurred.',
        };
      }
    }
  }

  // Register via backend API
  async register(userData: {
    email: string;
    password: string;
    full_name: string;
    phone?: string;
    address?: string;
  }): Promise<AuthResponse> {
    try {
      console.log('📝 AuthService: Starting registration attempt');
      console.log('📧 Email:', userData.email);
      console.log('🌐 API URL:', `${API_ENDPOINTS.BASE_URL}/api/auth/register`);

      const requestPayload = { ...userData };
      console.log('📤 Request payload:', { ...requestPayload, password: '[HIDDEN]' });

      const response = await axios.post(`${API_ENDPOINTS.BASE_URL}/api/auth/register`, requestPayload, {
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'MobileApp/1.0',
        },
        timeout: 10000, // 10 second timeout
      });

      console.log('📥 Response status:', response.status);
      console.log('📥 Response data:', response.data);

      if (response.data.success && response.data.data) {
        const { token, user } = response.data.data;
        console.log('✅ Registration successful, storing credentials');

        await this.storeToken(token);
        await this.storeUserData(user);

        return {
          success: true,
          data: {
            token,
            user,
          },
        };
      }

      console.log('⚠️ Registration failed - no success/data in response');
      return {
        success: false,
        message: response.data.message || 'Registration failed',
      };
    } catch (error: any) {
      console.error('❌ Registration error details:', {
        message: error.message,
        code: error.code,
        response: error.response ? {
          status: error.response.status,
          statusText: error.response.statusText,
          data: error.response.data,
          headers: error.response.headers,
        } : null,
        request: error.request ? {
          url: error.request._url,
          method: error.request._method,
        } : null,
        config: error.config ? {
          url: error.config.url,
          method: error.config.method,
          headers: error.config.headers,
        } : null,
      });

      if (error.response) {
        // Server responded with error status
        console.error('🚨 Server error response:', error.response.status, error.response.data);
        return {
          success: false,
          message: error.response.data?.message || `Server error: ${error.response.status}`,
        };
      } else if (error.request) {
        // Network error - no response received
        console.error('🌐 Network error - no response received');
        console.error('🔍 Possible causes:');
        console.error('   - Backend server not running');
        console.error('   - Wrong API URL:', API_ENDPOINTS.BASE_URL);
        console.error('   - Network connectivity issues');
        console.error('   - Firewall blocking connection');
        return {
          success: false,
          message: 'Network error. Please check your connection and API URL.',
        };
      } else {
        // Other error
        console.error('⚠️ Other axios error:', error.message);
        return {
          success: false,
          message: 'An unexpected error occurred.',
        };
      }
    }
  }

  // Logout
  async logout(): Promise<void> {
    try {
      // Clear local storage
      await this.removeToken();
      await this.removeUserData();

      // Optionally call backend logout endpoint
      try {
        await axios.post(`${API_ENDPOINTS.BASE_URL}/api/auth/logout`);
      } catch (error) {
        // Backend logout is optional, don't fail if it doesn't work
        console.log('Backend logout not available');
      }
    } catch (error) {
      console.error('Logout error:', error);
    }
  }

  // Check if user is authenticated
  async isAuthenticated(): Promise<boolean> {
    try {
      const token = await this.getStoredToken();
      const user = await this.getStoredUserData();
      return !!(token && user);
    } catch (error) {
      return false;
    }
  }

  // Get current user
  async getCurrentUser(): Promise<User | null> {
    return await this.getStoredUserData();
  }

  // Get auth token
  async getToken(): Promise<string | null> {
    return await this.getStoredToken();
  }

  // Validate token with backend
  async validateToken(): Promise<boolean> {
    try {
      const token = await this.getToken();
      if (!token) return false;

      // You can add token validation logic here
      // For now, just check if token exists
      return true;
    } catch (error) {
      return false;
    }
  }
}

export const authService = new AuthService();