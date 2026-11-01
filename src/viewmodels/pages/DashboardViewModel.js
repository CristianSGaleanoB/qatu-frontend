import { ViewModel } from '../../core/ViewModel.js';
import { sellerRequestService } from '../../services/api/SellerRequestService.js';
import { categoryService } from '../../services/api/CategoryService.js';

export class DashboardViewModel extends ViewModel {
  constructor() {
    super();
    this.setState({
      // Seller requests
      requests: [],
      isLoadingRequests: false,
      requestsError: null,

      // Categories
      categories: [],
      isLoadingCategories: false,
      categoriesError: null,

      // Category form state
      categoryForm: {
        id: null,
        name: '',
        slug: '',
        description: '',
        iconUrl: '',
        isActive: true,
      },
      categorySaving: false,
      categoryError: null,
      categorySuccess: null,
    });
  }

  async onInit() {
    await Promise.all([this.fetchRequests(), this.fetchCategories()]);
  }

  // -------------------------
  // Seller Requests 
  // -------------------------

  async fetchRequests() {
    this.setState({ isLoadingRequests: true, requestsError: null });
    try {
      const allRequests = await sellerRequestService.getAll();
      const pendingRequests = allRequests.filter(req => req.status === 'pending');
      this.setState({ requests: pendingRequests, isLoadingRequests: false });
    } catch (error) {
      console.error(error);
      this.setState({
        requestsError: 'Failed to fetch seller requests.',
        isLoadingRequests: false,
      });
    }
  }

  async approveRequest(id) {
    await this.reviewRequest(id, 'approved');
  }

  async rejectRequest(id, rejectionReason) {
    await this.reviewRequest(id, 'rejected', rejectionReason);
  }

  async reviewRequest(id, status, rejectionReason = null) {
    try {
      const reviewData = { status };
      if (rejectionReason) {
        reviewData.rejectionReason = rejectionReason;
      }
      await sellerRequestService.review(id, reviewData);
      await this.fetchRequests();
    } catch (error) {
      console.error(error);
      this.setState({
        requestsError: `Failed to ${status} request.`,
      });
    }
  }

  // -------------------------
  // Categories 
  // -------------------------

  async fetchCategories() {
    this.setState({
      isLoadingCategories: true,
      categoriesError: null,
    });
    try {
      const categories = await categoryService.listPublic();
      this.setState({
        categories,
        isLoadingCategories: false,
      });
    } catch (error) {
      console.error(error);
      this.setState({
        categoriesError: 'Failed to fetch categories.',
        isLoadingCategories: false,
      });
    }
  }

  /**
   * Loads a category into form for editing.
   */
  editCategory(category) {
    this.setState({
      categoryForm: {
        id: category.id,
        name: category.name || '',
        slug: category.slug || '',
        description: category.description || '',
        iconUrl: category.iconUrl || '',
        isActive: category.isActive !== false,
      },
      categoryError: null,
      categorySuccess: null,
    });
  }

  /**
   * Updates form field.
   */
  updateCategoryFormField(field, value) {
    this.setState({
      categoryForm: {
        ...this.getState().categoryForm,
        [field]: value,
      },
    });
  }

  resetCategoryForm() {
    this.setState({
      categoryForm: {
        id: null,
        name: '',
        slug: '',
        description: '',
        iconUrl: '',
        isActive: true,
      },
      categoryError: null,
      categorySuccess: null,
    });
  }

  /**
   * Creates or updates a category based on categoryForm.id.
   */
  async saveCategory() {
    const { categoryForm } = this.getState();
    const { id, name, slug, description, iconUrl, isActive } = categoryForm;

    if (!name || !name.trim()) {
      this.setState({ categoryError: 'Name is required.' });
      return;
    }

    this.setState({
      categorySaving: true,
      categoryError: null,
      categorySuccess: null,
    });

    const payload = {
      name: name.trim(),
      description: description?.trim() || undefined,
      iconUrl: iconUrl?.trim() || undefined,
      slug: slug?.trim() || undefined,
      isActive: isActive,
    };

    try {
      if (id) {
        await categoryService.updateCategory(id, payload);
        this.setState({ categorySuccess: 'Category updated successfully.' });
      } else {
        await categoryService.createCategory(payload);
        this.setState({ categorySuccess: 'Category created successfully.' });
      }

      await this.fetchCategories();
      this.resetCategoryForm();
    } catch (error) {
      console.error(error);
      this.setState({
        categoryError: error.message || 'Failed to save category.',
      });
    } finally {
      this.setState({ categorySaving: false });
    }
  }
}
