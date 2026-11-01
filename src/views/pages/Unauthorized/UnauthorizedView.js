import { View } from '../../../core/View.js';
import './UnauthorizedView.css';

export default class UnauthorizedView extends View {
    constructor() {
        super(); // No ViewModel needed for this static page
    }

    async getTemplate() {
        const response = await fetch('src/views/pages/Unauthorized/UnauthorizedView.html');
        if (!response.ok) {
            throw new Error(`Failed to fetch template from src/views/pages/Unauthorized/UnauthorizedView.html`);
        }
        return await response.text();
    }
}
