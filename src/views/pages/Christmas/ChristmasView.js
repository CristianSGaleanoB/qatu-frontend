import { View } from '../../../core/View.js';
import { ChristmasService } from '../../../services/api/ChristmasService.js';

export class ChristmasView extends View {
    constructor() {
        super();
        this.christmasService = new ChristmasService();
    }

    getTemplate() {
        return '<div id="christmas-loading">Loading Christmas Spirit...</div>';
    }

    async render(container) {
        await super.render(container);

        const greeting = await this.christmasService.getGreeting();

        container.innerHTML = `
            <div style="text-align: center; padding: 50px; font-family: 'Arial', sans-serif;">
                <h1 style="color: #D42426; font-size: 3em;">${greeting.message}</h1>
                <div style="font-size: 5em; margin-top: 20px;">🎄</div>
                <p style="margin-top: 30px; font-size: 1.2em; color: #165B33;">
                    Wishing you a deployment-free holiday season! hohoho.
                </p>
                <a href="/" style="display: inline-block; margin-top: 20px; padding: 10px 20px; background-color: #D42426; color: white; text-decoration: none; border-radius: 5px;">Back to Home</a>
            </div>
        `;
    }
}
