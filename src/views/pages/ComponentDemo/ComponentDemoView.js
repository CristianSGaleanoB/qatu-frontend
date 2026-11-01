import { View } from '../../../core/View.js';
import { ProgressIndicatorView } from '../../components/ProgressIndicatorView/ProgressIndicatorView.js';
import '../../components/ProgressIndicatorView/ProgressIndicatorView.css';
import { ProductCardView } from '../../components/ProductCardView/ProductCardView.js';
import '../../components/ProductCardView/ProductCardView.css';

export class ComponentDemoView extends View {
    constructor() {
        super();
    }

    async getTemplate() {
        const response = await fetch('/src/views/pages/ComponentDemo/ComponentDemoView.html');
        if (!response.ok) {
            throw new Error('Failed to fetch template for ComponentDemoView');
        }
        return response.text();
    }

    onMounted() {
        // --- Progress Indicator Demo Logic ---
        const progressElement = this.container.querySelector('[data-progress-indicator]');
        if (progressElement) {
            const progress = new ProgressIndicatorView(progressElement);

            const simulateBtn = this.container.querySelector('#simulate-btn');
            const successBtn = this.container.querySelector('#success-btn');
            const errorBtn = this.container.querySelector('#error-btn');

            let intervalId = null;

            simulateBtn.addEventListener('click', () => {
                if (intervalId) clearInterval(intervalId);
                
                let percentage = 0;
                progress.updateProgress(0, 'Starting...');

                intervalId = setInterval(() => {
                    percentage += 5;
                    if (percentage >= 100) {
                        clearInterval(intervalId);
                        intervalId = null;
                        progress.showSuccess('Complete!');
                    } else {
                        progress.updateProgress(percentage, `Uploading... ${percentage}%`);
                    }
                }, 200);
            });

            successBtn.addEventListener('click', () => {
                if (intervalId) clearInterval(intervalId);
                progress.showSuccess('Manually Set to Success!');
            });

            errorBtn.addEventListener('click', () => {
                if (intervalId) clearInterval(intervalId);
                progress.showError('Upload Failed');
            });
        }

        // --- Product Card Demo Logic ---
        const productCardContainer = this.container.querySelector('#product-card-demo-container');
        if (productCardContainer) {
            const sampleProduct = {
                name: 'Awesome Product',
                description: 'This is a truly awesome product that will solve all your problems. You should buy it now!',
                price: '99.99',
                images: [{ imageUrl: '/assets/images/product.jpg' }]
            };
            const productCard = new ProductCardView();
            productCard.render(productCardContainer, sampleProduct);
        }
    }
}
