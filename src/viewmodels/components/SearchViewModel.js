import { ViewModel } from '../../core/ViewModel.js';

export const DEFAULT_SORT = 'created_at:desc';

export class SearchViewModel extends ViewModel {
    constructor() {
        super();
        this.state.query = '';
        this.state.sort = DEFAULT_SORT;
        this.debouncedSearch = this.debounce(() => this.submit(), 500);
    }

    setQuery(query) {
        this.setState('query', query.trim());
        this.debouncedSearch();
    }

    submit() {
        this.notify('search', this.getState('query'));
    }

    reset() {
        this.setState('query', '');
        this.setState('sort', DEFAULT_SORT);
    }

    debounce(func, delay) {
        let timeout;
        return (...args) => {
            clearTimeout(timeout);
            timeout = setTimeout(() => func.apply(this, args), delay);
        };
    }
}
