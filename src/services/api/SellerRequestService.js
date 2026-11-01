import { apiClient } from './apiClient.js';

export class SellerRequestService {
  /**
   * Fetches all seller requests.
   * @returns {Promise<Array>} A list of all seller requests.
   */
  async getAll() {
    try {
      return await apiClient.get('/seller-requests?include=user');
    } catch (error) {
      console.error('Error in SellerRequestService.getAll:', error);
      throw error;
    }
  }

  /**
   * Fetches the current user's seller request.
   * @returns {Promise<object>} The seller request or null if not found.
   */
  async getMyRequest() {
    try {
      return await apiClient.get('/seller-requests/my-request');
    } catch (error) {
      if (error.status === 404) {
        return null;
      }
      console.error('Error in SellerRequestService.getMyRequest:', error);
      throw error;
    }
  }

  /**
   * Submits a new seller request.
   * @param {object} requestData - The data for the seller request.
   * @returns {Promise<object>} The created seller request from the API.
   */
  async createSellerRequest(requestData) {
    try {
      return await apiClient.post('/seller-requests', requestData);
    } catch (error) {
      console.error('Error in SellerRequestService.createSellerRequest:', error);
      throw error;
    }
  }

  /**
   * Reviews a seller request.
   * @param {string} id - The ID of the seller request to review.
   * @param {object} reviewData - The review data (e.g., { status: 'approved' }).
   * @returns {Promise<object>} The updated seller request.
   */
  async review(id, reviewData) {
    try {
      return await apiClient.patch(`/seller-requests/${id}/review`, reviewData);
    } catch (error) {
      console.error('Error in SellerRequestService.review:', error);
      throw error;
    }
  }
}

export const sellerRequestService = new SellerRequestService();
