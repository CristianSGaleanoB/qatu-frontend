const STORAGE_KEY = 'qatu-christmas-mode';
const SNOWFLAKES = 40;

// Original drawing, inlined so that the bundle does not request another file.
const GRINCH_SVG = `
<svg viewBox="0 0 200 230" role="img" aria-label="El Grinch con gorro navideño" xmlns="http://www.w3.org/2000/svg">
    <path d="M30 230 Q34 168 100 164 Q166 168 170 230Z" fill="#c62828"/>
    <path d="M58 172 Q100 194 142 172 L148 190 Q100 214 52 190Z" fill="#fff"/>
    <path d="M42 112 Q40 66 100 62 Q160 66 158 112 Q168 150 134 170 Q100 186 66 170 Q32 150 42 112Z" fill="#7cb342"/>
    <path d="M42 120 l-12 6 12 6 -8 10 14 2z M158 120 l12 6 -12 6 8 10 -14 2z" fill="#689f38"/>
    <path d="M46 78 Q66 12 134 22 Q176 32 178 74 Q160 50 146 56 L154 80Z" fill="#d32f2f"/>
    <rect x="38" y="70" width="124" height="20" rx="10" fill="#fff"/>
    <circle cx="178" cy="80" r="12" fill="#fff"/>
    <path d="M58 98 Q76 94 92 110 M142 98 Q124 94 108 110" stroke="#33691e" stroke-width="6" fill="none" stroke-linecap="round"/>
    <ellipse cx="78" cy="118" rx="13" ry="10" fill="#fff176"/>
    <ellipse cx="122" cy="118" rx="13" ry="10" fill="#fff176"/>
    <circle cx="82" cy="119" r="4.5" fill="#b71c1c"/>
    <circle cx="118" cy="119" r="4.5" fill="#b71c1c"/>
    <path d="M94 132 Q100 126 106 132 Q104 138 100 138 Q96 138 94 132Z" fill="#33691e"/>
    <path d="M62 142 Q100 168 140 138" stroke="#33691e" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path d="M140 138 q8 -4 8 -10" stroke="#33691e" stroke-width="4" fill="none" stroke-linecap="round"/>
</svg>`;

/**
 * Floating button that turns the Christmas mode of the whole store on and off.
 * The choice is kept in localStorage, so it survives a page reload.
 */
export class ChristmasMode {
    constructor({ storage = window.localStorage } = {}) {
        this.storage = storage;
        this.enabled = false;
        this.scene = null;
    }

    mount(parent = document.body) {
        this.parent = parent;
        this.button = document.createElement('button');
        this.button.type = 'button';
        this.button.id = 'christmas-toggle';
        this.button.className = 'christmas-toggle';
        this.button.addEventListener('click', () => this.setEnabled(!this.enabled));
        parent.appendChild(this.button);
        this.setEnabled(this.readPreference());
    }

    setEnabled(enabled) {
        this.enabled = enabled;
        document.documentElement.classList.toggle('christmas-mode', enabled);
        this.button.setAttribute('aria-pressed', String(enabled));
        this.button.textContent = enabled ? '🎁 Salir del modo Christmas' : '🎄 Modo Christmas';
        this.scene?.remove();
        this.scene = enabled ? this.createScene() : null;
        if (this.scene) this.parent.appendChild(this.scene);
        this.savePreference(enabled);
    }

    createScene() {
        const scene = document.createElement('div');
        scene.className = 'christmas-scene';
        scene.innerHTML = `
            <div class="christmas-snow" aria-hidden="true"></div>
            <div class="christmas-grinch">
                <p class="christmas-grinch__speech">¡Esta Navidad me robo las ofertas de Qatu!</p>
                ${GRINCH_SVG}
            </div>`;
        const snow = scene.querySelector('.christmas-snow');
        for (let i = 0; i < SNOWFLAKES; i++) {
            const flake = document.createElement('span');
            flake.textContent = '❄';
            flake.style.left = `${Math.random() * 100}%`;
            flake.style.fontSize = `${10 + Math.random() * 16}px`;
            flake.style.animationDuration = `${6 + Math.random() * 8}s`;
            flake.style.animationDelay = `${-Math.random() * 14}s`;
            snow.appendChild(flake);
        }
        return scene;
    }

    // Storage can be blocked by the browser; the mode must work without it.
    readPreference() {
        try {
            return this.storage.getItem(STORAGE_KEY) === 'on';
        } catch {
            return false;
        }
    }

    savePreference(enabled) {
        try {
            this.storage.setItem(STORAGE_KEY, enabled ? 'on' : 'off');
        } catch {
            // The mode stays active until the page is closed.
        }
    }
}
