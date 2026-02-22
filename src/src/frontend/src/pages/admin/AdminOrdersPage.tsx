import { useGetAllOrders } from '../../hooks/useQueries';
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../components/ui/table';
import { Loader2, Package } from 'lucide-react';

export default function AdminOrdersPage() {
  const { data: orders, isLoading } = useGetAllOrders();

  const sortedOrders = orders
    ? [...orders].sort((a, b) => Number(b.createdTimestamp - a.createdTimestamp))
    : [];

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
                      <TableHead>Customer</TableHead>
                      <TableHead>Items</TableHead>
                      <TableHead>Total</TableHead>
                      <TableHead>Payment</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sortedOrders.map((order, idx) => (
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
                No orders have been placed on the platform yet
              </CardDescription>
            </CardContent>
          </Card>
        )}
      </main>

      <Footer />
    </div>
  );
}
