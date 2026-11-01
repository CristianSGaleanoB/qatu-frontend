import { ViewModel } from '../../core/ViewModel.js';
import { subscribe, getCurrentUser } from '../../services/api/AuthService.js';
import { ProductService } from '../../services/api/ProductService.js';
import { userService } from '../../services/api/UserService.js';

export class UserProfileViewModel extends ViewModel {
  constructor() {
    super();

    this.productService = new ProductService();

    this.setState({
      email: 'N/A',
      full_name: 'Not provided',
      phone: '',
      address: '',
      role: 'N/A',
      avatar: 'https://via.placeholder.com/150',
      products: [],
      isLoading: true,
      error: null,
      user: null,
      isUpdating: false
    });

    this.unsubscribeAuth = subscribe((user) => {
      this.updateUser(user);
    });
  }

  updateUser(user) {
    const newState = {
      email: user?.email || 'N/A',
      full_name: user?.fullName || 'Not provided',
      phone: user?.phone || '',
      address: user?.address || '',
      role: user?.role || 'N/A',
      avatar: user?.profilePictureUrl || 'https://via.placeholder.com/150',
      isLoading: !user,
      user: user
    };
    this.setState(newState);
    if (user) {
      this.loadProducts();
    }
  }

  async loadProducts() {
    this.setState({ isLoading: true, error: null });
    try {
      const result = await this.productService.getMyProducts();
      this.setState({ products: result, isLoading: false });
    } catch (error) {
      this.setState({ error: error.message, isLoading: false });
    }
  }

  onInit() {
    // onInit logic is now handled by the auth subscription and initial load
    const currentUser = getCurrentUser();
    if (currentUser) {
      this.updateUser(currentUser);
    }
  }

  async updateProfile(updates) {
    this.setState({ isUpdating: true, error: null });

    try {
      const updatedUser = await userService.updateProfile(updates);

      if (updatedUser) {
        const stateUpdates = {
          user: updatedUser,
          email: updatedUser.email,
          full_name: updatedUser.fullName,
          phone: updatedUser.phone || '',
          address: updatedUser.address || '',
          role: updatedUser.role,
          avatar: updatedUser.profilePictureUrl || 'https://via.placeholder.com/150',
          isUpdating: false
        };

        console.log('StateUpdates:', stateUpdates);

        this.setState(stateUpdates);
        setTimeout(() => {
          console.log('Final check - state.full_name:', this.state.full_name);
        }, 100);

        return updatedUser;
      } else {
        throw new Error('Invalid response from server');
      }
    } catch (error) {
      this.setState({
        isUpdating: false,
        error: error.message || 'Failed to update profile'
      });
      throw error;
    }
  }

  async toggleProductStatus(productId, currentStatus) {
    const newStatus = currentStatus === 'active' ? 'paused' : 'active';
    try {
      await this.productService.updateProduct(productId, { status: newStatus });
      await this.loadProducts(); // Reload to reflect changes
    } catch (error) {
      console.error('Failed to toggle product status:', error);
      alert('Failed to update product status: ' + error.message);
    }
  }

  onDestroy() {
    if (this.unsubscribeAuth) {
      this.unsubscribeAuth();
    }
  }
}
