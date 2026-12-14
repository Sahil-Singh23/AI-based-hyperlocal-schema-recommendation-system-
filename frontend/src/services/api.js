import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const apiClient = axios.create({
  baseURL: API_URL,
  timeout: 15000,
});

export const fetchSchemesFromGov = async () => {
  try {
    const response = await apiClient.post('/admin/sync-schemes', {}, { timeout: 120000 });
    return response.data;
  } catch (error) {
    if (error.response && error.response.data && error.response.data.error) {
      throw new Error(error.response.data.error);
    }
    if (error.code === 'ECONNABORTED') {
      throw new Error('Sync is continuing in the background daemon. Check Audit Terminal for live progress.');
    }
    throw new Error('Unable to connect to backend server or database.');
  }
};

export const getSyncLogs = async () => {
  try {
    const response = await apiClient.get('/admin/sync-logs');
    return response.data;
  } catch (error) {
    console.error('Failed to fetch sync logs', error);
    return { logs: [] };
  }
};

export const getDataSources = async () => {
  try {
    const response = await apiClient.get('/admin/data-sources');
    return response.data;
  } catch (error) {
    console.error('Failed to fetch data sources', error);
    return [];
  }
};

export const getStoredSchemes = async () => {
  try {
    const response = await apiClient.get('/schemes');
    return response.data;
  } catch (error) {
    console.error('Failed to fetch schemes', error);
    return [];
  }
};

export const getRegisteredFarmers = async () => {
  try {
    const response = await apiClient.get('/admin/farmers');
    return response.data;
  } catch (error) {
    console.error('Failed to fetch registered farmers', error);
    return [];
  }
};

export const updateFarmerStatus = async (farmerId, status) => {
  try {
    const response = await apiClient.patch(`/admin/farmers/${farmerId}/status`, { status });
    return response.data;
  } catch (error) {
    console.error('Failed to update farmer status', error);
    throw error;
  }
};

export const deleteFarmerAccount = async (farmerId) => {
  try {
    const response = await apiClient.delete(`/admin/farmers/${farmerId}`);
    return response.data;
  } catch (error) {
    console.error('Failed to delete farmer account', error);
    throw error;
  }
};

export const createFarmerProfile = async (profileData) => {
  try {
    const response = await apiClient.post('/farmers', profileData);
    return response.data;
  } catch (error) {
    console.error('Failed to save farmer profile', error);
    // Silent fail for profile saving as recommendations can still proceed
    return profileData; 
  }
};

export const updateNotificationPreference = async ({ id, email, email_notifications }) => {
  try {
    const response = await apiClient.patch('/farmers/notifications', {
      id,
      email,
      email_notifications
    });
    return response.data;
  } catch (error) {
    console.error('Failed to update email notification preference', error);
    throw new Error(error.response?.data?.error || 'Failed to update notification preference.');
  }
};

export const getRecommendations = async (profileData) => {
  try {
    const response = await apiClient.post('/recommendations', profileData);
    return response.data;
  } catch (error) {
    if (error.response && error.response.data && error.response.data.error) {
      throw new Error(error.response.data.error);
    }
    throw new Error('Recommendation service is unavailable.');
  }
};

export const getExportCsvUrl = () => {
  return `${API_URL}/admin/export-csv`;
};

// ─────────────────────────────────────────────────────────────
// Farmer Authentication Pipeline
// ─────────────────────────────────────────────────────────────
export const registerFarmer = async (userData) => {
  try {
    const response = await apiClient.post('/auth/register', userData);
    if (response.data?.user) {
      localStorage.setItem('farmer_auth_session', JSON.stringify(response.data.user));
    }
    return response.data;
  } catch (error) {
    if (error.response?.data?.error) {
      throw new Error(error.response.data.error);
    }
    throw new Error('Registration failed. Please check your details.');
  }
};

export const loginFarmer = async (credentials) => {
  try {
    const response = await apiClient.post('/auth/login', credentials);
    if (response.data?.user) {
      localStorage.setItem('farmer_auth_session', JSON.stringify(response.data.user));
    }
    return response.data;
  } catch (error) {
    if (error.response?.data?.error) {
      throw new Error(error.response.data.error);
    }
    throw new Error('Invalid email or password.');
  }
};

export const sendAuthOTP = async (email, purpose = 'register') => {
  try {
    const response = await apiClient.post('/auth/send-otp', { email, purpose });
    return response.data;
  } catch (error) {
    if (error.response?.data?.error) {
      throw new Error(error.response.data.error);
    }
    throw new Error('Failed to send verification OTP.');
  }
};

export const resetFarmerPassword = async (resetData) => {
  try {
    const response = await apiClient.post('/auth/reset-password', resetData);
    return response.data;
  } catch (error) {
    if (error.response?.data?.error) {
      throw new Error(error.response.data.error);
    }
    throw new Error('Failed to reset password. Please verify your OTP.');
  }
};

export const resetFarmerPasswordWithToken = async (tokenData) => {
  try {
    const response = await apiClient.post('/auth/reset-password-with-token', tokenData);
    return response.data;
  } catch (error) {
    if (error.response?.data?.error) {
      throw new Error(error.response.data.error);
    }
    throw new Error('Failed to reset password using token link.');
  }
};

export const logoutFarmer = () => {
  localStorage.removeItem('farmer_auth_session');
};

export const getAuthFarmer = () => {
  try {
    const saved = localStorage.getItem('farmer_auth_session');
    return saved ? JSON.parse(saved) : null;
  } catch (_) {
    return null;
  }
};

// ─────────────────────────────────────────────────────────────
// Real Free Email Notifications API
// ─────────────────────────────────────────────────────────────
export const sendDossierEmail = async (email, farmer, recommendations, agroProfile) => {
  try {
    const response = await apiClient.post('/notifications/send-dossier-email', {
      email,
      farmer,
      recommendations,
      agroProfile
    });
    return response.data;
  } catch (error) {
    if (error.response?.data?.error) {
      throw new Error(error.response.data.error);
    }
    throw new Error('Failed to send scheme dossier email.');
  }
};

export const sendTestNotificationEmail = async (email, farmerName) => {
  try {
    const response = await apiClient.post('/notifications/send-test-email', {
      email,
      farmerName
    });
    return response.data;
  } catch (error) {
    if (error.response?.data?.error) {
      throw new Error(error.response.data.error);
    }
    throw new Error('Failed to send test email notification.');
  }
};

export const getNotificationLogs = async () => {
  try {
    const response = await apiClient.get('/notifications/logs');
    return response.data;
  } catch (error) {
    console.error('Failed to fetch notification logs:', error);
    return { logs: [] };
  }
};

// ─────────────────────────────────────────────────────────────
// Live "AI vs Traditional Database Query" Comparative Benchmark API
// ─────────────────────────────────────────────────────────────
export const runAIvsSQLComparison = async (payload) => {
  try {
    const response = await apiClient.post('/ai/compare-sql', payload);
    return response.data;
  } catch (error) {
    if (error.response?.data?.error) {
      throw new Error(error.response.data.error);
    }
    throw new Error('Failed to execute AI vs SQL comparison.');
  }
};

