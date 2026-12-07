import { Product } from '../../types/models';

// 1. Component Interface
export interface IOrderCost {
  getCost(): number;
  getBreakdown(): string;
}

// 2. Concrete Component
export class BaseCartOrder implements IOrderCost {
  private subtotal: number;
  private itemCount: number;

  constructor(items: Product[]) {
    this.itemCount = items.length;
    this.subtotal = items.reduce((sum, item) => sum + Number(item.selling_price), 0);
  }

  public getCost(): number {
    return this.subtotal;
  }

  public getBreakdown(): string {
    return `Base Items (${this.itemCount}): ৳${this.subtotal.toFixed(0)}`;
  }
}

// 3. Base Abstract Decorator
export abstract class OrderCostDecorator implements IOrderCost {
  protected wrappee: IOrderCost;

  constructor(order: IOrderCost) {
    this.wrappee = order;
  }

  public getCost(): number {
    return this.wrappee.getCost();
  }

  public getBreakdown(): string {
    return this.wrappee.getBreakdown();
  }
}

// 4. Concrete Decorators
export class CODDeliveryFeeDecorator extends OrderCostDecorator {
  private readonly fee: number;

  constructor(order: IOrderCost, insideDhaka = true) {
    super(order);
    this.fee = insideDhaka ? 70 : 130;
  }

  public getCost(): number {
    return super.getCost() + this.fee;
  }

  public getBreakdown(): string {
    return `${super.getBreakdown()} + COD Delivery: ৳${this.fee}`;
  }
}

export class EcoPackagingDecorator extends OrderCostDecorator {
  private readonly ecoFee = 40;

  public getCost(): number {
    return super.getCost() + this.ecoFee;
  }

  public getBreakdown(): string {
    return `${super.getBreakdown()} + Recycled Eco-Packaging: ৳${this.ecoFee}`;
  }
}

export class SustainabilityDiscountDecorator extends OrderCostDecorator {
  private readonly discountAmount = 50;

  public getCost(): number {
    return Math.max(0, super.getCost() - this.discountAmount);
  }

  public getBreakdown(): string {
    return `${super.getBreakdown()} - Slow Fashion Promo: -৳${this.discountAmount}`;
  }
}