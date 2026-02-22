import { useGetCustomerOrders } from '../../hooks/useQueries';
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
import { Loader2, Package, ShoppingBag } from 'lucide-react';

export default function OrderHistoryPage() {
  const { data: orders, isLoading } = useGetCustomerOrders();

  // Sort orders by date (newest first)
  const sortedOrders = orders
    ? [...orders].sort((a, b) => Number(b.createdTimestamp - a.createdTimestamp))
    : [];

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header userType="customer" />

      <main className="flex-1 container mx-auto px-4 py-6 max-w-4xl">
        <h1 className="text-3xl font-display font-bold mb-6">My Orders</h1>

        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : sortedOrders.length > 0 ? (
          <div className="space-y-4">
            {sortedOrders.map((order, index) => (
              <Card key={index} className="overflow-hidden">
                <CardHeader className="bg-muted/30">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <CardTitle className="text-lg">
                        Order #{index + 1}
                      </CardTitle>
                      <CardDescription className="text-sm mt-1">
                        {formatDateTime(order.createdTimestamp)}
                      </CardDescription>
                    </div>
                    <div className="flex gap-2">
                      <Badge className={getOrderStatusColor(order.status)}>
                        {getOrderStatusLabel(order.status)}
                      </Badge>
                      <Badge className={getPaymentStatusColor(order.paymentStatus)}>
                        {getPaymentStatusLabel(order.paymentStatus)}
                      </Badge>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-4 space-y-4">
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

                  <div className="grid sm:grid-cols-2 gap-4 text-sm">
                    <div>
                      <div className="text-muted-foreground mb-1">Delivery Address</div>
                      <div className="font-medium">{order.deliveryAddress}</div>
                    </div>
                    <div>
                      <div className="text-muted-foreground mb-1">Phone</div>
                      <div className="font-medium">{order.customerPhone}</div>
                    </div>
                    <div>
                      <div className="text-muted-foreground mb-1">Payment Method</div>
                      <div className="font-medium">{getPaymentMethodLabel(order.paymentMethod)}</div>
                    </div>
                    <div>
                      <div className="text-muted-foreground mb-1">Total Amount</div>
                      <div className="font-bold text-lg text-primary">
                        {formatRupees(order.totalAmount)}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="text-center py-12">
            <CardContent>
              <ShoppingBag className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
              <CardTitle className="text-xl mb-2">No Orders Yet</CardTitle>
              <CardDescription>
                When you place orders, they will appear here
              </CardDescription>
            </CardContent>
          </Card>
        )}
      </main>

      <Footer />
    </div>
  );
}
