import { ViewModel } from '../../core/ViewModel.js';

export class SearchViewModel extends ViewModel {
    constructor() {
        super();
        this.state.query = '';
        this.debouncedSearch = this.debounce(() => this.notify('search', this.getState('query')), 500);
    }

    setQuery(query) {
        this.setState('query', query.trim());
        this.debouncedSearch();
    }

    debounce(func, delay) {
        let timeout;
        return (...args) => {
            clearTimeout(timeout);
            timeout = setTimeout(() => func.apply(this, args), delay);
        };
    }
}
