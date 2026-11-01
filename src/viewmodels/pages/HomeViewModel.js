import { ViewModel } from '../../core/ViewModel.js';
import { SearchViewModel } from '../components/SearchViewModel.js';
import { ProductService } from '../../services/api/ProductService.js';

export class HomeViewModel extends ViewModel {
    constructor() {
        super();
        this.searchViewModel = new SearchViewModel();
        this.productService = new ProductService();

        this.state.products = [];
        this.state.isLoading = false;
        this.state.noResults = false;

        this.searchViewModel.subscribe('search', (query) => this.performSearch(query));

        // Perform an initial search to populate the homepage
        this.performSearch(''); // Search with an empty query to get all products or featured ones
    }

    async performSearch(query) {
        if (!query && this.getState('products').length > 0 && !this.getState('isLoading')) {
            // If no query and products are already loaded, don't re-search unless forced
            return;
        }

        this.setState('isLoading', true);
        this.setState('noResults', false);

        try {
            const result = await this.productService.searchProducts(query);
            const products = result;
            this.setState('products', products);
            this.setState('noResults', products.length === 0);
        } catch (error) {
            console.error('Search failed:', error);
            this.setState('noResults', true);
        } finally {
            this.setState('isLoading', false);
        }
    }
}
