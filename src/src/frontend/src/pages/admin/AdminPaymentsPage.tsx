import { useMemo } from 'react';
import { useGetPendingCashPayments, useGetAllOrders, useGetAllMerchants, useUpdatePaymentStatus } from '../../hooks/useQueries';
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
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../components/ui/table';
import { Loader2, CreditCard, Check } from 'lucide-react';
import { toast } from 'sonner';
import type { PaymentStatus } from '../../backend';

export default function AdminPaymentsPage() {
  const { data: pendingPayments, isLoading: pendingLoading, refetch: refetchPending } = useGetPendingCashPayments();
  const { data: allOrders, isLoading: allOrdersLoading } = useGetAllOrders();
  const { data: merchants } = useGetAllMerchants();
  const updatePaymentStatus = useUpdatePaymentStatus();

  const merchantMap = useMemo(() => {
    const map = new Map<string, string>();
    merchants?.forEach(([id, profile]) => {
      map.set(id.toString(), profile.shopName);
    });
    return map;
  }, [merchants]);

  const handleMarkAsPaid = async (orderId: string) => {
    try {
      await updatePaymentStatus.mutateAsync({ orderId, status: 'paid' as PaymentStatus });
      toast.success('Payment marked as received');
      refetchPending();
    } catch (error) {
      console.error('Failed to update payment status:', error);
      toast.error('Failed to update payment status');
    }
  };

  const sortedPayments = pendingPayments
    ? [...pendingPayments].sort((a, b) => Number(b.createdTimestamp - a.createdTimestamp))
    : [];

  const sortedAllOrders = allOrders
    ? [...allOrders].sort((a, b) => Number(b.createdTimestamp - a.createdTimestamp))
    : [];

  const totalPendingAmount = pendingPayments?.reduce((sum, order) => sum + Number(order.totalAmount), 0) || 0;
  const totalPaidAmount = allOrders?.filter((o) => o.paymentStatus === 'paid').reduce((sum, order) => sum + Number(order.totalAmount), 0) || 0;

  const getMerchantName = (merchantId: string) => {
    return merchantMap.get(merchantId) || 'Unknown Merchant';
  };

  const isLoading = pendingLoading || allOrdersLoading;

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header userType="admin" />

      <main className="flex-1 container mx-auto px-4 py-6">
        <div className="mb-6">
          <h1 className="text-3xl font-display font-bold mb-2">Payment Reconciliation</h1>
          <p className="text-muted-foreground">
            Manage and reconcile all platform payments
          </p>
        </div>

        {/* Payment Summary */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Pending Cash Payments</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-warning">{formatRupees(totalPendingAmount)}</div>
              <p className="text-sm text-muted-foreground mt-1">
                {sortedPayments.length} order{sortedPayments.length !== 1 ? 's' : ''} awaiting confirmation
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Total Paid Amount</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-success">{formatRupees(totalPaidAmount)}</div>
              <p className="text-sm text-muted-foreground mt-1">
                Across all completed transactions
              </p>
            </CardContent>
          </Card>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : (
          <Tabs defaultValue="pending" className="w-full">
            <TabsList className="grid w-full max-w-md grid-cols-2 mb-6">
              <TabsTrigger value="pending" className="relative">
                Pending Cash Payments
                {sortedPayments.length > 0 && (
                  <Badge className="ml-2 h-5 px-1.5 text-xs">{sortedPayments.length}</Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="all">All Payments</TabsTrigger>
            </TabsList>

            <TabsContent value="pending">
              {sortedPayments.length > 0 ? (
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
                            <TableHead>Amount</TableHead>
                            <TableHead>Order Status</TableHead>
                            <TableHead className="text-right">Action</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {sortedPayments.map((order, idx) => {
                            const orderId = `${order.customer.toString()}-${order.createdTimestamp}`;
                            
                            return (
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
                                    <div className="text-muted-foreground line-clamp-1 max-w-[150px]">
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
                                  <div className="font-bold text-primary text-lg">
                                    {formatRupees(order.totalAmount)}
                                  </div>
                                  <div className="text-xs text-muted-foreground">
                                    {getPaymentMethodLabel(order.paymentMethod)}
                                  </div>
                                </TableCell>
                                <TableCell>
                                  <Badge className={getOrderStatusColor(order.status)}>
                                    {getOrderStatusLabel(order.status)}
                                  </Badge>
                                </TableCell>
                                <TableCell className="text-right">
                                  <Button
                                    size="sm"
                                    onClick={() => handleMarkAsPaid(orderId)}
                                    disabled={updatePaymentStatus.isPending}
                                  >
                                    <Check className="h-4 w-4 mr-1" />
                                    Mark as Paid
                                  </Button>
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <Card className="text-center py-12">
                  <CardContent>
                    <CreditCard className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
                    <CardTitle className="text-xl mb-2">All Caught Up!</CardTitle>
                    <CardDescription>
                      No pending cash payments to reconcile at this time
                    </CardDescription>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="all">
              {sortedAllOrders.length > 0 ? (
                <Card>
                  <CardHeader>
                    <CardTitle>All Payment Records</CardTitle>
                    <CardDescription>
                      Complete payment history across all orders
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="p-0">
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Date</TableHead>
                            <TableHead>Merchant</TableHead>
                            <TableHead>Customer</TableHead>
                            <TableHead>Amount</TableHead>
                            <TableHead>Payment Method</TableHead>
                            <TableHead>Payment Status</TableHead>
                            <TableHead>Order Status</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {sortedAllOrders.map((order, idx) => (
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
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="font-bold text-primary">
                                  {formatRupees(order.totalAmount)}
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="text-sm">{getPaymentMethodLabel(order.paymentMethod)}</div>
                              </TableCell>
                              <TableCell>
                                <Badge className={getPaymentStatusColor(order.paymentStatus)}>
                                  {getPaymentStatusLabel(order.paymentStatus)}
                                </Badge>
                              </TableCell>
                              <TableCell>
                                <Badge className={getOrderStatusColor(order.status)}>
                                  {getOrderStatusLabel(order.status)}
                                </Badge>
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
                    <CreditCard className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
                    <CardTitle className="text-xl mb-2">No Payments</CardTitle>
                    <CardDescription>
                      No payment records available yet
                    </CardDescription>
                  </CardContent>
                </Card>
              )}
            </TabsContent>
          </Tabs>
        )}
      </main>

      <Footer />
    </div>
  );
}
