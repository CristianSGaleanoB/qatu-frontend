import { beforeEach, describe, expect, test } from '@jest/globals';
import { HowToBuy } from '../src/views/components/HowToBuy/HowToBuy.js';

describe('HowToBuy', () => {
    beforeEach(() => {
        document.body.innerHTML = '<section id="how-to-buy"></section>';
        new HowToBuy().mount(document.querySelector('#how-to-buy'));
    });

    test('shows the three steps in order', () => {
        const titles = [...document.querySelectorAll('ol > li h3')].map((title) => title.textContent);

        expect(titles).toEqual(['Busca', 'Contacta', 'Acuerda la entrega']);
    });

    test('names the section for screen readers', () => {
        const section = document.querySelector('#how-to-buy');
        const heading = document.getElementById(section.getAttribute('aria-labelledby'));

        expect(heading.textContent).toBe('Cómo comprar en Qatu');
    });
});
