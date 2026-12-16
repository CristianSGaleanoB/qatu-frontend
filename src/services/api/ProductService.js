import { apiClient } from './apiClient.js';

export class ProductService {
  /**
   * Publishes a new product (multipart/form-data).
   * @param {FormData} productData
   */
  async publishProduct(productData) {
    try {
      return await apiClient.postFormData('/products', productData);
    } catch (error) {
      console.error('Error in ProductService.publishProduct:', error);
      throw error;
    }
  }

  /**
   * Gets a list of all categories.
   */
  async getCategories() {
    try {
      return await apiClient.get('/categories');
    } catch (error) {
      console.error('Error in ProductService.getCategories:', error);
      throw error;
    }
  }

  /**
   * Gets a paginated list of products (public).
   * Adjust query params as needed.
   */
  async getProducts(params = {}) {
    try {
      const query = new URLSearchParams(params).toString();
      const endpoint = query ? `/products?${query}` : '/products';
      return await apiClient.get(endpoint);
    } catch (error) {
      console.error('Error in ProductService.getProducts:', error);
      throw error;
    }
  }

  /**
   * Gets product details by id (public).
   * Used by ProductDetailView.
   */
  async getProductById(productId) {
    try {
      return await apiClient.get(`/products/${productId}`);
    } catch (error) {
      console.error('Error in ProductService.getProductById:', error);
      throw error;
    }
  }

  /**
   * Returns products belonging to the currently authenticated seller.
   * Used in UserProfile (My Products).
   */
  async getMyProducts() {
    try {
      return await apiClient.get('/products/mine');
    } catch (error) {
      console.error('Error in ProductService.getMyProducts:', error);
      throw error;
    }
  }

  /**
   * Searches for products.
   * @param {string} query
   * @param {object} options - Extra query params, such as sort
   */
  async searchProducts(query, options = {}) {
    try {
      const params = new URLSearchParams({ q: query, ...options });
      const endpoint = `/products/search?${params}`;
      return await apiClient.get(endpoint);
    } catch (error) {
      console.error('Error in ProductService.searchProducts:', error);
      throw error;
    }
  }

  /**
   * Updates an existing product with JSON data only (seller owner only).
   * Backend enforces:
   *  - authenticated
   *  - role = seller
   *  - ownership (store.sellerId matches current seller)
   */
  async updateProduct(productId, payload) {
    try {
      return await apiClient.patch(`/products/${productId}`, payload);
    } catch (error) {
      console.error('Error in ProductService.updateProduct:', error);
      throw error;
    }
  }

  /**
   * Updates a product with optional new images (multipart/form-data).
   * Use this when uploading new images along with product data.
   * @param {string} productId - Product ID to update
   * @param {FormData} formData - Form data with fields and images
   */
  async updateProductWithImages(productId, formData) {
    try {
      return await apiClient.patchFormData(`/products/${productId}`, formData);
    } catch (error) {
      console.error('Error in ProductService.updateProductWithImages:', error);
      throw error;
    }
  }

  /**
   * Optional: delete product (seller owner only).
   */
  async deleteProduct(productId) {
    try {
      return await apiClient.delete(`/products/${productId}`);
    } catch (error) {
      console.error('Error in ProductService.deleteProduct:', error);
      throw error;
    }
  }

  async getProductRatings(productId, params = {}) {
    try {
      const query = new URLSearchParams(params).toString();
      const endpoint = `/products/${productId}/ratings?${query}`;
      return await apiClient.get(endpoint);
    } catch (error) {
      console.error('Error in ProductService.getProductRatings:', error);
      throw error;
    }
  }
}
