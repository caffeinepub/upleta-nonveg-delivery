import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useActor } from './useActor';
import { useInternetIdentity } from './useInternetIdentity';
import type {
  UserProfile,
  MerchantProfile,
  Product,
  Order,
  ShoppingItem,
  OrderStatus,
  PaymentStatus,
  MerchantApprovalStatus,
  UserRole,
} from '../backend';
import type { Principal } from '@icp-sdk/core/principal';

// ============ User Profile Queries ============

export function useGetCallerUserProfile() {
  const { actor, isFetching: actorFetching } = useActor();
  const { identity } = useInternetIdentity();

  const query = useQuery<UserProfile | null>({
    queryKey: ['currentUserProfile', identity?.getPrincipal().toString()],
    queryFn: async () => {
      if (!actor) throw new Error('Actor not available');
      return actor.getCallerUserProfile();
    },
    enabled: !!actor && !actorFetching && !!identity,
    retry: false,
  });

  return {
    ...query,
    isLoading: actorFetching || query.isLoading,
    isFetched: !!actor && query.isFetched,
  };
}

export function useSaveCallerUserProfile() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ profile, adminCode }: { profile: UserProfile; adminCode?: string | null }) => {
      if (!actor) throw new Error('Actor not available');
      return actor.saveCallerUserProfile(profile, adminCode ?? null);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['currentUserProfile'] });
    },
  });
}

export function useGetCallerUserRole() {
  const { actor, isFetching: actorFetching } = useActor();
  const { identity } = useInternetIdentity();

  return useQuery({
    queryKey: ['currentUserRole', identity?.getPrincipal().toString()],
    queryFn: async () => {
      if (!actor) throw new Error('Actor not available');
      return actor.getCallerUserRole();
    },
    enabled: !!actor && !actorFetching && !!identity,
  });
}

export function useIsCallerAdmin() {
  const { actor, isFetching: actorFetching } = useActor();
  const { identity } = useInternetIdentity();

  return useQuery<boolean>({
    queryKey: ['isCallerAdmin', identity?.getPrincipal().toString()],
    queryFn: async () => {
      if (!actor) throw new Error('Actor not available');
      return actor.isCallerAdmin();
    },
    enabled: !!actor && !actorFetching && !!identity,
  });
}

// ============ Merchant Profile Queries ============

export function useRegisterOrUpdateMerchantProfile() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (profile: MerchantProfile) => {
      if (!actor) throw new Error('Actor not available');
      return actor.registerOrUpdateMerchantProfile(profile);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['merchantProfile'] });
      queryClient.invalidateQueries({ queryKey: ['approvedMerchants'] });
    },
  });
}

export function useGetMerchantProfile(merchant: Principal | null) {
  const { actor, isFetching: actorFetching } = useActor();

  return useQuery<MerchantProfile | null>({
    queryKey: ['merchantProfile', merchant?.toString()],
    queryFn: async () => {
      if (!actor || !merchant) return null;
      return actor.getMerchantProfile(merchant);
    },
    enabled: !!actor && !actorFetching && !!merchant,
  });
}

export function useGetApprovedMerchants() {
  const { actor, isFetching: actorFetching } = useActor();

  return useQuery<Array<[Principal, MerchantProfile]>>({
    queryKey: ['approvedMerchants'],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getApprovedMerchants();
    },
    enabled: !!actor && !actorFetching,
  });
}

export function useApproveMerchant() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (merchant: Principal) => {
      if (!actor) throw new Error('Actor not available');
      return actor.approveMerchant(merchant);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['approvedMerchants'] });
      queryClient.invalidateQueries({ queryKey: ['merchantProfile'] });
    },
  });
}

export function useRejectMerchant() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (merchant: Principal) => {
      if (!actor) throw new Error('Actor not available');
      return actor.rejectMerchant(merchant);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['approvedMerchants'] });
      queryClient.invalidateQueries({ queryKey: ['merchantProfile'] });
    },
  });
}

// ============ Product Queries ============

export function useCreateProduct() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (product: Product) => {
      if (!actor) throw new Error('Actor not available');
      return actor.createProduct(product);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });
}

export function useUpdateProduct() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (product: Product) => {
      if (!actor) throw new Error('Actor not available');
      return actor.updateProduct(product);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['product'] });
    },
  });
}

export function useDeleteProduct() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (productId: string) => {
      if (!actor) throw new Error('Actor not available');
      return actor.deleteProduct(productId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });
}

export function useGetProduct(productId: string | null) {
  const { actor, isFetching: actorFetching } = useActor();

  return useQuery<Product | null>({
    queryKey: ['product', productId],
    queryFn: async () => {
      if (!actor || !productId) return null;
      return actor.getProduct(productId);
    },
    enabled: !!actor && !actorFetching && !!productId,
  });
}

export function useGetProductsByMerchant(merchant: Principal | null) {
  const { actor, isFetching: actorFetching } = useActor();

  return useQuery<Product[]>({
    queryKey: ['products', 'merchant', merchant?.toString()],
    queryFn: async () => {
      if (!actor || !merchant) return [];
      return actor.getProductsByMerchant(merchant);
    },
    enabled: !!actor && !actorFetching && !!merchant,
  });
}

export function useSearchProductsByCategory(category: string | null) {
  const { actor, isFetching: actorFetching } = useActor();

  return useQuery<Product[]>({
    queryKey: ['products', 'category', category],
    queryFn: async () => {
      if (!actor || !category) return [];
      return actor.searchProductsByCategory(category);
    },
    enabled: !!actor && !actorFetching && !!category,
  });
}

// ============ Order Queries ============

export function useCreateOrder() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (order: Order) => {
      if (!actor) throw new Error('Actor not available');
      return actor.createOrder(order);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
    },
  });
}

export function useGetCustomerOrders() {
  const { actor, isFetching: actorFetching } = useActor();
  const { identity } = useInternetIdentity();

  return useQuery<Order[]>({
    queryKey: ['orders', 'customer', identity?.getPrincipal().toString()],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getCustomerOrders();
    },
    enabled: !!actor && !actorFetching && !!identity,
  });
}

export function useGetMerchantOrders() {
  const { actor, isFetching: actorFetching } = useActor();
  const { identity } = useInternetIdentity();

  return useQuery<Order[]>({
    queryKey: ['orders', 'merchant', identity?.getPrincipal().toString()],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getMerchantOrders();
    },
    enabled: !!actor && !actorFetching && !!identity,
  });
}

export function useGetAllOrders() {
  const { actor, isFetching: actorFetching } = useActor();

  return useQuery<Order[]>({
    queryKey: ['orders', 'all'],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getAllOrders();
    },
    enabled: !!actor && !actorFetching,
  });
}

export function useUpdateOrderStatus() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ orderId, status }: { orderId: string; status: OrderStatus }) => {
      if (!actor) throw new Error('Actor not available');
      return actor.updateOrderStatus(orderId, status);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
    },
  });
}

export function useUpdatePaymentStatus() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ orderId, status }: { orderId: string; status: PaymentStatus }) => {
      if (!actor) throw new Error('Actor not available');
      return actor.updatePaymentStatus(orderId, status);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
    },
  });
}

export function useGetPendingCashPayments() {
  const { actor, isFetching: actorFetching } = useActor();

  return useQuery<Order[]>({
    queryKey: ['orders', 'pendingCashPayments'],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getPendingCashPayments();
    },
    enabled: !!actor && !actorFetching,
  });
}

// ============ Stripe Queries ============

export type CheckoutSession = {
  id: string;
  url: string;
};

export function useCreateCheckoutSession() {
  const { actor } = useActor();

  return useMutation({
    mutationFn: async (items: ShoppingItem[]): Promise<CheckoutSession> => {
      if (!actor) throw new Error('Actor not available');
      const baseUrl = `${window.location.protocol}//${window.location.host}`;
      const successUrl = `${baseUrl}/payment-success`;
      const cancelUrl = `${baseUrl}/payment-failure`;
      const result = await actor.createCheckoutSession(items, successUrl, cancelUrl);
      const session = JSON.parse(result) as CheckoutSession;
      if (!session?.url) {
        throw new Error('Stripe session missing url');
      }
      return session;
    },
  });
}

export function useIsStripeConfigured() {
  const { actor, isFetching: actorFetching } = useActor();

  return useQuery<boolean>({
    queryKey: ['isStripeConfigured'],
    queryFn: async () => {
      if (!actor) return false;
      return actor.isStripeConfigured();
    },
    enabled: !!actor && !actorFetching,
  });
}

export function useGetStripeSessionStatus(sessionId: string | null) {
  const { actor, isFetching: actorFetching } = useActor();

  return useQuery({
    queryKey: ['stripeSessionStatus', sessionId],
    queryFn: async () => {
      if (!actor || !sessionId) return null;
      return actor.getStripeSessionStatus(sessionId);
    },
    enabled: !!actor && !actorFetching && !!sessionId,
  });
}

// ============ Admin Queries ============

export function useGetAllMerchants() {
  const { actor, isFetching: actorFetching } = useActor();

  return useQuery<Array<[Principal, MerchantProfile]>>({
    queryKey: ['allMerchants'],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getAllMerchants();
    },
    enabled: !!actor && !actorFetching,
  });
}

export function useGetAllCustomers() {
  const { actor, isFetching: actorFetching } = useActor();

  return useQuery<Array<[Principal, UserProfile]>>({
    queryKey: ['allCustomers'],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getAllCustomers();
    },
    enabled: !!actor && !actorFetching,
  });
}

export function useGetCustomerOrderHistory(customerId: Principal | null) {
  const { actor, isFetching: actorFetching } = useActor();

  return useQuery<Order[]>({
    queryKey: ['customerOrderHistory', customerId?.toString()],
    queryFn: async () => {
      if (!actor || !customerId) return [];
      return actor.getCustomerOrderHistory(customerId);
    },
    enabled: !!actor && !actorFetching && !!customerId,
  });
}

export function useGetOrderStatsByTimeRange(startTime: bigint | null, endTime: bigint | null) {
  const { actor, isFetching: actorFetching } = useActor();

  return useQuery({
    queryKey: ['orderStats', startTime?.toString(), endTime?.toString()],
    queryFn: async () => {
      if (!actor || startTime === null || endTime === null) return null;
      return actor.getOrderStatsByTimeRange(startTime, endTime);
    },
    enabled: !!actor && !actorFetching && startTime !== null && endTime !== null,
  });
}

export function useGetTopSellingProducts(limit: number) {
  const { actor, isFetching: actorFetching } = useActor();

  return useQuery({
    queryKey: ['topSellingProducts', limit],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getTopSellingProducts(BigInt(limit));
    },
    enabled: !!actor && !actorFetching,
  });
}

export function useGetRecentOrders(limit: number) {
  const { actor, isFetching: actorFetching } = useActor();

  return useQuery<Order[]>({
    queryKey: ['recentOrders', limit],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getRecentOrders(BigInt(limit));
    },
    enabled: !!actor && !actorFetching,
  });
}

export function useSuspendMerchant() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (merchant: Principal) => {
      if (!actor) throw new Error('Actor not available');
      return actor.suspendMerchant(merchant);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['allMerchants'] });
      queryClient.invalidateQueries({ queryKey: ['approvedMerchants'] });
      queryClient.invalidateQueries({ queryKey: ['merchantProfile'] });
    },
  });
}

export function useUnsuspendMerchant() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (merchant: Principal) => {
      if (!actor) throw new Error('Actor not available');
      return actor.unsuspendMerchant(merchant);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['allMerchants'] });
      queryClient.invalidateQueries({ queryKey: ['approvedMerchants'] });
      queryClient.invalidateQueries({ queryKey: ['merchantProfile'] });
    },
  });
}

export function useSuspendCustomer() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (customer: Principal) => {
      if (!actor) throw new Error('Actor not available');
      return actor.suspendCustomer(customer);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['allCustomers'] });
    },
  });
}

export function useUnsuspendCustomer() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (customer: Principal) => {
      if (!actor) throw new Error('Actor not available');
      return actor.unsuspendCustomer(customer);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['allCustomers'] });
    },
  });
}

export function useUpdateMerchantProfileAsAdmin() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ merchant, profile }: { merchant: Principal; profile: MerchantProfile }) => {
      if (!actor) throw new Error('Actor not available');
      return actor.updateMerchantProfileAsAdmin(merchant, profile);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['allMerchants'] });
      queryClient.invalidateQueries({ queryKey: ['approvedMerchants'] });
      queryClient.invalidateQueries({ queryKey: ['merchantProfile'] });
    },
  });
}
