import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export class ExternalBlob {
    getBytes(): Promise<Uint8Array<ArrayBuffer>>;
    getDirectURL(): string;
    static fromURL(url: string): ExternalBlob;
    static fromBytes(blob: Uint8Array<ArrayBuffer>): ExternalBlob;
    withUploadProgress(onProgress: (percentage: number) => void): ExternalBlob;
}
export interface UserProfile {
    name: string;
    role: string;
}
export interface MerchantProfile {
    status: MerchantApprovalStatus;
    closeTime: bigint;
    description: string;
    email: string;
    shopName: string;
    openTime: bigint;
    contactPhone: string;
}
export interface TransformationOutput {
    status: bigint;
    body: Uint8Array;
    headers: Array<http_header>;
}
export type Time = bigint;
export interface OrderItem {
    productId: string;
    productName: string;
    quantity: bigint;
    unitPrice: bigint;
}
export interface Order {
    status: OrderStatus;
    deliveryAddress: string;
    paymentStatus: PaymentStatus;
    paymentMethod: PaymentMethod;
    customerPhone: string;
    customer: Principal;
    merchantId: Principal;
    totalAmount: bigint;
    createdTimestamp: Time;
    updatedTimestamp: Time;
    items: Array<OrderItem>;
    stripeSessionId?: string;
}
export interface http_header {
    value: string;
    name: string;
}
export interface http_request_result {
    status: bigint;
    body: Uint8Array;
    headers: Array<http_header>;
}
export interface ShoppingItem {
    productName: string;
    currency: string;
    quantity: bigint;
    priceInCents: bigint;
    productDescription: string;
}
export interface TransformationInput {
    context: Uint8Array;
    response: http_request_result;
}
export type StripeSessionStatus = {
    __kind__: "completed";
    completed: {
        userPrincipal?: string;
        response: string;
    };
} | {
    __kind__: "failed";
    failed: {
        error: string;
    };
};
export interface StripeConfiguration {
    allowedCountries: Array<string>;
    secretKey: string;
}
export interface Product {
    id: string;
    name: string;
    unit: string;
    merchantId: Principal;
    description: string;
    available: boolean;
    category: string;
    priceInRupees: bigint;
    imageBlobId?: ExternalBlob;
}
export enum MerchantApprovalStatus {
    pending = "pending",
    approved = "approved",
    rejected = "rejected"
}
export enum OrderStatus {
    pending = "pending",
    out_for_delivery = "out_for_delivery",
    completed = "completed",
    rejected = "rejected",
    accepted = "accepted"
}
export enum PaymentMethod {
    cash = "cash",
    online = "online"
}
export enum PaymentStatus {
    pending = "pending",
    paid = "paid",
    failed = "failed"
}
export enum UserRole {
    admin = "admin",
    user = "user",
    guest = "guest"
}
export interface backendInterface {
    approveMerchant(merchant: Principal): Promise<void>;
    assignCallerUserRole(user: Principal, role: UserRole): Promise<void>;
    createCheckoutSession(items: Array<ShoppingItem>, successUrl: string, cancelUrl: string): Promise<string>;
    createOrder(order: Order): Promise<string>;
    createProduct(product: Product): Promise<string>;
    deleteProduct(productId: string): Promise<void>;
    getAllOrders(): Promise<Array<Order>>;
    getApprovedMerchants(): Promise<Array<[Principal, MerchantProfile]>>;
    getCallerUserProfile(): Promise<UserProfile | null>;
    getCallerUserRole(): Promise<UserRole>;
    getCustomerOrders(): Promise<Array<Order>>;
    getMerchantOrders(): Promise<Array<Order>>;
    getMerchantProfile(merchant: Principal): Promise<MerchantProfile | null>;
    getPendingCashPayments(): Promise<Array<Order>>;
    getProduct(productId: string): Promise<Product | null>;
    getProductsByMerchant(merchant: Principal): Promise<Array<Product>>;
    getStripeSessionStatus(sessionId: string): Promise<StripeSessionStatus>;
    getUserProfile(user: Principal): Promise<UserProfile | null>;
    isCallerAdmin(): Promise<boolean>;
    isStripeConfigured(): Promise<boolean>;
    registerOrUpdateMerchantProfile(profile: MerchantProfile): Promise<void>;
    rejectMerchant(merchant: Principal): Promise<void>;
    saveCallerUserProfile(profile: UserProfile): Promise<void>;
    searchProductsByCategory(category: string): Promise<Array<Product>>;
    setStripeConfiguration(config: StripeConfiguration): Promise<void>;
    transform(input: TransformationInput): Promise<TransformationOutput>;
    updateOrderStatus(orderId: string, status: OrderStatus): Promise<void>;
    updatePaymentStatus(orderId: string, status: PaymentStatus): Promise<void>;
    updateProduct(product: Product): Promise<void>;
}
