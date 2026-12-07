import { Product, ProductCondition } from '../../types/models';

export interface ListingDraft {
  product: Omit<Product, 'product_id' | 'created_at' | 'product_images'>;
  photoUris: string[];
}

// 1. Abstract Builder Interface (Method Chaining like Lecture 15)
export interface IProductListingBuilder {
  reset(): this;
  setSellerAndCategory(sellerId: string, categoryId: number): this;
  setCoreDetails(title: string, description: string, brand?: string): this;
  setFashionAttributes(size?: string, color?: string, material?: string): this;
  setHistoryAndCondition(
    condition: ProductCondition,
    originalPrice: number,
    usageDuration?: string,
    originalPurchaseDate?: string
  ): this;
  setDamageDisclosure(damageText: string): this;
  setSellingPrice(price: number): this;
  addPhotos(photoUris: string[]): this;
  build(): ListingDraft;
}

// 2. Concrete Builder
export class ReWearListingBuilder implements IProductListingBuilder {
  private sellerId = '';
  private categoryId = 0;
  private title = '';
  private description = '';
  private brand = '';
  private size = '';
  private color = '';
  private material = '';
  private condition: ProductCondition = 'Gently used';
  private originalPrice = 0;
  private usageDuration = '';
  private originalPurchaseDate = '';
  private damageDisclosure = 'None';
  private sellingPrice = 0;
  private photoUris: string[] = [];

  public reset(): this {
    this.sellerId = '';
    this.categoryId = 0;
    this.title = '';
    this.description = '';
    this.brand = '';
    this.size = '';
    this.color = '';
    this.material = '';
    this.condition = 'Gently used';
    this.originalPrice = 0;
    this.usageDuration = '';
    this.originalPurchaseDate = '';
    this.damageDisclosure = 'None';
    this.sellingPrice = 0;
    this.photoUris = [];
    return this;
  }

  public setSellerAndCategory(sellerId: string, categoryId: number): this {
    this.sellerId = sellerId;
    this.categoryId = categoryId;
    return this;
  }

  public setCoreDetails(title: string, description: string, brand = ''): this {
    this.title = title.trim();
    this.description = description.trim();
    this.brand = brand.trim();
    return this;
  }

  public setFashionAttributes(size = '', color = '', material = ''): this {
    this.size = size.trim();
    this.color = color.trim();
    this.material = material.trim();
    return this;
  }

  public setHistoryAndCondition(
    condition: ProductCondition,
    originalPrice: number,
    usageDuration = '',
    originalPurchaseDate = ''
  ): this {
    this.condition = condition;
    this.originalPrice = originalPrice;
    this.usageDuration = usageDuration.trim();
    this.originalPurchaseDate = originalPurchaseDate.trim();
    return this;
  }

  public setDamageDisclosure(damageText: string): this {
    this.damageDisclosure = damageText.trim() || 'No visible damage disclosed';
    return this;
  }

  public setSellingPrice(price: number): this {
    this.sellingPrice = price;
    return this;
  }

  public addPhotos(photoUris: string[]): this {
    this.photoUris = photoUris;
    return this;
  }

  public build(): ListingDraft {
    // System Rule #1: At least 1 photo required, max 5 allowed
    if (this.photoUris.length < 1) {
      throw new Error('System Rule #1 Violation: You must upload at least 1 product photo.');
    }
    if (this.photoUris.length > 5) {
      throw new Error('You can upload a maximum of 5 product photos.');
    }
    if (!this.sellerId || !this.categoryId) {
      throw new Error('Seller and category are required.');
    }
    if (!this.title || !this.description) {
      throw new Error('Product title and description are required.');
    }
    if (this.sellingPrice <= 0 || this.originalPrice < 0) {
      throw new Error('Please provide valid original and selling prices.');
    }

    const draft: ListingDraft = {
      product: {
        seller_id: this.sellerId,
        category_id: this.categoryId,
        title: this.title,
        brand: this.brand,
        size: this.size,
        color: this.color,
        material: this.material,
        description: this.description,
        original_purchase_date: this.originalPurchaseDate,
        original_price: this.originalPrice,
        usage_duration: this.usageDuration,
        product_condition: this.condition,
        damage_disclosure: this.damageDisclosure,
        selling_price: this.sellingPrice,
        availability_status: 'available',
      },
      photoUris: [...this.photoUris],
    };

    this.reset();
    return draft;
  }
}

// 3. Director Class (Defines standardized construction recipes)
export interface ListingFormInput {
  sellerId: string;
  categoryId: number;
  title: string;
  description: string;
  brand?: string;
  size?: string;
  color?: string;
  material?: string;
  condition: ProductCondition;
  originalPrice: number;
  sellingPrice: number;
  usageDuration?: string;
  originalPurchaseDate?: string;
  damageDisclosure: string;
  photoUris: string[];
}

export class ListingDirector {
  private builder: IProductListingBuilder;

  constructor(builder: IProductListingBuilder) {
    this.builder = builder;
  }

  public setBuilder(builder: IProductListingBuilder): void {
    this.builder = builder;
  }

  // Full verified listing recipe (Apparel/Footwear with all disclosures)
  public constructVerifiedFashionListing(input: ListingFormInput): ListingDraft {
    return this.builder
      .reset()
      .setSellerAndCategory(input.sellerId, input.categoryId)
      .setCoreDetails(input.title, input.description, input.brand)
      .setFashionAttributes(input.size, input.color, input.material)
      .setHistoryAndCondition(
        input.condition,
        input.originalPrice,
        input.usageDuration,
        input.originalPurchaseDate
      )
      .setDamageDisclosure(input.damageDisclosure)
      .setSellingPrice(input.sellingPrice)
      .addPhotos(input.photoUris)
      .build();
  }

  // Minimal recipe for Brand New items (defaults damage to "None - Brand New")
  public constructBrandNewListing(input: ListingFormInput): ListingDraft {
    return this.builder
      .reset()
      .setSellerAndCategory(input.sellerId, input.categoryId)
      .setCoreDetails(input.title, input.description, input.brand)
      .setFashionAttributes(input.size, input.color, input.material)
      .setHistoryAndCondition('Brand new', input.originalPrice, 'Unused', input.originalPurchaseDate)
      .setDamageDisclosure('None (Brand new item)')
      .setSellingPrice(input.sellingPrice)
      .addPhotos(input.photoUris)
      .build();
  }
}