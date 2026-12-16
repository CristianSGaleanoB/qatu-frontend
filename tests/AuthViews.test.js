import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, jest, test } from '@jest/globals';

const signIn = jest.fn();
const signUp = jest.fn();
jest.unstable_mockModule('../src/services/api/AuthService.js', () => ({
    signIn,
    signUp,
    signInWithGoogle: jest.fn(),
}));

const { LoginView } = await import('../src/views/pages/Login/LoginView.js');
const { RegisterView } = await import('../src/views/pages/Register/RegisterView.js');

async function renderView(ViewClass, name) {
    const view = new ViewClass();
    view.getTemplate = () => readFileSync(`src/views/pages/${name}/${name}View.html`, 'utf8');
    document.body.innerHTML = '<main id="app"></main>';
    await view.render(document.querySelector('#app'));
}

function type(selector, value) {
    const input = document.querySelector(selector);
    input.value = value;
    input.dispatchEvent(new Event('input'));
}

const settle = () => new Promise((resolve) => setTimeout(resolve));

describe('authentication views', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        window.router = { navigate: jest.fn() };
    });

    test('the login form signs the user in and goes home', async () => {
        signIn.mockResolvedValue({ success: true, user: {} });
        await renderView(LoginView, 'Login');

        type('#email', 'buyer@example.com');
        type('#password', 'secret123');
        document.querySelector('[data-command="login"]').click();
        await settle();

        expect(signIn).toHaveBeenCalledWith('buyer@example.com', 'secret123');
        expect(window.router.navigate).toHaveBeenCalledWith('/');
    });

    test('the login form shows why the sign-in failed', async () => {
        signIn.mockResolvedValue({ success: false, error: 'Wrong password' });
        await renderView(LoginView, 'Login');

        type('#email', 'buyer@example.com');
        type('#password', 'wrong');
        document.querySelector('[data-command="login"]').click();
        await settle();

        expect(document.querySelector('.error-message').textContent).toBe('Wrong password');
        expect(window.router.navigate).not.toHaveBeenCalled();
    });

    test('the register form creates the account and goes home', async () => {
        signUp.mockResolvedValue({ success: true, user: {} });
        await renderView(RegisterView, 'Register');

        type('#email', 'buyer@example.com');
        type('#password', 'secret123');
        type('#confirm-password', 'secret123');
        document.querySelector('[data-command="register"]').click();
        await settle();

        expect(signUp).toHaveBeenCalledWith('buyer@example.com', 'secret123');
        expect(window.router.navigate).toHaveBeenCalledWith('/');
    });
});
