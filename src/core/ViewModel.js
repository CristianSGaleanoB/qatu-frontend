// core/ViewModel.js
export class ViewModel {
    constructor() {
        this.state = {};
        this.observers = {};
        this.commands = {};
    }

    // Reactive state management
    setState(keyOrObject, value) {
        if (typeof keyOrObject === 'object' && keyOrObject !== null) {
            for (const key in keyOrObject) {
                if (Object.hasOwnProperty.call(keyOrObject, key)) {
                    const oldValue = this.state[key];
                    this.state[key] = keyOrObject[key];
                    console.log(`setState: ${key} = ${keyOrObject[key]} (was: ${oldValue})`);
                    this.notify(key, keyOrObject[key], oldValue);
                }
            }
        } else {
            const key = keyOrObject;
            const oldValue = this.state[key];
            this.state[key] = value;
            console.log(`setState: ${key} = ${value} (was: ${oldValue})`);
            this.notify(key, value, oldValue);
        }
    }

    getState(key) {
        if (key) {
            return this.state[key];
        }
        return this.state;
    }

    // Observable pattern
    subscribe(key, callback) {
        if (!this.observers[key]) {
            this.observers[key] = [];
        }
        this.observers[key].push(callback);
    }

    notify(key, newValue, oldValue) {
        if (this.observers[key]) {
            this.observers[key].forEach(callback => {
                callback(newValue, oldValue);
            });
        }
    }

    // Command pattern for actions
    registerCommand(name, handler) {
        this.commands[name] = handler.bind(this);
    }

    executeCommand(name, ...args) {
        if (this.commands[name]) {
            return this.commands[name](...args);
        }
    }

    // Lifecycle hooks
    async onInit() {}
    async onDestroy() {}
}
