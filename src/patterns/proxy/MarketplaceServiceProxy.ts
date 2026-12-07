import { supabase } from '../../config/supabase';
import {
  AvailabilityStatus,
  Complaint,
  ExchangeRequest,
  ExchangeStatus,
  Order,
  Product,
  UserProfile,
} from '../../types/models';
import { ListingDraft } from '../builder/ProductListingBuilder';

// 1. Subject Interface
export interface IMarketplaceService {
  createListing(currentUser: UserProfile | null, draft: ListingDraft): Promise<Product>;
  updateListing(
    currentUser: UserProfile | null,
    productId: string,
    updates: Partial<Product>
  ): Promise<void>;
  deleteListing(currentUser: UserProfile | null, productId: string): Promise<void>;
  createOrder(
    currentUser: UserProfile | null,
    items: Product[],
    deliveryAddress: string,
    totalAmount: number,
    costBreakdown: string
  ): Promise<Order>;
  createExchangeRequest(
    currentUser: UserProfile | null,
    requestedProductId: string,
    offeredProductId: string
  ): Promise<ExchangeRequest>;
  updateExchangeStatus(
    currentUser: UserProfile | null,
    exchangeId: string,
    status: ExchangeStatus
  ): Promise<void>;
  submitComplaint(
    currentUser: UserProfile | null,
    complaint: Omit<Complaint, 'complaint_id' | 'status' | 'created_at'>
  ): Promise<Complaint>;
}

// 2. Real Subject (Performs direct Supabase operations)
export class RealMarketplaceService implements IMarketplaceService {
  private async uploadImageToBucket(uri: string, bucket: string, path: string): Promise<string> {
    const response = await fetch(uri);
    const arrayBuffer = await response.arrayBuffer();
    const { error } = await supabase.storage
      .from(bucket)
      .upload(path, arrayBuffer, { contentType: 'image/jpeg', upsert: true });

    if (error) throw new Error(`Image upload failed: ${error.message}`);
    const { data } = supabase.storage.from(bucket).getPublicUrl(path);
    return data.publicUrl;
  }

  public async createListing(currentUser: UserProfile | null, draft: ListingDraft): Promise<Product> {
    const { data: product, error } = await supabase
      .from('products')
      .insert(draft.product)
      .select()
      .single();

    if (error || !product) throw new Error(error?.message || 'Failed to create listing.');

    const uploadedImages = [];
    for (let i = 0; i < draft.photoUris.length; i++) {
      const uri = draft.photoUris[i];
      const finalUrl = uri.startsWith('http')
        ? uri
        : await this.uploadImageToBucket(
            uri,
            'product-images',
            `${currentUser!.user_id}/${product.product_id}_${i}.jpg`
          );

      uploadedImages.push({
        product_id: product.product_id,
        image_url: finalUrl,
        is_primary: i === 0,
      });
    }

    const { error: imgError } = await supabase.from('product_images').insert(uploadedImages);
    if (imgError) throw new Error(`Listing saved, but image records failed: ${imgError.message}`);

    return { ...product, product_images: uploadedImages };
  }

  public async updateListing(
    _currentUser: UserProfile | null,
    productId: string,
    updates: Partial<Product>
  ): Promise<void> {
    const { error } = await supabase.from('products').update(updates).eq('product_id', productId);
    if (error) throw new Error(error.message);
  }

  public async deleteListing(_currentUser: UserProfile | null, productId: string): Promise<void> {
    const { error } = await supabase.from('products').delete().eq('product_id', productId);
    if (error) throw new Error(error.message);
  }

  public async createOrder(
    currentUser: UserProfile | null,
    items: Product[],
    deliveryAddress: string,
    totalAmount: number,
    costBreakdown: string
  ): Promise<Order> {
    const { data: order, error } = await supabase
      .from('orders')
      .insert({
        buyer_id: currentUser!.user_id,
        total_amount: totalAmount,
        delivery_address: deliveryAddress,
        payment_method: 'Cash on Delivery',
        order_status: 'pending',
        cost_breakdown: costBreakdown,
      })
      .select()
      .single();

    if (error || !order) throw new Error(error?.message || 'Order creation failed.');

    const orderItems = items.map((item) => ({
      order_id: order.order_id,
      product_id: item.product_id!,
      price: item.selling_price,
    }));

    const { error: itemErr } = await supabase.from('order_items').insert(orderItems);
    if (itemErr) throw new Error(itemErr.message);

    // Mark purchased products as reserved (Use Case ReWear.UC.04 step 6)
    const productIds = items.map((i) => i.product_id!);
    await supabase
      .from('products')
      .update({ availability_status: 'reserved' as AvailabilityStatus })
      .in('product_id', productIds);

    return order;
  }

  public async createExchangeRequest(
    currentUser: UserProfile | null,
    requestedProductId: string,
    offeredProductId: string
  ): Promise<ExchangeRequest> {
    const { data: targetProduct, error: fetchErr } = await supabase
      .from('products')
      .select('seller_id')
      .eq('product_id', requestedProductId)
      .single();

    if (fetchErr || !targetProduct) throw new Error('Requested product not found.');

    const { data: exchange, error } = await supabase
      .from('exchange_requests')
      .insert({
        requester_id: currentUser!.user_id,
        receiver_id: targetProduct.seller_id,
        requested_product_id: requestedProductId,
        offered_product_id: offeredProductId,
        status: 'pending',
      })
      .select()
      .single();

    if (error || !exchange) throw new Error(error?.message || 'Exchange request failed.');
    return exchange;
  }

  public async updateExchangeStatus(
    _currentUser: UserProfile | null,
    exchangeId: string,
    status: ExchangeStatus
  ): Promise<void> {
    const { data: exchange, error } = await supabase
      .from('exchange_requests')
      .update({ status })
      .eq('exchange_id', exchangeId)
      .select()
      .single();

    if (error || !exchange) throw new Error(error?.message || 'Could not update exchange.');

    // If accepted or completed, reserve/mark both items sold
    if (status === 'accepted' || status === 'completed') {
      const nextStatus: AvailabilityStatus = status === 'completed' ? 'sold' : 'reserved';
      await supabase
        .from('products')
        .update({ availability_status: nextStatus })
        .in('product_id', [exchange.requested_product_id, exchange.offered_product_id]);
    }
  }

  public async submitComplaint(
    currentUser: UserProfile | null,
    complaint: Omit<Complaint, 'complaint_id' | 'status' | 'created_at'>
  ): Promise<Complaint> {
    let evidenceUrl = complaint.evidence_url;
    if (evidenceUrl && !evidenceUrl.startsWith('http')) {
      evidenceUrl = await this.uploadImageToBucket(
        evidenceUrl,
        'complaint-evidence',
        `${currentUser!.user_id}/${Date.now()}.jpg`
      );
    }

    const { data, error } = await supabase
      .from('complaints')
      .insert({ ...complaint, evidence_url: evidenceUrl, status: 'pending' })
      .select()
      .single();

    if (error || !data) throw new Error(error?.message || 'Could not submit complaint.');
    return data;
  }
}

// 3. Protection Proxy (Enforces System Rules #2, #3, #4, #5)
export class MarketplaceServiceProxy implements IMarketplaceService {
  constructor(private realService: RealMarketplaceService = new RealMarketplaceService()) {}

  private ensureAuthenticated(user: UserProfile | null): asserts user is UserProfile {
    // System Rule #3: Only logged-in users can buy, sell, or exchange
    if (!user) {
      throw new Error('System Rule #3 Violation: Please log in to perform this action.');
    }
    if (user.is_suspended) {
      throw new Error('Access Denied: Your account has been suspended by an administrator.');
    }
  }

  private async ensureListingOwnershipOrAdmin(user: UserProfile, productId: string): Promise<void> {
    // System Rule #4: Users can only edit or delete their own listings (Admins allowed for moderation)
    const { data, error } = await supabase
      .from('products')
      .select('seller_id')
      .eq('product_id', productId)
      .single();

    if (error || !data) throw new Error('Product listing not found.');
    if (data.seller_id !== user.user_id && user.role !== 'admin') {
      throw new Error('System Rule #4 Violation: You can only modify your own product listings.');
    }
  }

  public async createListing(currentUser: UserProfile | null, draft: ListingDraft): Promise<Product> {
    this.ensureAuthenticated(currentUser);
    return this.realService.createListing(currentUser, draft);
  }

  public async updateListing(
    currentUser: UserProfile | null,
    productId: string,
    updates: Partial<Product>
  ): Promise<void> {
    this.ensureAuthenticated(currentUser);
    await this.ensureListingOwnershipOrAdmin(currentUser, productId);
    return this.realService.updateListing(currentUser, productId, updates);
  }

  public async deleteListing(currentUser: UserProfile | null, productId: string): Promise<void> {
    this.ensureAuthenticated(currentUser);
    await this.ensureListingOwnershipOrAdmin(currentUser, productId);
    return this.realService.deleteListing(currentUser, productId);
  }

  public async createOrder(
    currentUser: UserProfile | null,
    items: Product[],
    deliveryAddress: string,
    totalAmount: number,
    costBreakdown: string
  ): Promise<Order> {
    this.ensureAuthenticated(currentUser);
    if (items.length === 0) throw new Error('Your cart is empty.');

    // System Rule #2: Product marked as sold/reserved cannot be purchased
    const ids = items.map((i) => i.product_id!);
    const { data: liveItems, error } = await supabase
      .from('products')
      .select('product_id, title, availability_status, seller_id')
      .in('product_id', ids);

    if (error || !liveItems) throw new Error('Could not verify product availability.');

    for (const live of liveItems) {
      if (live.availability_status !== 'available') {
        throw new Error(
          `System Rule #2 Violation: "${live.title}" is already ${live.availability_status}.`
        );
      }
      if (live.seller_id === currentUser.user_id) {
        throw new Error(`You cannot purchase your own listing ("${live.title}").`);
      }
    }

    return this.realService.createOrder(
      currentUser,
      items,
      deliveryAddress,
      totalAmount,
      costBreakdown
    );
  }

  public async createExchangeRequest(
    currentUser: UserProfile | null,
    requestedProductId: string,
    offeredProductId: string
  ): Promise<ExchangeRequest> {
    this.ensureAuthenticated(currentUser);

    // System Rule #5: Exchange requests only for available products + offered item must have >= 1 photo
    const { data: products, error } = await supabase
      .from('products')
      .select('product_id, seller_id, availability_status, product_images(image_id)')
      .in('product_id', [requestedProductId, offeredProductId]);

    if (error || !products || products.length < 2) {
      throw new Error('Both requested and offered products must exist.');
    }

    const requested = products.find((p) => p.product_id === requestedProductId)!;
    const offered = products.find((p) => p.product_id === offeredProductId)!;

    if (requested.availability_status !== 'available' || offered.availability_status !== 'available') {
      throw new Error('System Rule #5 Violation: Exchange requests are only allowed for available items.');
    }
    if (offered.seller_id !== currentUser.user_id) {
      throw new Error('You can only offer your own listed product in an exchange.');
    }
    if (requested.seller_id === currentUser.user_id) {
      throw new Error('You cannot exchange with your own listing.');
    }
    if (!offered.product_images || offered.product_images.length < 1) {
      throw new Error('Your offered product must have at least one uploaded photo.');
    }

    return this.realService.createExchangeRequest(currentUser, requestedProductId, offeredProductId);
  }

  public async updateExchangeStatus(
    currentUser: UserProfile | null,
    exchangeId: string,
    status: ExchangeStatus
  ): Promise<void> {
    this.ensureAuthenticated(currentUser);
    return this.realService.updateExchangeStatus(currentUser, exchangeId, status);
  }

  public async submitComplaint(
    currentUser: UserProfile | null,
    complaint: Omit<Complaint, 'complaint_id' | 'status' | 'created_at'>
  ): Promise<Complaint> {
    this.ensureAuthenticated(currentUser);
    return this.realService.submitComplaint(currentUser, complaint);
  }
}