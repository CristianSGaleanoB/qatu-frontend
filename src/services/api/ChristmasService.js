import { apiClient } from './apiClient.js';

export class ChristmasService {
    constructor() {
        this.apiClient = apiClient;
    }

    async getGreeting() {
        return await this.apiClient.get('/christmas');
    }
}
