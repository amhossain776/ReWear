import { supabase } from '../../config/supabase';
import {
  Complaint,
  ExchangeRequest,
  ExchangeStatus,
  Order,
  Product,
  UserProfile,
} from '../../types/models';
import {
  ListingDirector,
  ListingFormInput,
  ReWearListingBuilder,
} from '../builder/ProductListingBuilder';
import {
  BaseCartOrder,
  CODDeliveryFeeDecorator,
  EcoPackagingDecorator,
  IOrderCost,
  SustainabilityDiscountDecorator,
} from '../decorator/OrderCostDecorator';
import {
  ComplaintNotificationCreator,
  ExchangeNotificationCreator,
  NotificationCreator,
  OrderNotificationCreator,
} from '../factory/NotificationFactory';
import { AuditLogObserver, MarketplaceEventSubject } from '../observer/MarketplaceObserver';
import { MarketplaceServiceProxy } from '../proxy/MarketplaceServiceProxy';

export interface CheckoutOptions {
  deliveryAddress: string;
  insideDhaka: boolean;
  addEcoPackaging: boolean;
  applySlowFashionPromo: boolean;
}

export class MarketplaceFacade {
  private readonly proxy: MarketplaceServiceProxy;
  private readonly director: ListingDirector;
  public readonly eventSubject: MarketplaceEventSubject;
  public readonly auditLogger: AuditLogObserver;

  constructor() {
    this.proxy = new MarketplaceServiceProxy();
    this.director = new ListingDirector(new ReWearListingBuilder());
    this.eventSubject = new MarketplaceEventSubject();
    this.auditLogger = new AuditLogObserver();
    this.eventSubject.registerObserver(this.auditLogger);
  }

  private async saveNotification(
    creator: NotificationCreator,
    recipientId: string,
    referenceName: string,
    statusDetail: string
  ): Promise<void> {
    const record = creator.createNotificationRecord({
      recipientId,
      referenceName,
      statusDetail,
    });
    await supabase.from('notifications').insert(record);
  }

  // Computes dynamic decorated checkout total for UI preview & final order
  public calculateCheckoutSummary(items: Product[], options: CheckoutOptions): IOrderCost {
    let costComponent: IOrderCost = new BaseCartOrder(items);
    costComponent = new CODDeliveryFeeDecorator(costComponent, options.insideDhaka);

    if (options.addEcoPackaging) {
      costComponent = new EcoPackagingDecorator(costComponent);
    }
    if (options.applySlowFashionPromo) {
      costComponent = new SustainabilityDiscountDecorator(costComponent);
    }
    return costComponent;
  }

  // 1. Publish Listing (Builder + Director -> Proxy)
  public async publishProduct(
    currentUser: UserProfile | null,
    input: ListingFormInput
  ): Promise<Product> {
    const draft =
      input.condition === 'Brand new'
        ? this.director.constructBrandNewListing(input)
        : this.director.constructVerifiedFashionListing(input);

    return this.proxy.createListing(currentUser, draft);
  }

  // 2. Edit / Delete Listing (Proxy enforces System Rule #4)
  public async updateProduct(
    currentUser: UserProfile | null,
    productId: string,
    updates: Partial<Product>
  ): Promise<void> {
    return this.proxy.updateListing(currentUser, productId, updates);
  }

  public async deleteProduct(currentUser: UserProfile | null, productId: string): Promise<void> {
    return this.proxy.deleteListing(currentUser, productId);
  }

  // 3. Place COD Order (Decorator -> Proxy -> Factory Notification -> Observer Event)
  public async placeCODOrder(
    currentUser: UserProfile | null,
    cartItems: Product[],
    options: CheckoutOptions
  ): Promise<Order> {
    const decoratedOrder = this.calculateCheckoutSummary(cartItems, options);
    const totalAmount = decoratedOrder.getCost();
    const breakdown = decoratedOrder.getBreakdown();

    const order = await this.proxy.createOrder(
      currentUser,
      cartItems,
      options.deliveryAddress,
      totalAmount,
      breakdown
    );

    const orderCreator = new OrderNotificationCreator();
    for (const item of cartItems) {
      await this.saveNotification(orderCreator, item.seller_id, item.title, 'Reserved via COD');

      // Notify all Observers (e.g., CartSyncObserver removes sold items from carts)
      this.eventSubject.notifyObservers({
        type: 'PRODUCT_SOLD',
        productId: item.product_id,
        actorUserId: currentUser!.user_id,
        targetUserId: item.seller_id,
        summary: `"${item.title}" was ordered via Cash on Delivery.`,
        timestamp: new Date().toISOString(),
      });
    }

    return order;
  }

  // 4. Send Exchange Request (Proxy -> Factory Notification -> Observer Event)
  public async requestExchange(
    currentUser: UserProfile | null,
    requestedProduct: Product,
    offeredProduct: Product
  ): Promise<ExchangeRequest> {
    const exchange = await this.proxy.createExchangeRequest(
      currentUser,
      requestedProduct.product_id!,
      offeredProduct.product_id!
    );

    const exchangeCreator = new ExchangeNotificationCreator();
    await this.saveNotification(
      exchangeCreator,
      requestedProduct.seller_id,
      requestedProduct.title,
      `New offer received: "${offeredProduct.title}"`
    );

    this.eventSubject.notifyObservers({
      type: 'EXCHANGE_CREATED',
      productId: requestedProduct.product_id,
      actorUserId: currentUser!.user_id,
      targetUserId: requestedProduct.seller_id,
      summary: `Exchange proposed: "${offeredProduct.title}" for "${requestedProduct.title}".`,
      timestamp: new Date().toISOString(),
    });

    return exchange;
  }

  // 5. Accept / Reject Exchange (Proxy -> Factory Notification -> Observer Event)
  public async respondToExchange(
    currentUser: UserProfile | null,
    exchange: ExchangeRequest,
    decision: ExchangeStatus
  ): Promise<void> {
    await this.proxy.updateExchangeStatus(currentUser, exchange.exchange_id!, decision);

    const exchangeCreator = new ExchangeNotificationCreator();
    await this.saveNotification(
      exchangeCreator,
      exchange.requester_id,
      exchange.requested_product?.title || 'Item Exchange',
      `Your exchange request was ${decision}`
    );

    this.eventSubject.notifyObservers({
      type: 'EXCHANGE_UPDATED',
      productId: exchange.requested_product_id,
      actorUserId: currentUser!.user_id,
      targetUserId: exchange.requester_id,
      summary: `Exchange status updated to ${decision}.`,
      timestamp: new Date().toISOString(),
    });
  }

  // 6. Submit Complaint / Report (Proxy -> Factory Notification)
  public async fileComplaint(
    currentUser: UserProfile | null,
    complaint: Omit<Complaint, 'complaint_id' | 'status' | 'created_at'>
  ): Promise<Complaint> {
    const saved = await this.proxy.submitComplaint(currentUser, complaint);
    const complaintCreator = new ComplaintNotificationCreator();
    await this.saveNotification(
      complaintCreator,
      currentUser!.user_id,
      complaint.subject,
      'Received and queued for admin review'
    );
    return saved;
  }
}

// Shared Facade instance used by UI screens
export const marketplaceFacade = new MarketplaceFacade();
