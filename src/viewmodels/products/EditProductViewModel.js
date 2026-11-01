import { ViewModel } from '../../core/ViewModel.js';
import { ProductService } from '../../services/api/ProductService.js';

export class EditProductViewModel extends ViewModel {
  constructor() {
    super();
    this.productService = new ProductService();

    this.setState({
      id: null,
      name: '',
      description: '',
      price: 0,
      stock: 0,
      categoryId: null,
      existingImages: [], // Array of { id, url }
      newImages: [],
      imagesToDelete: [], // Array of IDs
      isLoading: false,
      isSaving: false,
      error: null,
      successMessage: null,
      validationErrors: {},
      _originalData: null,
    });
  }

  async loadProduct(productId) {
    this.setState({ isLoading: true, error: null, successMessage: null });
    try {
      const product = await this.productService.getProductById(productId);

      let images = [];

      if (product.images && Array.isArray(product.images) &&
        product.imageUrls && Array.isArray(product.imageUrls) &&
        product.images.length === product.imageUrls.length) {

        images = product.images.map((img, index) => ({
          id: img.id,
          url: product.imageUrls[index]
        }));

      } else if (product.images && Array.isArray(product.images)) {
        images = product.images.map(img => ({
          id: img.id,
          url: img.url || img.imageUrl || img.image_url || img.path
        }));
      } else if (product.imageUrls && Array.isArray(product.imageUrls)) {
        images = product.imageUrls.map(url => ({
          id: null,
          url: url
        }));
      }

      const productData = {
        id: product.id,
        name: product.name || '',
        description: product.description || '',
        price: product.price ?? 0,
        stock: product.stock ?? 0,
        categoryId: product.categoryId ?? null,
        existingImages: images,
        newImages: [],
        imagesToDelete: [],
        isLoading: false,
      };

      productData._originalData = {
        name: productData.name,
        description: productData.description,
        price: productData.price,
        stock: productData.stock,
        categoryId: productData.categoryId,
      };

      this.setState(productData);
    } catch (error) {
      this.setState({
        error: error.message || 'Failed to load product.',
        isLoading: false,
      });
    }
  }

  updateField(field, value) {
    this.setState({ [field]: value, validationErrors: { ...this.getState('validationErrors'), [field]: null } });
  }

  addNewImage(file) {
    const currentNewImages = this.getState('newImages') || [];
    const existingImages = this.getState('existingImages') || [];
    const totalImages = existingImages.length + currentNewImages.length;

    if (totalImages >= 5) {
      this.setState({ error: 'Maximum 5 images allowed per product.' });
      return false;
    }

    const MAX_SIZE = 5 * 1024 * 1024; // 5MB
    if (file.size > MAX_SIZE) {
      this.setState({ error: `Image "${file.name}" exceeds 5MB limit.` });
      return false;
    }

    if (!file.type.startsWith('image/')) {
      this.setState({ error: `File "${file.name}" is not an image.` });
      return false;
    }

    this.setState({
      newImages: [...currentNewImages, file],
      error: null
    });
    return true;
  }

  removeNewImage(index) {
    const currentNewImages = this.getState('newImages') || [];
    const updatedImages = currentNewImages.filter((_, i) => i !== index);
    this.setState({ newImages: updatedImages });
  }

  removeExistingImage(imageIdOrUrl) {
    const currentExistingImages = this.getState('existingImages') || [];
    const currentImagesToDelete = this.getState('imagesToDelete') || [];

    const imageToRemove = currentExistingImages.find(img => img.id === imageIdOrUrl || img.url === imageIdOrUrl);

    if (imageToRemove) {
      const updatedExistingImages = currentExistingImages.filter(img => img !== imageToRemove);

      let updatedImagesToDelete = currentImagesToDelete;
      if (imageToRemove.id) {
        updatedImagesToDelete = [...currentImagesToDelete, imageToRemove.id];
      } else {
        // Fallback if no ID is present, though this should be rare with correct mapping
      }

      this.setState({
        existingImages: updatedExistingImages,
        imagesToDelete: updatedImagesToDelete
      });
    }
  }

  validateField(fieldName, value) {
    switch (fieldName) {
      case 'name':
        if (!value || value.trim().length < 3) {
          return 'Product name must be at least 3 characters.';
        }
        if (value.length > 255) {
          return 'Product name cannot exceed 255 characters.';
        }
        break;

      case 'description':
        if (!value || value.trim().length < 10) {
          return 'Description must be at least 10 characters.';
        }
        break;

      case 'price':
        const priceNum = Number(value);
        if (isNaN(priceNum) || priceNum <= 0) {
          return 'Price must be a positive number.';
        }
        if (!/^\d+(\.\d{1,2})?$/.test(value.toString())) {
          return 'Price can have at most 2 decimal places.';
        }
        break;

      case 'stock':
        const stockNum = Number(value);
        if (isNaN(stockNum) || stockNum < 0 || !Number.isInteger(stockNum)) {
          return 'Stock must be a non-negative integer.';
        }
        break;
    }
    return null;
  }

  validateAllFields() {
    const { name, description, price, stock } = this.getState();
    const errors = {};

    const nameError = this.validateField('name', name);
    if (nameError) errors.name = nameError;

    const descError = this.validateField('description', description);
    if (descError) errors.description = descError;

    const priceError = this.validateField('price', price);
    if (priceError) errors.price = priceError;

    const stockError = this.validateField('stock', stock);
    if (stockError) errors.stock = stockError;

    this.setState({ validationErrors: errors });
    return Object.keys(errors).length === 0;
  }

  hasChanges() {
    const { name, description, price, stock, categoryId, newImages, imagesToDelete, _originalData } = this.getState();

    if (!_originalData) return false;

    if (newImages && newImages.length > 0) return true;
    if (imagesToDelete && imagesToDelete.length > 0) return true;

    return (
      name !== _originalData.name ||
      description !== _originalData.description ||
      Number(price) !== Number(_originalData.price) ||
      Number(stock) !== Number(_originalData.stock) ||
      categoryId !== _originalData.categoryId
    );
  }

  async saveChanges() {
    const { id, name, description, price, stock, categoryId, newImages, imagesToDelete } = this.getState();

    if (!id) {
      this.setState({ error: 'Product id is missing.' });
      return;
    }

    if (!this.validateAllFields()) {
      this.setState({ error: 'Please fix the validation errors before saving.' });
      return;
    }

    this.setState({ isSaving: true, error: null, successMessage: null });

    try {
      let updatedProduct;

      if ((newImages && newImages.length > 0) || (imagesToDelete && imagesToDelete.length > 0)) {
        const formData = new FormData();

        if (name?.trim()) formData.append('name', name.trim());
        if (description?.trim()) formData.append('description', description.trim());
        if (price !== null && price !== undefined) {
          formData.append('price', Number(price));
        }
        if (stock !== null && stock !== undefined) {
          formData.append('stock', Number(stock));
        }
        if (categoryId) {
          formData.append('categoryId', categoryId);
        }

        if (newImages && newImages.length > 0) {
          newImages.forEach(image => {
            formData.append('images', image);
          });
        }

        if (imagesToDelete && imagesToDelete.length > 0) {
          formData.append('imagesToDelete', JSON.stringify(imagesToDelete));
        }

        updatedProduct = await this.productService.updateProductWithImages(id, formData);
      } else {
        const payload = {};

        if (name?.trim()) payload.name = name.trim();
        if (description?.trim()) payload.description = description.trim();
        if (price !== null && price !== undefined) {
          payload.price = Number(price);
        }
        if (stock !== null && stock !== undefined) {
          payload.stock = Number(stock);
        }
        if (categoryId) {
          payload.categoryId = categoryId;
        }

        updatedProduct = await this.productService.updateProduct(id, payload);
      }

      let updatedImages = [];

      if (updatedProduct.images && Array.isArray(updatedProduct.images) &&
        updatedProduct.imageUrls && Array.isArray(updatedProduct.imageUrls) &&
        updatedProduct.images.length === updatedProduct.imageUrls.length) {

        updatedImages = updatedProduct.images.map((img, index) => ({
          id: img.id,
          url: updatedProduct.imageUrls[index]
        }));

      } else if (updatedProduct.images && Array.isArray(updatedProduct.images)) {
        updatedImages = updatedProduct.images.map(img => ({
          id: img.id,
          url: img.url || img.imageUrl || img.image_url || img.path
        }));
      } else if (updatedProduct.imageUrls && Array.isArray(updatedProduct.imageUrls)) {
        updatedImages = updatedProduct.imageUrls.map(url => ({
          id: null,
          url: url
        }));
      } else {
        updatedImages = this.getState('existingImages');
      }

      this.setState({
        successMessage: 'Product updated successfully!',
        error: null,
        name: updatedProduct.name ?? name,
        description: updatedProduct.description ?? description,
        price: updatedProduct.price ?? price,
        stock: updatedProduct.stock ?? stock,
        categoryId: updatedProduct.categoryId ?? categoryId,
        existingImages: updatedImages,
        newImages: [],
        imagesToDelete: [],
        _originalData: {
          name: updatedProduct.name ?? name,
          description: updatedProduct.description ?? description,
          price: updatedProduct.price ?? price,
          stock: updatedProduct.stock ?? stock,
          categoryId: updatedProduct.categoryId ?? categoryId,
        },
      });
    } catch (error) {
      let errorMessage = error.message || 'Failed to update product.';

      if (errorMessage.includes('do not have permission') || errorMessage.includes('403')) {
        errorMessage = 'You do not have permission to edit this product. Only the product owner can make changes.';
      } else if (errorMessage.includes('not found') || errorMessage.includes('404')) {
        errorMessage = 'Product not found. It may have been deleted.';
      } else if (errorMessage.includes('Validation failed')) {
        errorMessage = 'Validation error: ' + errorMessage;
      }

      this.setState({
        error: errorMessage,
        successMessage: null,
      });
    } finally {
      this.setState({ isSaving: false });
    }
  }
}
