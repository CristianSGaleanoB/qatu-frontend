import { jest } from '@jest/globals';

// Mocking the direct dependency: apiClient
const mockApiClient = {
  get: jest.fn(),
  patch: jest.fn(),
};

// Mock only the apiClient module. This prevents its dependencies (AuthService, firebase)
// from being loaded, thus avoiding the `import.meta.env` error.
jest.unstable_mockModule('../src/services/api/apiClient.js', () => ({
  apiClient: mockApiClient,
}));

// Now, we can dynamically import UserService. It will receive the mocked apiClient.
const { userService } = await import('../src/services/api/UserService.js');

describe('UserService', () => {
  // Clear mock history before each test
  beforeEach(() => {
    mockApiClient.get.mockClear();
    mockApiClient.patch.mockClear();
  });

  // --- Tests for getMe() ---
  describe('getMe', () => {
    it('should call apiClient.get with the correct endpoint and return the profile', async () => {
      // Arrange
      const mockProfile = { id: 'user-1', fullName: 'Test User' };
      mockApiClient.get.mockResolvedValue(mockProfile);

      // Act
      const result = await userService.getMe();

      // Assert
      expect(mockApiClient.get).toHaveBeenCalledWith('/users/me');
      expect(mockApiClient.get).toHaveBeenCalledTimes(1);
      expect(result).toEqual(mockProfile);
    });

    it('should return null if the apiClient throws a 401 or 404 error', async () => {
      // Arrange for 404
      const error404 = new Error("some api error with 404");
      mockApiClient.get.mockRejectedValueOnce(error404);

      // Act & Assert for 404
      const result404 = await userService.getMe();
      expect(result404).toBeNull();

      // Arrange for 401
      const error401 = new Error("some api error with 401");
      mockApiClient.get.mockRejectedValueOnce(error401);

      // Act & Assert for 401
      const result401 = await userService.getMe();
      expect(result401).toBeNull();
    });

    it('should re-throw other errors from apiClient', async () => {
      // Arrange
      const serverError = new Error("Internal Server Error");
      mockApiClient.get.mockRejectedValue(serverError);

      // Act & Assert
      await expect(userService.getMe()).rejects.toThrow("Internal Server Error");
    });
  });

  // --- Tests for updateProfile() ---
  describe('updateProfile', () => {
    it('should call apiClient.patch with correct endpoint/payload and return the updated profile', async () => {
      // Arrange
      const updates = { fullName: 'New Name' };
      const updatedProfile = { id: 'user-1', ...updates };
      mockApiClient.patch.mockResolvedValue(updatedProfile);

      // Act
      const result = await userService.updateProfile(updates);

      // Assert
      expect(mockApiClient.patch).toHaveBeenCalledWith('/users/me', updates);
      expect(mockApiClient.patch).toHaveBeenCalledTimes(1);
      expect(result).toEqual(updatedProfile);
    });

    it('should throw specific user-friendly errors for different response statuses', async () => {
      const updates = { name: 'test' };

      // 400 Bad Request
      const error400 = { response: { status: 400 } };
      mockApiClient.patch.mockRejectedValueOnce(error400);
      await expect(userService.updateProfile(updates)).rejects.toThrow('Invalid data. Please check your input.');

      // 401 Unauthorized
      const error401 = { response: { status: 401 } };
      mockApiClient.patch.mockRejectedValueOnce(error401);
      await expect(userService.updateProfile(updates)).rejects.toThrow('You are not authorized to update this profile.');

      // 404 Not Found
      const error404 = { response: { status: 404 } };
      mockApiClient.patch.mockRejectedValueOnce(error404);
      await expect(userService.updateProfile(updates)).rejects.toThrow('User not found.');

      // 500 Internal Server Error
      const error500 = { response: { status: 500 } };
      mockApiClient.patch.mockRejectedValueOnce(error500);
      await expect(userService.updateProfile(updates)).rejects.toThrow('Server error. Please try again later.');

      // Generic network error
      const genericError = new Error('Network Failed');
      mockApiClient.patch.mockRejectedValueOnce(genericError);
      await expect(userService.updateProfile(updates)).rejects.toThrow('Network Failed');
    });
  });
});