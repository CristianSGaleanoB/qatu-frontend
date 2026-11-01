import { ViewModel } from '../../core/ViewModel.js';
import { signUp } from '../../services/api/AuthService.js';

export class RegisterViewModel extends ViewModel {
  constructor() {
    super();
    this.state = {
      email: '',
      password: '',
      confirmPassword: '',
      error: null,
      isLoading: false,
    };

    this.registerCommand('register', () => this.register());
  }

  async register() {
    this.setState('isLoading', true);
    this.setState('error', null);

    try {
      const email = this.getState('email');
      const password = this.getState('password');
      const confirmPassword = this.getState('confirmPassword');

      if (!email || !password || !confirmPassword) {
        throw new Error('All fields are required.');
      }

      if (password !== confirmPassword) {
        throw new Error('Passwords do not match.');
      }

      const result = await signUp(email, password);

      if (result.success) {
        console.log('User registered and synchronized successfully:', result.user);
        window.router.navigate('/');
      } else {
        throw new Error(result.error);
      }
    } catch (error) {
      this.setState('error', error.message);
      console.error('Registration error:', error.message);
    } finally {
      this.setState('isLoading', false);
    }
  }
}
