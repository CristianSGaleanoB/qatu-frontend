import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, jest, test } from '@jest/globals';

const get = jest.fn();
jest.unstable_mockModule('../src/services/api/apiClient.js', () => ({
    API_BASE_URL: '/api',
    apiClient: { get },
}));

const { HomeView } = await import('../src/views/pages/Home/HomeView.js');
const { SearchView } = await import('../src/views/components/SearchView/SearchView.js');
const { ProductCard } = await import('../src/views/components/ProductCard/ProductCard.js');

const readTemplate = (path) => () => readFileSync(`src/views/${path}.html`, 'utf8');
HomeView.prototype.getTemplate = readTemplate('pages/Home/HomeView');
SearchView.prototype.getTemplate = readTemplate('components/SearchView/SearchView');
ProductCard.prototype.getTemplate = readTemplate('components/ProductCard/ProductCard');

const settle = () => new Promise((resolve) => setTimeout(resolve));
const button = (text) => [...document.querySelectorAll('button')].find((el) => el.textContent.trim() === text);
const lastProductRequest = () => {
    const urls = get.mock.calls.map(([url]) => url).filter((url) => url.startsWith('/products'));
    const url = new URL(urls.at(-1), 'http://localhost');
    return { path: url.pathname, ...Object.fromEntries(url.searchParams) };
};

async function click(text) {
    button(text).click();
    await settle();
}

describe('home page filters', () => {
    beforeEach(async () => {
        get.mockReset();
        get.mockImplementation(async (url) => (url === '/categories'
            ? [{ id: 'cat-1', name: 'Libros' }]
            : [{ id: 'prod-1', name: 'Book', price: '10.00' }]));
        document.body.innerHTML = '<main id="app"></main>';
        await new HomeView().render(document.querySelector('#app'));
        await settle();
    });

    test('loads the newest products first', () => {
        expect(lastProductRequest()).toEqual({ path: '/products/search', q: '', sort: 'created_at:desc' });
    });

    test.each([
        ['Precio: Bajo a Alto', 'price:asc'],
        ['Precio: Alto a Bajo', 'price:desc'],
    ])('%s sorts the products and becomes the active filter', async (label, sort) => {
        await click(label);

        expect(lastProductRequest().sort).toBe(sort);
        expect(document.querySelectorAll('.filter-chip.active')).toHaveLength(1);
        expect(button(label).classList.contains('active')).toBe(true);
    });

    test('a category from the API filters the products and keeps the order', async () => {
        await click('Precio: Bajo a Alto');
        await click('Libros');

        expect(lastProductRequest()).toEqual({ path: '/products', categoryId: 'cat-1', sort: 'price:asc' });
        expect(button('Libros').classList.contains('active')).toBe(true);

        await click('Todos');
        expect(lastProductRequest()).toEqual({ path: '/products/search', q: '', sort: 'price:asc' });
    });

    test('the search button searches the typed text', async () => {
        const input = document.querySelector('#search-input');
        input.value = 'book';
        input.dispatchEvent(new Event('input'));
        await click('Buscar');

        expect(lastProductRequest().q).toBe('book');
    });

    test('clearing the filters returns to the first list', async () => {
        await click('Precio: Alto a Bajo');
        await click('Libros');
        await click('Limpiar filtros');

        expect(lastProductRequest()).toEqual({ path: '/products/search', q: '', sort: 'created_at:desc' });
        expect(button('Todos').classList.contains('active')).toBe(true);
        expect(button('Más recientes').classList.contains('active')).toBe(true);
    });

    test('a slow earlier answer does not replace a newer one', async () => {
        let answerFirst;
        get.mockImplementationOnce(() => new Promise((resolve) => { answerFirst = resolve; }));
        button('Precio: Bajo a Alto').click();
        get.mockImplementationOnce(async () => [{ id: 'prod-2', name: 'Newest answer', price: '1.00' }]);
        await click('Precio: Alto a Bajo');
        answerFirst([{ id: 'prod-3', name: 'Old answer', price: '2.00' }]);
        await settle();

        expect(document.querySelector('.product-name').textContent).toBe('Newest answer');
    });
});
