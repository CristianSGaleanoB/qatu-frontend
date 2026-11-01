import { apiClient } from './apiClient.js';

export class CategoryService {
  /**
   * Public list of active categories.
   */
  async listPublic() {
    try {
      return await apiClient.get('/categories');
    } catch (error) {
      console.error('Error in CategoryService.listPublic:', error);
      throw error;
    }
  }

  /**
   * Create a new category (admin only).
   */
  async createCategory(data) {
    try {
      return await apiClient.post('/categories', data);
    } catch (error) {
      console.error('Error in CategoryService.createCategory:', error);
      throw error;
    }
  }

  /**
   * Update an existing category (admin only).
   */
  async updateCategory(id, data) {
    try {
      return await apiClient.patch(`/categories/${id}`, data);
    } catch (error) {
      console.error('Error in CategoryService.updateCategory:', error);
      throw error;
    }
  }
}

export const categoryService = new CategoryService();
