import { ViewModel } from '../../core/ViewModel.js';
import { StoreService } from '../../services/api/StoreService.js';
import { userService } from '../../services/api/UserService.js';
import { sellerRequestService } from '../../services/api/SellerRequestService.js';

export class SetUpStoreViewModel extends ViewModel {
  constructor() {
    super();
    this.storeService = new StoreService();
    this.userService = userService;
    this.sellerRequestService = sellerRequestService;
    this.state = {
      name: '',
      description: '',
      shippingPolicy: '',
      returnPolicy: '',
      logo: null, // Will hold a File object
      banner: null, // Will hold a File object
      isLoading: false,
      error: null,
      successMessage: null,
      userRole: null, // To store the current user's role
      store: null, // To store the user's store if it exists
    };

    this.registerCommand('setUp', () => this.setUpStore());
    this.loadUserRole(); // Load user role when ViewModel is created
    this.loadMyStore();
  }

  async loadUserRole() {
    try {
      const user = await this.userService.getMe();
      this.setState('userRole', user ? user.role : null);
    } catch (error) {
      console.error('Error loading user role:', error);
      this.setState('userRole', null);
    }
  }

  setLogo(file) {
    this.setState('logo', file);
  }

  setBanner(file) {
    this.setState('banner', file);
  }

  async loadMyStore() {
    try {
      const store = await this.storeService.getMyStore();
      if (store) {
        this.setState('store', store);
      }
    } catch (error) {
      console.error('Error loading store:', error);
      // It's okay if no store is found, state.store remains null
    }
  }

  async setUpStore() {
    this.setState('isLoading', true);
    this.setState('error', null);
    this.setState('successMessage', null);

    try {
      const { name, description, shippingPolicy, returnPolicy, logo, banner, userRole } = this.state;

      console.log('setUpStore state:', { name, description, logo, banner, userRole });

      if (!name) {
        throw new Error('Store name is required.');
      }

      if (userRole === 'buyer') {
        // If user is a buyer, submit a seller request
        const requestData = {
          storeName: name,
          storeDescription: description,
          // businessDocuments: [], // Add if you implement file uploads for seller requests
        };
        await this.sellerRequestService.createSellerRequest(requestData);
        this.setState('successMessage', 'Seller request submitted successfully! Please wait for admin approval.');
      } else if (userRole === 'seller') {
        // If user is a seller, set up their store
        const formData = new FormData();
        formData.append('name', name);
        formData.append('description', description);
        formData.append('shippingPolicy', shippingPolicy);
        formData.append('returnPolicy', returnPolicy);

        if (logo) {
          formData.append('logo', logo);
        }
        if (banner) {
          formData.append('banner', banner);
        }

        await this.storeService.setUpStore(formData);
        this.setState('successMessage', 'Store created successfully!');
        await this.loadMyStore(); // Refresh store data to trigger view update
      } else {
        throw new Error('Unauthorized: User role not recognized or not logged in.');
      }

      // Clear the form on success
      this.setState('name', '');
      this.setState('description', '');
      this.setState('shippingPolicy', '');
      this.setState('returnPolicy', '');
      this.setState('logo', null);
      this.setState('banner', null);

    } catch (error) {
      this.setState('error', error.message);
      if (error.response && error.response.errors) {
        console.error('Validation errors:', error.response.errors);
      }
    } finally {
      this.setState('isLoading', false);
    }
  }
}
