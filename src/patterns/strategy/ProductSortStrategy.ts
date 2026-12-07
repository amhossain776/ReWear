import { Product, ProductCondition } from '../../types/models';

const CONDITION_SCORE: Record<ProductCondition, number> = {
  'Brand new': 5,
  'Like new': 4,
  'Gently used': 3,
  'Moderately used': 2,
  'Heavily used': 1,
};

// 1. Strategy Interface
export interface IProductSortStrategy {
  readonly label: string;
  sort(products: Product[]): Product[];
}

// 2. Concrete Strategies
export class PriceLowToHighStrategy implements IProductSortStrategy {
  public readonly label = 'Price: Low to High';
  public sort(products: Product[]): Product[] {
    return [...products].sort((a, b) => a.selling_price - b.selling_price);
  }
}

export class PriceHighToLowStrategy implements IProductSortStrategy {
  public readonly label = 'Price: High to Low';
  public sort(products: Product[]): Product[] {
    return [...products].sort((a, b) => b.selling_price - a.selling_price);
  }
}

export class BestConditionStrategy implements IProductSortStrategy {
  public readonly label = 'Condition: Best First';
  public sort(products: Product[]): Product[] {
    return [...products].sort(
      (a, b) => CONDITION_SCORE[b.product_condition] - CONDITION_SCORE[a.product_condition]
    );
  }
}

export class NewestArrivalsStrategy implements IProductSortStrategy {
  public readonly label = 'Newest Arrivals';
  public sort(products: Product[]): Product[] {
    return [...products].sort((a, b) => {
      const timeA = a.created_at ? new Date(a.created_at).getTime() : 0;
      const timeB = b.created_at ? new Date(b.created_at).getTime() : 0;
      return timeB - timeA;
    });
  }
}

// 3. Context Class
export class ProductFeedContext {
  private strategy: IProductSortStrategy;

  constructor(initialStrategy: IProductSortStrategy = new NewestArrivalsStrategy()) {
    this.strategy = initialStrategy;
  }

  public setStrategy(strategy: IProductSortStrategy): void {
    this.strategy = strategy;
  }

  public getCurrentStrategyLabel(): string {
    return this.strategy.label;
  }

  public executeSort(products: Product[]): Product[] {
    return this.strategy.sort(products);
  }
}