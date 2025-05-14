import React, { createContext, useContext, useReducer, useEffect } from 'react';
import { AuthState, User } from '../types';
import api from '../utils/api';

interface AuthContextType extends AuthState {
  login: (email: string, password: string) => Promise<string>;
  register: (
    firstName: string,
    lastName: string,
    email: string,
    password: string,
    additionalData?: RegisterAdditionalData
  ) => Promise<void>;
  logout: () => void;
  clearError: () => void;
  updateUser: (userData: Partial<User>) => void;
}

interface RegisterAdditionalData {
  phone?: string;
  address?: {
    street: string;
    barangay: string;
    city: string;
    province: string;
    zipCode: string;
  };
  birthday?: string;
  referralCode?: string;
}

const initialState: AuthState = {
  user: null,
  token: localStorage.getItem('token'),
  isAuthenticated: false,
  isLoading: true,
  error: null,
};

type AuthAction =
  | { type: 'LOGIN_SUCCESS'; payload: { user: User; token: string } }
  | { type: 'REGISTER_SUCCESS'; payload: { user: User; token: string } }
  | { type: 'AUTH_ERROR'; payload: string }
  | { type: 'USER_LOADED'; payload: User }
  | { type: 'UPDATE_USER'; payload: User }
  | { type: 'LOGOUT' }
  | { type: 'CLEAR_ERROR' };

const authReducer = (state: AuthState, action: AuthAction): AuthState => {
  switch (action.type) {
    case 'USER_LOADED':
    case 'UPDATE_USER':
      return {
        ...state,
        isAuthenticated: true,
        isLoading: false,
        user: action.payload,
      };
    case 'LOGIN_SUCCESS':
    case 'REGISTER_SUCCESS':
      localStorage.setItem('token', action.payload.token);
      return {
        ...state,
        ...action.payload,
        isAuthenticated: true,
        isLoading: false,
        error: null,
      };
    case 'AUTH_ERROR':
    case 'LOGOUT':
      localStorage.removeItem('token');
      return {
        ...state,
        token: null,
        isAuthenticated: false,
        isLoading: false,
        user: null,
        error: action.type === 'AUTH_ERROR' ? action.payload : null,
      };
    case 'CLEAR_ERROR':
      return {
        ...state,
        error: null,
      };
    default:
      return state;
  }
};

const AuthContext = createContext<AuthContextType>({
  ...initialState,
  login: async () => '',
  register: async () => {},
  logout: () => {},
  clearError: () => {},
  updateUser: () => {},
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(authReducer, initialState);

  useEffect(() => {
    const loadUser = async () => {
      if (localStorage.token) {
        try {
          const res = await api.get('/auth/user');
          dispatch({
            type: 'USER_LOADED',
            payload: res.data,
          });
        } catch {
          dispatch({
            type: 'AUTH_ERROR',
            payload: 'Session expired. Please login again.',
          });
        }
      } else {
        dispatch({
          type: 'AUTH_ERROR',
          payload: 'Please login to continue.',
        });
      }
    };

    loadUser();
  }, []);

  const login = async (email: string, password: string): Promise<string> => {
    try {
      const res = await api.post('/auth/login', { email, password });
      dispatch({
        type: 'LOGIN_SUCCESS',
        payload: res.data,
      });
      
      // Return the appropriate redirect path based on user role
      return res.data.user.role === 'admin' ? '/admin/products' : '/dashboard';
    } catch (error) {
      const apiError = error as { response?: { data?: { message?: string } } };
      dispatch({
        type: 'AUTH_ERROR',
        payload: apiError.response?.data?.message || 'Login failed. Please try again.',
      });
      throw error;
    }
  };

  const register = async (
    firstName: string,
    lastName: string,
    email: string,
    password: string,
    additionalData?: RegisterAdditionalData
  ) => {
    try {
      const res = await api.post('/auth/register', {
        firstName,
        lastName,
        email,
        password,
        ...additionalData,
      });
      dispatch({
        type: 'REGISTER_SUCCESS',
        payload: res.data,
      });
    } catch (error) {
      const apiError = error as { response?: { data?: { message?: string } } };
      dispatch({
        type: 'AUTH_ERROR',
        payload: apiError.response?.data?.message || 'Registration failed. Please try again.',
      });
    }
  };

  const updateUser = (userData: Partial<User>) => {
    if (state.user) {
      dispatch({
        type: 'UPDATE_USER',
        payload: { ...state.user, ...userData },
      });
    }
  };

  const logout = () => {
    dispatch({ type: 'LOGOUT' });
  };

  const clearError = () => {
    dispatch({ type: 'CLEAR_ERROR' });
  };

  return (
    <AuthContext.Provider
      value={{
        user: state.user,
        token: state.token,
        isAuthenticated: state.isAuthenticated,
        isLoading: state.isLoading,
        error: state.error,
        login,
        register,
        logout,
        clearError,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};