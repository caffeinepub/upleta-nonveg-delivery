import { useState } from 'react';
import { useGetMerchantOrders, useUpdateOrderStatus } from '../../hooks/useQueries';
import {
  formatRupees,
  formatDateTime,
  getOrderStatusLabel,
  getOrderStatusColor,
  getPaymentMethodLabel,
} from '../../utils/helpers';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { Loader2, Package, Check, X, Truck } from 'lucide-react';
import { toast } from 'sonner';
import type { Order, OrderStatus as OrderStatusType } from '../../backend';

interface OrderCardProps {
  order: Order;
  onStatusUpdate: () => void;
}

function OrderCard({ order, onStatusUpdate }: OrderCardProps) {
  const updateOrderStatus = useUpdateOrderStatus();

  const handleUpdateStatus = async (newStatus: OrderStatusType) => {
    try {
      const orderId = `${order.customer.toString()}-${order.createdTimestamp}`;
      await updateOrderStatus.mutateAsync({ orderId, status: newStatus });
      toast.success(`Order ${getOrderStatusLabel(newStatus).toLowerCase()}`);
      onStatusUpdate();
    } catch (error) {
      toast.error('Failed to update order status');
      console.error(error);
    }
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle className="text-lg">Order from {order.customerPhone}</CardTitle>
            <CardDescription className="text-sm mt-1">
              {formatDateTime(order.createdTimestamp)}
            </CardDescription>
          </div>
          <Badge className={getOrderStatusColor(order.status)}>
            {getOrderStatusLabel(order.status)}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <h4 className="font-semibold text-sm text-muted-foreground">Items</h4>
          {order.items.map((item, idx) => (
            <div key={idx} className="flex justify-between text-sm">
              <span>
                {item.productName} x {item.quantity.toString()}
              </span>
              <span className="font-medium">
                {formatRupees(Number(item.unitPrice) * Number(item.quantity))}
              </span>
            </div>
          ))}
        </div>

        <div className="h-px bg-border" />

        <div className="grid sm:grid-cols-2 gap-3 text-sm">
          <div>
            <div className="text-muted-foreground mb-1">Delivery Address</div>
            <div className="font-medium">{order.deliveryAddress}</div>
          </div>
          <div>
            <div className="text-muted-foreground mb-1">Payment</div>
            <div className="font-medium">{getPaymentMethodLabel(order.paymentMethod)}</div>
          </div>
        </div>

        <div className="flex justify-between items-center pt-2">
          <div>
            <div className="text-sm text-muted-foreground">Total Amount</div>
            <div className="text-xl font-bold text-primary">{formatRupees(order.totalAmount)}</div>
          </div>

          <div className="flex gap-2 flex-wrap justify-end">
            {order.status === 'pending' && (
              <>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleUpdateStatus('rejected' as OrderStatusType)}
                  disabled={updateOrderStatus.isPending}
                  className="gap-1"
                >
                  <X className="h-4 w-4" />
                  Reject
                </Button>
                <Button
                  size="sm"
                  onClick={() => handleUpdateStatus('accepted' as OrderStatusType)}
                  disabled={updateOrderStatus.isPending}
                  className="gap-1"
                >
                  <Check className="h-4 w-4" />
                  Accept
                </Button>
              </>
            )}
            {order.status === 'accepted' && (
              <Button
                size="sm"
                onClick={() => handleUpdateStatus('out_for_delivery' as OrderStatusType)}
                disabled={updateOrderStatus.isPending}
                className="gap-1"
              >
                <Truck className="h-4 w-4" />
                Mark Out for Delivery
              </Button>
            )}
            {order.status === 'out_for_delivery' && (
              <Button
                size="sm"
                onClick={() => handleUpdateStatus('completed' as OrderStatusType)}
                disabled={updateOrderStatus.isPending}
                className="gap-1"
              >
                <Check className="h-4 w-4" />
                Mark Completed
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function MerchantDashboard() {
  const [activeTab, setActiveTab] = useState('pending');
  const { data: orders, isLoading, refetch } = useGetMerchantOrders();

  const pendingOrders = orders?.filter((o) => o.status === 'pending') || [];
  const acceptedOrders = orders?.filter((o) => o.status === 'accepted') || [];
  const deliveryOrders = orders?.filter((o) => o.status === 'out_for_delivery') || [];
  const completedOrders = orders?.filter((o) => o.status === 'completed') || [];

  const pendingCount = pendingOrders.length;
  const acceptedCount = acceptedOrders.length;
  const deliveryCount = deliveryOrders.length;

  let displayOrders: Order[] = [];
  if (activeTab === 'pending') displayOrders = pendingOrders;
  else if (activeTab === 'accepted') displayOrders = acceptedOrders;
  else if (activeTab === 'delivery') displayOrders = deliveryOrders;
  else if (activeTab === 'completed') displayOrders = completedOrders;

  const sortedOrders = [...displayOrders].sort(
    (a, b) => Number(b.createdTimestamp - a.createdTimestamp)
  );

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header userType="merchant" />

      <main className="flex-1 container mx-auto px-4 py-6">
        <h1 className="text-3xl font-display font-bold mb-6">Orders Dashboard</h1>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="pending" className="relative">
              Pending
              {pendingCount > 0 && (
                <Badge className="ml-2 h-5 px-1.5 text-xs">{pendingCount}</Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="accepted" className="relative">
              Accepted
              {acceptedCount > 0 && (
                <Badge className="ml-2 h-5 px-1.5 text-xs">{acceptedCount}</Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="delivery" className="relative">
              Delivery
              {deliveryCount > 0 && (
                <Badge className="ml-2 h-5 px-1.5 text-xs">{deliveryCount}</Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="completed">Completed</TabsTrigger>
          </TabsList>

          {isLoading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : (
            <TabsContent value={activeTab} className="space-y-4">
              {sortedOrders.length > 0 ? (
                sortedOrders.map((order, idx) => (
                  <OrderCard key={idx} order={order} onStatusUpdate={refetch} />
                ))
              ) : (
                <Card className="text-center py-12">
                  <CardContent>
                    <Package className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
                    <CardTitle className="text-xl mb-2">No Orders</CardTitle>
                    <CardDescription>
                      {activeTab === 'pending' && 'No pending orders at the moment'}
                      {activeTab === 'accepted' && 'No accepted orders'}
                      {activeTab === 'delivery' && 'No orders out for delivery'}
                      {activeTab === 'completed' && 'No completed orders yet'}
                    </CardDescription>
                  </CardContent>
                </Card>
              )}
            </TabsContent>
          )}
        </Tabs>
      </main>

      <Footer />
    </div>
  );
}
