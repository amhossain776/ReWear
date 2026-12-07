import { AppNotification } from '../../types/models';

export interface NotificationPayload {
  recipientId: string;
  referenceName: string;
  statusDetail: string;
}

// 1. Product Interface
export interface IReWearNotification {
  formatRecord(): Omit<AppNotification, 'notification_id' | 'created_at'>;
}

// 2. Concrete Products
export class OrderNotification implements IReWearNotification {
  constructor(private payload: NotificationPayload) {}

  public formatRecord(): Omit<AppNotification, 'notification_id' | 'created_at'> {
    return {
      user_id: this.payload.recipientId,
      type: 'ORDER',
      title: `Order Update: ${this.payload.referenceName}`,
      body: `Status changed to ${this.payload.statusDetail} (Cash on Delivery).`,
      is_read: false,
    };
  }
}

export class ExchangeNotification implements IReWearNotification {
  constructor(private payload: NotificationPayload) {}

  public formatRecord(): Omit<AppNotification, 'notification_id' | 'created_at'> {
    return {
      user_id: this.payload.recipientId,
      type: 'EXCHANGE',
      title: `Exchange Request: ${this.payload.referenceName}`,
      body: `Your product exchange update: ${this.payload.statusDetail}.`,
      is_read: false,
    };
  }
}

export class ComplaintNotification implements IReWearNotification {
  constructor(private payload: NotificationPayload) {}

  public formatRecord(): Omit<AppNotification, 'notification_id' | 'created_at'> {
    return {
      user_id: this.payload.recipientId,
      type: 'COMPLAINT',
      title: `Support & Report Update`,
      body: `Regarding "${this.payload.referenceName}": ${this.payload.statusDetail}.`,
      is_read: false,
    };
  }
}

// 3. Abstract Creator (Declares Factory Method)
export abstract class NotificationCreator {
  public abstract factoryMethod(payload: NotificationPayload): IReWearNotification;

  // Template operation relying on polymorphism
  public createNotificationRecord(
    payload: NotificationPayload
  ): Omit<AppNotification, 'notification_id' | 'created_at'> {
    const notification = this.factoryMethod(payload);
    return notification.formatRecord();
  }
}

// 4. Concrete Creators
export class OrderNotificationCreator extends NotificationCreator {
  public factoryMethod(payload: NotificationPayload): IReWearNotification {
    return new OrderNotification(payload);
  }
}

export class ExchangeNotificationCreator extends NotificationCreator {
  public factoryMethod(payload: NotificationPayload): IReWearNotification {
    return new ExchangeNotification(payload);
  }
}

export class ComplaintNotificationCreator extends NotificationCreator {
  public factoryMethod(payload: NotificationPayload): IReWearNotification {
    return new ComplaintNotification(payload);
  }
}