import { ViewModel } from '../../core/ViewModel.js';
import { ProductService } from '../../services/api/ProductService.js';

export class PublishProductViewModel extends ViewModel {
  constructor() {
    super();
    this.productService = new ProductService();
    this.state = {
      name: '',
      description: '',
      price: 0,
      stock: 0,
      storeId: '53cba327-d178-4f92-9c97-c1faf21c3247', // Hardcoded for now
      categoryId: null,
      categories: [], // List of available categories
      images: [], // Will hold File objects
      isLoading: false,
      error: null,
      successMessage: null,
    };

    this.init();
    this.registerCommand('publish', () => this.publishProduct());
  }

  async init() {
    try {
      const categories = await this.productService.getCategories();
      this.setState('categories', categories);
    } catch (error) {
      console.error('Failed to load categories:', error);
      this.setState('error', 'Failed to load categories.');
    }
  }

  addImages(files) {
    const currentImages = this.getState('images');
    const newImages = [...currentImages, ...files];
    this.setState('images', newImages);
  }

  removeImage(index) {
    const currentImages = this.getState('images');
    const newImages = currentImages.filter((_, i) => i !== index);
    this.setState('images', newImages);
  }

  async publishProduct() {
    this.setState('isLoading', true);
    this.setState('error', null);
    this.setState('successMessage', null);

    try {
      const formData = new FormData();
      formData.append('name', this.getState('name'));
      formData.append('description', this.getState('description'));
      formData.append('price', this.getState('price'));
      formData.append('stock', this.getState('stock'));

      const categoryId = this.getState('categoryId');
      if (categoryId) {
        formData.append('categoryId', categoryId);
      }

      // Append images
      const images = this.getState('images');
      for (let i = 0; i < images.length; i++) {
        formData.append('images', images[i]);
      }

      // Basic client-side validation
      if (images.length === 0) {
        throw new Error('Please upload at least one image for the product.');
      }
      if (!this.getState('name') || !this.getState('description') || this.getState('price') <= 0) {
        throw new Error('Please fill in all required fields: Name, Description, and a valid Price.');
      }

      const newProduct = await this.productService.publishProduct(formData);

      this.setState('successMessage', `Product "${newProduct.name}" published successfully!`);

      // Reset form state
      this.setState({
        name: '',
        description: '',
        price: 0,
        stock: 0,
        categoryId: null,
        images: [],
      });

    } catch (error) {
      this.setState('error', error.message);
    } finally {
      this.setState('isLoading', false);
    }
  }
}
