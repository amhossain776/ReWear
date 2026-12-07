export type MarketplaceEventType =
  | 'PRODUCT_SOLD'
  | 'ORDER_PLACED'
  | 'EXCHANGE_CREATED'
  | 'EXCHANGE_UPDATED';

export interface MarketplaceEvent {
  type: MarketplaceEventType;
  productId?: string;
  actorUserId: string;
  targetUserId?: string;
  summary: string;
  timestamp: string;
}

// 1. Observer Interface
export interface IMarketplaceObserver {
  update(event: MarketplaceEvent): void;
}

// 2. Subject Interface
export interface IMarketplaceSubject {
  registerObserver(observer: IMarketplaceObserver): void;
  unregisterObserver(observer: IMarketplaceObserver): void;
  notifyObservers(event: MarketplaceEvent): void;
}

// 3. Concrete Subject
export class MarketplaceEventSubject implements IMarketplaceSubject {
  private observers: IMarketplaceObserver[] = [];

  public registerObserver(observer: IMarketplaceObserver): void {
    if (!this.observers.includes(observer)) {
      this.observers.push(observer);
    }
  }

  public unregisterObserver(observer: IMarketplaceObserver): void {
    this.observers = this.observers.filter((obs) => obs !== observer);
  }

  public notifyObservers(event: MarketplaceEvent): void {
    for (const observer of this.observers) {
      observer.update(event);
    }
  }
}

// 4. Concrete Observer A: Keeps Shopping Cart synchronized (Use Case ReWear.UC.04)
export class CartSyncObserver implements IMarketplaceObserver {
  constructor(private removeSoldProductFromCart: (productId: string) => void) {}

  public update(event: MarketplaceEvent): void {
    if (event.type === 'PRODUCT_SOLD' && event.productId) {
      this.removeSoldProductFromCart(event.productId);
    }
  }
}

// 5. Concrete Observer B: Live UI Alert / Toast Banner Observer
export class LiveBannerObserver implements IMarketplaceObserver {
  constructor(private onBannerMessage: (msg: string) => void) {}

  public update(event: MarketplaceEvent): void {
    this.onBannerMessage(`[${event.type}] ${event.summary}`);
  }
}

// 6. Concrete Observer C: Console & Audit Logger Observer (great for Viva demo)
export class AuditLogObserver implements IMarketplaceObserver {
  private history: MarketplaceEvent[] = [];

  public update(event: MarketplaceEvent): void {
    this.history.push(event);
    console.log(`[ReWear Observer Log] ${event.timestamp} | ${event.type}: ${event.summary}`);
  }

  public getLogs(): MarketplaceEvent[] {
    return [...this.history];
  }
}