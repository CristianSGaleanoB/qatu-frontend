import { jest } from '@jest/globals';

// Mocking the direct dependency: apiClient
const mockApiClient = {
    get: jest.fn(),
    postFormData: jest.fn(),
    patch: jest.fn(),
    patchFormData: jest.fn(),
    delete: jest.fn(),
};

// Mock only the apiClient module.
jest.unstable_mockModule('../src/services/api/apiClient.js', () => ({
    apiClient: mockApiClient,
}));

// Dynamic import of ProductService
const { ProductService } = await import('../src/services/api/ProductService.js');

describe('ProductService', () => {
    let productService;

    beforeEach(() => {
        productService = new ProductService();
        mockApiClient.get.mockClear();
        mockApiClient.postFormData.mockClear();
        mockApiClient.patch.mockClear();
        mockApiClient.patchFormData.mockClear();
        mockApiClient.delete.mockClear();
    });

    // --- publishProduct ---
    describe('publishProduct', () => {
        it('should call apiClient.postFormData with correct arguments', async () => {
            const mockFormData = new FormData();
            mockFormData.append('name', 'New Product');
            const mockResponse = { id: 'prod-1', name: 'New Product' };
            mockApiClient.postFormData.mockResolvedValue(mockResponse);

            const result = await productService.publishProduct(mockFormData);

            expect(mockApiClient.postFormData).toHaveBeenCalledWith('/products', mockFormData);
            expect(result).toEqual(mockResponse);
        });

        it('should re-throw errors', async () => {
            const error = new Error('Upload failed');
            mockApiClient.postFormData.mockRejectedValue(error);

            await expect(productService.publishProduct(new FormData())).rejects.toThrow('Upload failed');
        });
    });

    // --- getProducts ---
    describe('getProducts', () => {
        it('should call apiClient.get with correct endpoint and query params', async () => {
            const params = { page: 1, limit: 10 };
            const mockResponse = { products: [] };
            mockApiClient.get.mockResolvedValue(mockResponse);

            const result = await productService.getProducts(params);

            expect(mockApiClient.get).toHaveBeenCalledWith(expect.stringContaining('/products?'));
            expect(mockApiClient.get).toHaveBeenCalledWith(expect.stringContaining('page=1'));
            expect(result).toEqual(mockResponse);
        });

        it('should call apiClient.get with base endpoint if no params', async () => {
            const mockResponse = { products: [] };
            mockApiClient.get.mockResolvedValue(mockResponse);

            const result = await productService.getProducts();

            expect(mockApiClient.get).toHaveBeenCalledWith('/products');
            expect(result).toEqual(mockResponse);
        });

        it('should re-throw errors', async () => {
            const error = new Error('Fetch failed');
            mockApiClient.get.mockRejectedValue(error);

            await expect(productService.getProducts()).rejects.toThrow('Fetch failed');
        });
    });

    // --- getProductById ---
    describe('getProductById', () => {
        it('should call apiClient.get with correct product ID', async () => {
            const productId = 'prod-123';
            const mockResponse = { id: productId, name: 'Test Product' };
            mockApiClient.get.mockResolvedValue(mockResponse);

            const result = await productService.getProductById(productId);

            expect(mockApiClient.get).toHaveBeenCalledWith(`/products/${productId}`);
            expect(result).toEqual(mockResponse);
        });

        it('should re-throw errors', async () => {
            const error = new Error('Not found');
            mockApiClient.get.mockRejectedValue(error);

            await expect(productService.getProductById('invalid')).rejects.toThrow('Not found');
        });
    });

    // --- getMyProducts ---
    describe('getMyProducts', () => {
        it('should call apiClient.get with /api/products/mine', async () => {
            const mockResponse = [{ id: 'prod-1' }];
            mockApiClient.get.mockResolvedValue(mockResponse);

            const result = await productService.getMyProducts();

            expect(mockApiClient.get).toHaveBeenCalledWith('/products/mine');
            expect(result).toEqual(mockResponse);
        });

        it('should re-throw errors', async () => {
            const error = new Error('Auth error');
            mockApiClient.get.mockRejectedValue(error);

            await expect(productService.getMyProducts()).rejects.toThrow('Auth error');
        });
    });

    // --- searchProducts ---
    describe('searchProducts', () => {
        it('should call apiClient.get with search query', async () => {
            const query = 'laptop';
            const mockResponse = [{ id: 'prod-1', name: 'Laptop' }];
            mockApiClient.get.mockResolvedValue(mockResponse);

            const result = await productService.searchProducts(query);

            expect(mockApiClient.get).toHaveBeenCalledWith(expect.stringContaining('/products/search?'));
            expect(mockApiClient.get).toHaveBeenCalledWith(expect.stringContaining('q=laptop'));
            expect(result).toEqual(mockResponse);
        });

        it('should re-throw errors', async () => {
            const error = new Error('Search failed');
            mockApiClient.get.mockRejectedValue(error);

            await expect(productService.searchProducts('fail')).rejects.toThrow('Search failed');
        });
    });

    // --- updateProduct ---
    describe('updateProduct', () => {
        it('should call apiClient.patch with correct ID and payload', async () => {
            const productId = 'prod-1';
            const payload = { name: 'Updated Name' };
            const mockResponse = { id: productId, ...payload };
            mockApiClient.patch.mockResolvedValue(mockResponse);

            const result = await productService.updateProduct(productId, payload);

            expect(mockApiClient.patch).toHaveBeenCalledWith(`/products/${productId}`, payload);
            expect(result).toEqual(mockResponse);
        });

        it('should re-throw errors', async () => {
            const error = new Error('Update failed');
            mockApiClient.patch.mockRejectedValue(error);

            await expect(productService.updateProduct('prod-1', {})).rejects.toThrow('Update failed');
        });
    });

    // --- updateProductWithImages ---
    describe('updateProductWithImages', () => {
        it('should call apiClient.patchFormData with correct ID and formData', async () => {
            const productId = 'prod-1';
            const mockFormData = new FormData();
            mockFormData.append('name', 'Updated with Image');
            const mockResponse = { id: productId, name: 'Updated with Image' };
            mockApiClient.patchFormData.mockResolvedValue(mockResponse);

            const result = await productService.updateProductWithImages(productId, mockFormData);

            expect(mockApiClient.patchFormData).toHaveBeenCalledWith(`/products/${productId}`, mockFormData);
            expect(result).toEqual(mockResponse);
        });

        it('should re-throw errors', async () => {
            const error = new Error('Update with images failed');
            mockApiClient.patchFormData.mockRejectedValue(error);

            await expect(productService.updateProductWithImages('prod-1', new FormData())).rejects.toThrow('Update with images failed');
        });
    });

    // --- deleteProduct ---
    describe('deleteProduct', () => {
        it('should call apiClient.delete with correct ID', async () => {
            const productId = 'prod-1';
            const mockResponse = { message: 'Deleted' };
            mockApiClient.delete.mockResolvedValue(mockResponse);

            const result = await productService.deleteProduct(productId);

            expect(mockApiClient.delete).toHaveBeenCalledWith(`/products/${productId}`);
            expect(result).toEqual(mockResponse);
        });

        it('should re-throw errors', async () => {
            const error = new Error('Delete failed');
            mockApiClient.delete.mockRejectedValue(error);

            await expect(productService.deleteProduct('prod-1')).rejects.toThrow('Delete failed');
        });
    });

    // --- getProductRatings ---
    describe('getProductRatings', () => {
        it('should call apiClient.get with correct endpoint and params', async () => {
            const productId = 'prod-1';
            const params = { page: 1 };
            const mockResponse = { ratings: [] };
            mockApiClient.get.mockResolvedValue(mockResponse);

            const result = await productService.getProductRatings(productId, params);

            expect(mockApiClient.get).toHaveBeenCalledWith(expect.stringContaining(`/products/${productId}/ratings?`));
            expect(mockApiClient.get).toHaveBeenCalledWith(expect.stringContaining('page=1'));
            expect(result).toEqual(mockResponse);
        });

        it('should re-throw errors', async () => {
            const error = new Error('Ratings fetch failed');
            mockApiClient.get.mockRejectedValue(error);

            await expect(productService.getProductRatings('prod-1')).rejects.toThrow('Ratings fetch failed');
        });
    });
});
