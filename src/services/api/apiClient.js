import { getCurrentUserToken } from '../../services/auth/TokenService.js';
import { fetchApi } from './apiTelemetry.js';

export const API_BASE_URL = '/api';

class ApiClient {
  constructor(baseURL) {
    this.baseURL = baseURL;
  }

  _deserializeJsonApiResponse(response) {
    if (!response || !response.data) {
      return response;
    }

    const includedMap = (response.included || []).reduce((map, item) => {
      map[`${item.type}-${item.id}`] = item;
      return map;
    }, {});

    const deserializeResource = (resource) => {
      const attributes = resource.attributes || {};
      const item = { id: resource.id };

      Object.keys(attributes).forEach(key => {
        const camelKey = key.replace(/-([a-z])/g, (g) => g[1].toUpperCase());
        item[camelKey] = attributes[key];
      });

      if (resource.relationships) {
        Object.keys(resource.relationships).forEach(key => {
          const relationship = resource.relationships[key].data;
          if (relationship) {
            if (Array.isArray(relationship)) {
              item[key] = relationship.map(rel => {
                const related = includedMap[`${rel.type}-${rel.id}`];
                return related ? { id: related.id, ...related.attributes } : { id: rel.id, type: rel.type };
              });
            } else {
              const related = includedMap[`${relationship.type}-${relationship.id}`];
              if (related) {
                item[key] = { id: related.id, ...related.attributes };
              } else {
                item[key] = { id: relationship.id, type: relationship.type };
              }
            }
          }
        });
      }
      return item;
    };

    if (Array.isArray(response.data)) {
      return response.data.map(deserializeResource);
    } else {
      return deserializeResource(response.data);
    }
  }

  async request(endpoint, options = {}) {
    const token = await getCurrentUserToken();
    const headers = {
      'Content-Type': 'application/json',
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const config = {
      ...options,
      headers: {
        ...headers,
        ...options.headers,
      },
    };

    const response = await fetchApi(`${this.baseURL}${endpoint}`, config);

    if (!response.ok) {
      const errorData = await response.json();
      // Assuming errors also come in JSON:API format
      if (errorData.errors && Array.isArray(errorData.errors)) {
        const errorMessage = errorData.errors.map(err => err.detail || err.title).join(', ');
        throw new Error(errorMessage || `API request failed: ${response.statusText}`);
      } else {
        throw new Error(errorData.message || `API request failed: ${response.statusText}`);
      }
    }

    const jsonResponse = await response.json();
    return this._deserializeJsonApiResponse(jsonResponse);
  }

  async get(endpoint, options) {
    return this.request(endpoint, { ...options, method: 'GET' });
  }

  async post(endpoint, data, options) {
    return this.request(endpoint, { ...options, method: 'POST', body: JSON.stringify(data) });
  }

  async put(endpoint, data, options) {
    return this.request(endpoint, { ...options, method: 'PUT', body: JSON.stringify(data) });
  }

  async patch(endpoint, data, options) {
    return this.request(endpoint, { ...options, method: 'PATCH', body: JSON.stringify(data) });
  }

  async delete(endpoint, options) {
    return this.request(endpoint, { ...options, method: 'DELETE' });
  }

  // Special method for multipart/form-data (e.g., file uploads)
  async postFormData(endpoint, formData, options = {}) {
    const token = await getCurrentUserToken();
    const headers = {}; // Content-Type will be set automatically by browser for FormData

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const config = {
      ...options,
      method: 'POST',
      headers: {
        ...headers,
        ...options.headers,
      },
      body: formData,
    };

    const response = await fetchApi(`${this.baseURL}${endpoint}`, config);

    if (!response.ok) {
      const errorData = await response.json();
      // Assuming errors also come in JSON:API format
      if (errorData.errors && Array.isArray(errorData.errors)) {
        const errorMessage = errorData.errors.map(err => err.detail || err.title).join(', ');
        throw new Error(errorMessage || `API request failed: ${response.statusText}`);
      } else {
        throw new Error(errorData.message || `API request failed: ${response.statusText}`);
      }
    }

    const jsonResponse = await response.json();
    return this._deserializeJsonApiResponse(jsonResponse);
  }

  async patchFormData(endpoint, formData, options = {}) {
    const token = await getCurrentUserToken();
    const headers = {}; // Content-Type will be set automatically by browser for FormData

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const config = {
      ...options,
      method: 'PATCH',
      headers: {
        ...headers,
        ...options.headers,
      },
      body: formData,
    };

    const response = await fetchApi(`${this.baseURL}${endpoint}`, config);

    if (!response.ok) {
      const errorData = await response.json();
      // Assuming errors also come in JSON:API format
      if (errorData.errors && Array.isArray(errorData.errors)) {
        const errorMessage = errorData.errors.map(err => err.detail || err.title).join(', ');
        throw new Error(errorMessage || `API request failed: ${response.statusText}`);
      } else {
        throw new Error(errorData.message || `API request failed: ${response.statusText}`);
      }
    }

    const jsonResponse = await response.json();
    return this._deserializeJsonApiResponse(jsonResponse);
  }
}

export const apiClient = new ApiClient(API_BASE_URL);
