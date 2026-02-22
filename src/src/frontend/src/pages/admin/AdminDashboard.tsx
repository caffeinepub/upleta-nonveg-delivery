import { useGetAllOrders, useGetApprovedMerchants, useGetPendingCashPayments } from '../../hooks/useQueries';
import { formatRupees } from '../../utils/helpers';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../components/ui/card';
import { Link } from '@tanstack/react-router';
import { Button } from '../../components/ui/button';
import { Loader2, Store, Package, CreditCard, TrendingUp, ArrowRight } from 'lucide-react';

export default function AdminDashboard() {
  const { data: allOrders, isLoading: ordersLoading } = useGetAllOrders();
  const { data: merchants, isLoading: merchantsLoading } = useGetApprovedMerchants();
  const { data: pendingPayments, isLoading: paymentsLoading } = useGetPendingCashPayments();

  const totalMerchants = merchants?.length || 0;
  const totalOrders = allOrders?.length || 0;
  const pendingPaymentsCount = pendingPayments?.length || 0;

  const totalRevenue = allOrders?.reduce((sum, order) => {
    return sum + Number(order.totalAmount);
  }, 0) || 0;

  const completedOrders = allOrders?.filter((o) => o.status === 'completed').length || 0;
  const pendingOrders = allOrders?.filter((o) => o.status === 'pending').length || 0;

  const isLoading = ordersLoading || merchantsLoading || paymentsLoading;

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header userType="admin" />

      <main className="flex-1 container mx-auto px-4 py-6">
        <div className="mb-6">
          <h1 className="text-3xl font-display font-bold mb-2">Admin Dashboard</h1>
          <p className="text-muted-foreground">
            Overview of platform activity and metrics
          </p>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Total Merchants
                  </CardTitle>
                  <Store className="h-5 w-5 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">{totalMerchants}</div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Active on platform
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Total Orders
                  </CardTitle>
                  <Package className="h-5 w-5 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">{totalOrders}</div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {completedOrders} completed, {pendingOrders} pending
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Total Revenue
                  </CardTitle>
                  <TrendingUp className="h-5 w-5 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-primary">
                    {formatRupees(totalRevenue)}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    All-time revenue
                  </p>
                </CardContent>
              </Card>

              <Card className={pendingPaymentsCount > 0 ? 'border-warning' : ''}>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Pending Payments
                  </CardTitle>
                  <CreditCard className="h-5 w-5 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">{pendingPaymentsCount}</div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Cash payments to verify
                  </p>
                </CardContent>
              </Card>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Manage Merchants</CardTitle>
                  <CardDescription>
                    Approve or reject merchant applications
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Link to="/admin/merchants">
                    <Button className="w-full">
                      View All Merchants
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                  </Link>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>View All Orders</CardTitle>
                  <CardDescription>
                    Monitor and manage all platform orders
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Link to="/admin/orders">
                    <Button className="w-full">
                      View All Orders
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                  </Link>
                </CardContent>
              </Card>

              <Card className={pendingPaymentsCount > 0 ? 'border-warning' : ''}>
                <CardHeader>
                  <CardTitle>Payment Reconciliation</CardTitle>
                  <CardDescription>
                    Mark cash payments as received
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Link to="/admin/payments">
                    <Button className="w-full" variant={pendingPaymentsCount > 0 ? 'default' : 'outline'}>
                      {pendingPaymentsCount > 0 ? 'Review Payments' : 'View Payments'}
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                  </Link>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Browse as Customer</CardTitle>
                  <CardDescription>
                    View the platform from customer perspective
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Link to="/">
                    <Button className="w-full" variant="outline">
                      Go to Customer View
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
