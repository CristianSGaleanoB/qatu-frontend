import { ViewModel } from '../../core/ViewModel.js';
import { SearchViewModel } from '../components/SearchViewModel.js';
import { ProductService } from '../../services/api/ProductService.js';
import { CategoryService } from '../../services/api/CategoryService.js';

export class HomeViewModel extends ViewModel {
    constructor() {
        super();
        this.searchViewModel = new SearchViewModel();
        this.productService = new ProductService();
        this.categoryService = new CategoryService();
        this.lastRequest = 0;

        this.state.products = [];
        this.state.categories = [];
        this.state.categoryId = null;
        this.state.isLoading = false;
        this.state.noResults = false;

        this.searchViewModel.subscribe('search', () => this.loadProducts());
        this.searchViewModel.subscribe('sort', () => this.loadProducts());

        this.loadProducts();
        this.loadCategories();
    }

    selectCategory(categoryId) {
        this.setState('categoryId', categoryId);
        this.loadProducts();
    }

    clearFilters() {
        this.setState('categoryId', null);
        this.searchViewModel.reset();
    }

    async loadCategories() {
        try {
            this.setState('categories', await this.categoryService.listPublic());
        } catch (error) {
            console.error('Loading categories failed:', error);
        }
    }

    async loadProducts() {
        // A slow earlier answer must not replace the result of a newer filter.
        const request = ++this.lastRequest;
        this.setState('isLoading', true);
        this.setState('noResults', false);

        let products = [];
        try {
            products = await this.fetchProducts();
        } catch (error) {
            console.error('Loading products failed:', error);
        }
        if (request !== this.lastRequest) return;

        this.setState('products', products);
        this.setState('noResults', products.length === 0);
        this.setState('isLoading', false);
    }

    fetchProducts() {
        const { query, sort } = this.searchViewModel.getState();
        const categoryId = this.getState('categoryId');
        if (!categoryId) return this.productService.searchProducts(query, { sort });

        // Only the catalog endpoint filters by category.
        return this.productService.getProducts({ categoryId, sort, ...(query && { q: query }) });
    }
}
