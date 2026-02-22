import { useGetPendingCashPayments, useUpdatePaymentStatus } from '../../hooks/useQueries';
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
  const { data: pendingPayments, isLoading, refetch } = useGetPendingCashPayments();
  const updatePaymentStatus = useUpdatePaymentStatus();

  const handleMarkAsPaid = async (orderId: string) => {
    try {
      await updatePaymentStatus.mutateAsync({ orderId, status: 'paid' as PaymentStatus });
      toast.success('Payment marked as received');
      refetch();
    } catch (error) {
      console.error('Failed to update payment status:', error);
      toast.error('Failed to update payment status');
    }
  };

  const sortedPayments = pendingPayments
    ? [...pendingPayments].sort((a, b) => Number(b.createdTimestamp - a.createdTimestamp))
    : [];

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header userType="admin" />

      <main className="flex-1 container mx-auto px-4 py-6">
        <div className="mb-6">
          <h1 className="text-3xl font-display font-bold mb-2">Payment Reconciliation</h1>
          <p className="text-muted-foreground">
            Mark cash-on-delivery payments as received
          </p>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : sortedPayments.length > 0 ? (
          <Card>
            <CardHeader>
              <CardTitle>Pending Cash Payments</CardTitle>
              <CardDescription>
                {sortedPayments.length} payment{sortedPayments.length !== 1 ? 's' : ''} awaiting confirmation
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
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
                          <TableCell className="text-sm">
                            {formatDateTime(order.createdTimestamp)}
                          </TableCell>
                          <TableCell>
                            <div className="text-sm">
                              <div className="font-medium">{order.customerPhone}</div>
                              <div className="text-muted-foreground line-clamp-1">
                                {order.deliveryAddress}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="text-sm space-y-1">
                              {order.items.map((item, i) => (
                                <div key={i}>
                                  {item.productName} x {item.quantity.toString()}
                                </div>
                              ))}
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
      </main>

      <Footer />
    </div>
  );
}
