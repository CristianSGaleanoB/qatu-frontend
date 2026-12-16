const STEPS = [
    { title: 'Busca', text: 'Encuentra el producto que necesitas en el catálogo.' },
    { title: 'Contacta', text: 'Escribe al vendedor y resuelve tus dudas.' },
    { title: 'Acuerda la entrega', text: 'Define con el vendedor el lugar y el momento.' },
];

/**
 * Explains in three steps how to buy a product.
 */
export class HowToBuy {
    /**
     * @param {HTMLElement} section - Section that will hold the steps.
     */
    mount(section) {
        section.classList.add('how-to-buy');
        section.setAttribute('aria-labelledby', 'how-to-buy-title');
        section.innerHTML = `
            <h2 id="how-to-buy-title" class="how-to-buy-title">Cómo comprar en Qatu</h2>
            <ol class="how-to-buy-steps">
                ${STEPS.map(({ title, text }) => `<li class="how-to-buy-step"><h3>${title}</h3><p>${text}</p></li>`).join('')}
            </ol>
        `;
    }
}
