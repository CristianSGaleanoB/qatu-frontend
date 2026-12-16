import './LoginView.css';
import { View } from '../../../core/View.js';
import { LoginViewModel } from '../../../viewmodels/auth/LoginViewModel.js';

import template from './LoginView.html?raw';

export class LoginView extends View {
  constructor() {
    super(new LoginViewModel());
  }

  getTemplate() {
    console.log('[LoginView] getTemplate called. Template length:', template?.length);
    return template;
  }

  bindData() {
    super.bindData();

    const loginButton = this.element.querySelector('[data-command="login"]');
    if (!loginButton) return;

    const buttonTextSpan = loginButton.querySelector('.button-text');
    if (!buttonTextSpan) return;

    this.viewModel.subscribe('isLoading', (isLoading) => {
      if (isLoading) {
        loginButton.disabled = true;
        buttonTextSpan.textContent = 'Iniciando...';
      } else {
        loginButton.disabled = false;
        buttonTextSpan.textContent = 'Iniciar Sesión';
      }
    });
  }
}