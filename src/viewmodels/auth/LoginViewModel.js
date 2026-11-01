import { ViewModel } from '../../core/ViewModel.js';
import { signIn, signInWithGoogle } from '../../services/api/AuthService.js';

export class LoginViewModel extends ViewModel {
  constructor() {
    super();
    this.state = {
      email: '',
      password: '',
      error: null,
      isLoading: false,
    };

    this.registerCommand('login', () => this.login());
    this.registerCommand('loginWithGoogle', () => this.loginWithGoogle());
  }

  async login() {
    this.setState('isLoading', true);
    this.setState('error', null);

    try {
      const email = this.getState('email');
      const password = this.getState('password');

      if (!email || !password) {
        throw new Error('Email and password are required.');
      }

      const result = await signIn(email, password);

      if (result.success) {
        console.log('User logged in successfully:', result.user);
        window.router.navigate('/');
      } else {
        throw new Error(result.error);
      }
    } catch (error) {
      this.setState('error', error.message);
      console.error('Login error:', error.message);
    } finally {
      this.setState('isLoading', false);
    }
  }

  async loginWithGoogle() {
    console.log('[LoginViewModel] loginWithGoogle called');
    this.setState('isLoading', true);
    this.setState('error', null);

    try {
      const result = await signInWithGoogle();

      if (result.success) {
        console.log('User logged in with Google successfully:', result.user);
        window.router.navigate('/');
      } else {
        throw new Error(result.error);
      }
    } catch (error) {
      this.setState('error', error.message);
      console.error('Google login error:', error.message);
    } finally {
      this.setState('isLoading', false);
    }
  }
}
