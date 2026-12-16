import { beforeEach, describe, expect, test } from '@jest/globals';
import { ChristmasMode } from '../src/views/components/ChristmasMode/ChristmasMode.js';

const mount = (options) => {
    const mode = new ChristmasMode(options);
    mode.mount();
    return document.querySelector('#christmas-toggle');
};

describe('ChristmasMode', () => {
    beforeEach(() => {
        document.body.innerHTML = '';
        document.documentElement.className = '';
        localStorage.clear();
    });

    test('starts off and shows only the button', () => {
        const button = mount();

        expect(button.getAttribute('aria-pressed')).toBe('false');
        expect(button.textContent).toContain('Modo Christmas');
        expect(document.querySelector('.christmas-grinch')).toBeNull();
    });

    test('the button shows the Grinch and a second click removes everything', () => {
        const button = mount();

        button.click();
        expect(document.documentElement.classList.contains('christmas-mode')).toBe(true);
        expect(document.querySelectorAll('.christmas-grinch svg')).toHaveLength(1);
        expect(button.getAttribute('aria-pressed')).toBe('true');

        button.click();
        expect(document.documentElement.classList.contains('christmas-mode')).toBe(false);
        expect(document.querySelector('.christmas-scene')).toBeNull();
    });

    test('remembers the choice after a reload', () => {
        mount().click();
        document.body.innerHTML = '';

        expect(mount().getAttribute('aria-pressed')).toBe('true');
    });

    test('works when the browser blocks the storage', () => {
        const blocked = () => {
            throw new Error('blocked');
        };
        const button = mount({ storage: { getItem: blocked, setItem: blocked } });

        button.click();
        expect(document.querySelector('.christmas-grinch')).not.toBeNull();
    });
});
