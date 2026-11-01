import { ViewModel } from '../../core/ViewModel.js';
import { ProductService } from '../../services/api/ProductService.js';

export class ProductDetailViewModel extends ViewModel {
  constructor() {
    super();
    this.productService = new ProductService();
    this.state = {
      product: null,
      isLoading: false,
      error: null,
      ratings: [],
      areRatingsLoading: false,
      ratingsError: null,
    };
  }

  async fetchProduct(productId) {
    this.setState({ isLoading: true, error: null });
    try {
      const product = await this.productService.getProductById(productId);
      this.setState({ product: product, isLoading: false });
      if (product) {
        this.fetchRatings(productId);
      }
    } catch (error) {
      this.setState({ error: error.message, isLoading: false });
    }
  }

  async fetchRatings(productId) {
    this.setState({ areRatingsLoading: true, ratingsError: null });
    try {
      const result = await this.productService.getProductRatings(productId);
      this.setState({ ratings: result, areRatingsLoading: false });
    } catch (error) {
      this.setState({ ratingsError: error.message, areRatingsLoading: false });
    }
  }

  async toggleProductStatus(productId, currentStatus) {
    const newStatus = currentStatus === 'active' ? 'paused' : 'active';
    try {
      await this.productService.updateProduct(productId, { status: newStatus });
      await this.fetchProduct(productId); // Reload to reflect changes
    } catch (error) {
      console.error('Failed to toggle product status:', error);
      alert('Failed to update product status: ' + error.message);
    }
  }
}
