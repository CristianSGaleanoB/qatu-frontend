import { apiClient } from './apiClient.js';

export class StoreService {
  /**
   * Sets up a new store.
   * @param {FormData} formData - The store data from the form, including files.
   * @returns {Promise<object>} The created store from the API.
   */
  async setUpStore(formData) {
    try {
      return await apiClient.postFormData('/stores', formData);
    } catch (error) {
      console.error('Error in StoreService.setUpStore:', error);
      // Re-throwing the error preserves the original error message from the apiClient
      throw new Error(error.message || 'Failed to set up store.');
    }
  }

  async getMyStore() {
    try {
      return await apiClient.get('/stores/mine');
    } catch (error) {
      if (error.message.includes('No store found')) {
        return null;
      }
      console.error('Error in StoreService.getMyStore:', error);
      throw error;
    }
  }
}
