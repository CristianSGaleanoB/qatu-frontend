import { apiClient } from './apiClient.js';

class UserService {
  /**
   * Fetches the profile of the currently authenticated user.
   * @returns {Promise<object>} The user profile from the API.
   */
  async getMe() {
    try {
      return await apiClient.get('/users/me');
    } catch (error) {
      console.error('Error in UserService.getMe:', error);
      if (error.message.includes('401') || error.message.includes('404')) {
        return null;
      }
      throw error;
    }
  }

  async updateProfile(updates) {
    try {
      return await apiClient.patch('/users/me', updates);
    } catch (error) {
      console.error('Error in UserService.updateProfile:', error);

      if (error.response && error.response.status === 400) {
        throw new Error('Invalid data. Please check your input.');
      } else if (error.response && error.response.status === 401) {
        throw new Error('You are not authorized to update this profile.');
      } else if (error.response && error.response.status === 404) {
        throw new Error('User not found.');
      } else if (error.response && error.response.status === 500) {
        throw new Error('Server error. Please try again later.');
      }

      throw error;
    }
  }
}

export const userService = new UserService();
