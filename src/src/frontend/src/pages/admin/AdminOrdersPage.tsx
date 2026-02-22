import { useState, useMemo } from 'react';
import { useGetAllOrders, useGetAllMerchants, useUpdateOrderStatus } from '../../hooks/useQueries';
import {
  formatRupees,
  formatDateTime,
  getOrderStatusLabel,
  getOrderStatusColor,
  getPaymentStatusLabel,
  getPaymentStatusColor,
  getPaymentMethodLabel,
} from '../../utils/helpers';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Label } from '../../components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../components/ui/table';
import { Loader2, Package, Eye, Edit3 } from 'lucide-react';
import { toast } from 'sonner';
import type { Order, OrderStatus } from '../../backend';

export default function AdminOrdersPage() {
  const { data: orders, isLoading } = useGetAllOrders();
  const { data: merchants } = useGetAllMerchants();
  const updateOrderStatus = useUpdateOrderStatus();

  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [merchantFilter, setMerchantFilter] = useState<string>('all');
  const [paymentMethodFilter, setPaymentMethodFilter] = useState<string>('all');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [editingOrder, setEditingOrder] = useState<{ order: Order; newStatus: OrderStatus } | null>(null);

  const merchantMap = useMemo(() => {
    const map = new Map<string, string>();
    merchants?.forEach(([id, profile]) => {
      map.set(id.toString(), profile.shopName);
    });
    return map;
  }, [merchants]);

  const filteredOrders = useMemo(() => {
    if (!orders) return [];

    return orders.filter((order) => {
      if (statusFilter !== 'all' && order.status !== statusFilter) return false;
      if (merchantFilter !== 'all' && order.merchantId.toString() !== merchantFilter) return false;
      if (paymentMethodFilter !== 'all' && order.paymentMethod !== paymentMethodFilter) return false;
      return true;
    });
  }, [orders, statusFilter, merchantFilter, paymentMethodFilter]);

  const sortedOrders = useMemo(() => {
    return [...filteredOrders].sort((a, b) => Number(b.createdTimestamp - a.createdTimestamp));
  }, [filteredOrders]);

  const handleStatusChange = async () => {
    if (!editingOrder) return;

    const orderId = `${editingOrder.order.customer.toString()}-${editingOrder.order.createdTimestamp}`;

    try {
      await updateOrderStatus.mutateAsync({ orderId, status: editingOrder.newStatus });
      toast.success('Order status updated successfully');
      setEditingOrder(null);
    } catch (error) {
      console.error('Failed to update order status:', error);
      toast.error('Failed to update order status');
    }
  };

  const getMerchantName = (merchantId: string) => {
    return merchantMap.get(merchantId) || 'Unknown Merchant';
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header userType="admin" />

      <main className="flex-1 container mx-auto px-4 py-6">
        <div className="mb-6">
          <h1 className="text-3xl font-display font-bold mb-2">All Orders</h1>
          <p className="text-muted-foreground">
            View and monitor all platform orders
          </p>
        </div>

        {/* Filters */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="text-base">Filters</CardTitle>
            <CardDescription>Filter orders by status, merchant, or payment method</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="status-filter">Order Status</Label>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger id="status-filter">
                    <SelectValue placeholder="All statuses" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="accepted">Accepted</SelectItem>
                    <SelectItem value="out_for_delivery">Out for Delivery</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="rejected">Rejected</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="merchant-filter">Merchant</Label>
                <Select value={merchantFilter} onValueChange={setMerchantFilter}>
                  <SelectTrigger id="merchant-filter">
                    <SelectValue placeholder="All merchants" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Merchants</SelectItem>
                    {merchants?.map(([id, profile]) => (
                      <SelectItem key={id.toString()} value={id.toString()}>
                        {profile.shopName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="payment-filter">Payment Method</Label>
                <Select value={paymentMethodFilter} onValueChange={setPaymentMethodFilter}>
                  <SelectTrigger id="payment-filter">
                    <SelectValue placeholder="All methods" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Methods</SelectItem>
                    <SelectItem value="cash">Cash on Delivery</SelectItem>
                    <SelectItem value="online">Online Payment</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="mt-4 flex items-center gap-4 text-sm text-muted-foreground">
              <span>Showing {sortedOrders.length} of {orders?.length || 0} orders</span>
              {(statusFilter !== 'all' || merchantFilter !== 'all' || paymentMethodFilter !== 'all') && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setStatusFilter('all');
                    setMerchantFilter('all');
                    setPaymentMethodFilter('all');
                  }}
                >
                  Clear Filters
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : sortedOrders.length > 0 ? (
          <Card>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Merchant</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>Items</TableHead>
                      <TableHead>Total</TableHead>
                      <TableHead>Payment</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sortedOrders.map((order, idx) => (
                      <TableRow key={idx}>
                        <TableCell className="text-sm whitespace-nowrap">
                          {formatDateTime(order.createdTimestamp)}
                        </TableCell>
                        <TableCell>
                          <div className="font-medium">{getMerchantName(order.merchantId.toString())}</div>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm">
                            <div className="font-medium">{order.customerPhone}</div>
                            <div className="text-muted-foreground line-clamp-1 max-w-[200px]">
                              {order.deliveryAddress}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm">
                            {order.items.length} item{order.items.length !== 1 ? 's' : ''}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="font-bold text-primary">
                            {formatRupees(order.totalAmount)}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            <div className="text-sm">{getPaymentMethodLabel(order.paymentMethod)}</div>
                            <Badge className={getPaymentStatusColor(order.paymentStatus)}>
                              {getPaymentStatusLabel(order.paymentStatus)}
                            </Badge>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge className={getOrderStatusColor(order.status)}>
                            {getOrderStatusLabel(order.status)}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex gap-2 justify-end">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => setSelectedOrder(order)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setEditingOrder({ order, newStatus: order.status })}
                            >
                              <Edit3 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card className="text-center py-12">
            <CardContent>
              <Package className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
              <CardTitle className="text-xl mb-2">No Orders</CardTitle>
              <CardDescription>
                {statusFilter !== 'all' || merchantFilter !== 'all' || paymentMethodFilter !== 'all'
                  ? 'No orders match the selected filters'
                  : 'No orders have been placed on the platform yet'}
              </CardDescription>
            </CardContent>
          </Card>
        )}
      </main>

      {/* View Order Details Dialog */}
      <Dialog open={!!selectedOrder} onOpenChange={(open) => !open && setSelectedOrder(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Order Details</DialogTitle>
            <DialogDescription>
              Complete information about this order
            </DialogDescription>
          </DialogHeader>

          {selectedOrder && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-muted-foreground">Order Date</Label>
                  <div className="font-medium">{formatDateTime(selectedOrder.createdTimestamp)}</div>
                </div>
                <div>
                  <Label className="text-muted-foreground">Last Updated</Label>
                  <div className="font-medium">{formatDateTime(selectedOrder.updatedTimestamp)}</div>
                </div>
              </div>

              <div>
                <Label className="text-muted-foreground">Merchant</Label>
                <div className="font-medium">{getMerchantName(selectedOrder.merchantId.toString())}</div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-muted-foreground">Customer Phone</Label>
                  <div className="font-medium">{selectedOrder.customerPhone}</div>
                </div>
                <div>
                  <Label className="text-muted-foreground">Customer ID</Label>
                  <div className="font-mono text-xs truncate">{selectedOrder.customer.toString()}</div>
                </div>
              </div>

              <div>
                <Label className="text-muted-foreground">Delivery Address</Label>
                <div className="font-medium">{selectedOrder.deliveryAddress}</div>
              </div>

              <div>
                <Label className="text-muted-foreground mb-2 block">Order Items</Label>
                <div className="border rounded-lg divide-y">
                  {selectedOrder.items.map((item, idx) => (
                    <div key={idx} className="p-3 flex justify-between items-center">
                      <div>
                        <div className="font-medium">{item.productName}</div>
                        <div className="text-sm text-muted-foreground">
                          Quantity: {item.quantity.toString()}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-medium">{formatRupees(item.unitPrice)}</div>
                        <div className="text-sm text-muted-foreground">per unit</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-between items-center pt-4 border-t">
                <Label className="text-lg">Total Amount</Label>
                <div className="text-2xl font-bold text-primary">{formatRupees(selectedOrder.totalAmount)}</div>
              </div>

              <div className="grid grid-cols-3 gap-4 pt-4 border-t">
                <div>
                  <Label className="text-muted-foreground">Payment Method</Label>
                  <div className="font-medium">{getPaymentMethodLabel(selectedOrder.paymentMethod)}</div>
                </div>
                <div>
                  <Label className="text-muted-foreground">Payment Status</Label>
                  <div>
                    <Badge className={getPaymentStatusColor(selectedOrder.paymentStatus)}>
                      {getPaymentStatusLabel(selectedOrder.paymentStatus)}
                    </Badge>
                  </div>
                </div>
                <div>
                  <Label className="text-muted-foreground">Order Status</Label>
                  <div>
                    <Badge className={getOrderStatusColor(selectedOrder.status)}>
                      {getOrderStatusLabel(selectedOrder.status)}
                    </Badge>
                  </div>
                </div>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button onClick={() => setSelectedOrder(null)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Change Order Status Dialog */}
      <Dialog open={!!editingOrder} onOpenChange={(open) => !open && setEditingOrder(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Change Order Status</DialogTitle>
            <DialogDescription>
              Update the status of this order. This will override the merchant's status.
            </DialogDescription>
          </DialogHeader>

          {editingOrder && (
            <div className="space-y-4 py-4">
              <div className="grid gap-2">
                <Label>Current Status</Label>
                <Badge className={getOrderStatusColor(editingOrder.order.status)}>
                  {getOrderStatusLabel(editingOrder.order.status)}
                </Badge>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="new-status">New Status</Label>
                <Select
                  value={editingOrder.newStatus}
                  onValueChange={(value) =>
                    setEditingOrder({ ...editingOrder, newStatus: value as OrderStatus })
                  }
                >
                  <SelectTrigger id="new-status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="accepted">Accepted</SelectItem>
                    <SelectItem value="out_for_delivery">Out for Delivery</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="rejected">Rejected</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingOrder(null)}>
              Cancel
            </Button>
            <Button
              onClick={handleStatusChange}
              disabled={updateOrderStatus.isPending || editingOrder?.newStatus === editingOrder?.order.status}
            >
              {updateOrderStatus.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Updating...
                </>
              ) : (
                'Update Status'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Footer />
    </div>
  );
}
