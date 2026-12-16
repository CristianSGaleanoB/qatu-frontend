import './RegisterView.css';
import { View } from '../../../core/View.js';
import { RegisterViewModel } from '../../../viewmodels/auth/RegisterViewModel.js';

import template from './RegisterView.html?raw';

export class RegisterView extends View {
  constructor() {
    super(new RegisterViewModel());
  }

  getTemplate() {
    return template;
  }

  bindData() {
    super.bindData();

    const registerButton = this.element.querySelector('[data-command="register"]');
    if (!registerButton) return;

    const buttonTextSpan = registerButton.querySelector('.button-text');
    if (!buttonTextSpan) return;

    this.viewModel.subscribe('isLoading', (isLoading) => {
      if (isLoading) {
        registerButton.disabled = true;
        buttonTextSpan.textContent = 'Registrando...';
      } else {
        registerButton.disabled = false;
        buttonTextSpan.textContent = 'Registrarse';
      }
    });
  }
}