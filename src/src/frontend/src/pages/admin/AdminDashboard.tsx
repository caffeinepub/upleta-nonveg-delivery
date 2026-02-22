import { useState } from 'react';
import { 
  useGetAllOrders, 
  useGetAllMerchants, 
  useGetPendingCashPayments,
  useGetOrderStatsByTimeRange,
  useGetTopSellingProducts,
  useGetRecentOrders,
} from '../../hooks/useQueries';
import { formatRupees, formatDateTime, getOrderStatusColor, getOrderStatusLabel } from '../../utils/helpers';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../components/ui/card';
import { Link } from '@tanstack/react-router';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { ToggleGroup, ToggleGroupItem } from '../../components/ui/toggle-group';
import { Loader2, Store, Package, CreditCard, TrendingUp, ArrowRight, Users, TrendingDown } from 'lucide-react';

type TimeRange = 'today' | 'week' | 'month' | 'all';

function getTimeRangeTimestamps(range: TimeRange): { startTime: bigint; endTime: bigint } | null {
  if (range === 'all') return null;
  
  const now = Date.now();
  const endTime = BigInt(now * 1_000_000); // Convert to nanoseconds
  
  let startMs: number;
  const nowDate = new Date(now);
  
  if (range === 'today') {
    const startOfDay = new Date(nowDate.getFullYear(), nowDate.getMonth(), nowDate.getDate());
    startMs = startOfDay.getTime();
  } else if (range === 'week') {
    startMs = now - 7 * 24 * 60 * 60 * 1000;
  } else { // month
    startMs = now - 30 * 24 * 60 * 60 * 1000;
  }
  
  const startTime = BigInt(startMs * 1_000_000);
  return { startTime, endTime };
}

export default function AdminDashboard() {
  const [timeRange, setTimeRange] = useState<TimeRange>('all');
  
  const { data: allOrders, isLoading: ordersLoading } = useGetAllOrders();
  const { data: merchants, isLoading: merchantsLoading } = useGetAllMerchants();
  const { data: pendingPayments, isLoading: paymentsLoading } = useGetPendingCashPayments();
  const { data: topProducts, isLoading: topProductsLoading } = useGetTopSellingProducts(5);
  const { data: recentOrders, isLoading: recentOrdersLoading } = useGetRecentOrders(10);

  const timeRangeTimestamps = getTimeRangeTimestamps(timeRange);
  const { data: orderStats } = useGetOrderStatsByTimeRange(
    timeRangeTimestamps?.startTime ?? null,
    timeRangeTimestamps?.endTime ?? null
  );

  // Calculate metrics based on time range
  const filteredOrders = timeRange === 'all' ? allOrders : allOrders?.filter((order) => {
    if (!timeRangeTimestamps) return true;
    return order.createdTimestamp >= timeRangeTimestamps.startTime && 
           order.createdTimestamp <= timeRangeTimestamps.endTime;
  });

  const totalMerchants = merchants?.length || 0;
  const approvedMerchants = merchants?.filter((m) => m[1].status === 'approved').length || 0;
  const pendingMerchantCount = merchants?.filter((m) => m[1].status === 'pending').length || 0;
  
  const totalOrders = orderStats ? Number(orderStats.totalCount) : (filteredOrders?.length || 0);
  const completedOrders = orderStats ? Number(orderStats.completedCount) : (filteredOrders?.filter((o) => o.status === 'completed').length || 0);
  const pendingOrders = orderStats ? Number(orderStats.pendingCount) : (filteredOrders?.filter((o) => o.status === 'pending').length || 0);
  const totalRevenue = orderStats ? Number(orderStats.totalRevenue) : (filteredOrders?.reduce((sum, order) => sum + Number(order.totalAmount), 0) || 0);
  
  const pendingPaymentsCount = pendingPayments?.length || 0;
  const pendingPaymentsAmount = pendingPayments?.reduce((sum, order) => sum + Number(order.totalAmount), 0) || 0;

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
            {/* Time Range Filter */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Time Range</CardTitle>
                <CardDescription>Filter metrics by time period</CardDescription>
              </CardHeader>
              <CardContent>
                <ToggleGroup type="single" value={timeRange} onValueChange={(value) => value && setTimeRange(value as TimeRange)}>
                  <ToggleGroupItem value="today" aria-label="Today">
                    Today
                  </ToggleGroupItem>
                  <ToggleGroupItem value="week" aria-label="This Week">
                    This Week
                  </ToggleGroupItem>
                  <ToggleGroupItem value="month" aria-label="This Month">
                    This Month
                  </ToggleGroupItem>
                  <ToggleGroupItem value="all" aria-label="All Time">
                    All Time
                  </ToggleGroupItem>
                </ToggleGroup>
              </CardContent>
            </Card>

            {/* Metrics Cards */}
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
                    {approvedMerchants} approved{pendingMerchantCount > 0 ? `, ${pendingMerchantCount} pending` : ''}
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
                    {timeRange === 'all' ? 'All-time' : timeRange === 'today' ? 'Today' : timeRange === 'week' ? 'This week' : 'This month'} revenue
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
                    {formatRupees(pendingPaymentsAmount)} to verify
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Top Selling Products */}
            <Card>
              <CardHeader>
                <CardTitle>Top Selling Products</CardTitle>
                <CardDescription>Best performing products across all merchants</CardDescription>
              </CardHeader>
              <CardContent>
                {topProductsLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin text-primary" />
                  </div>
                ) : topProducts && topProducts.length > 0 ? (
                  <div className="space-y-3">
                    {topProducts.map((product, idx) => (
                      <div key={product.productId} className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                        <div className="flex items-center gap-3">
                          <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-primary font-bold text-sm">
                            #{idx + 1}
                          </div>
                          <div>
                            <div className="font-semibold">{product.productName}</div>
                            <div className="text-sm text-muted-foreground">
                              {product.totalQuantity.toString()} units sold
                            </div>
                          </div>
                        </div>
                        <TrendingUp className="h-5 w-5 text-success" />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <TrendingDown className="h-12 w-12 mx-auto mb-2 opacity-50" />
                    <p>No sales data available yet</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Recent Orders */}
            <Card>
              <CardHeader>
                <CardTitle>Recent Orders</CardTitle>
                <CardDescription>Latest 10 orders from all merchants</CardDescription>
              </CardHeader>
              <CardContent>
                {recentOrdersLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin text-primary" />
                  </div>
                ) : recentOrders && recentOrders.length > 0 ? (
                  <div className="space-y-3">
                    {recentOrders.map((order, idx) => (
                      <div key={idx} className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <Badge className={getOrderStatusColor(order.status)}>
                              {getOrderStatusLabel(order.status)}
                            </Badge>
                            <span className="text-sm text-muted-foreground truncate">
                              {order.customerPhone}
                            </span>
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {formatDateTime(order.createdTimestamp)}
                          </div>
                        </div>
                        <div className="text-right ml-4">
                          <div className="font-bold text-primary">{formatRupees(order.totalAmount)}</div>
                          <div className="text-xs text-muted-foreground">
                            {order.items.length} item{order.items.length !== 1 ? 's' : ''}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <Package className="h-12 w-12 mx-auto mb-2 opacity-50" />
                    <p>No orders yet</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Quick Actions */}
            <div className="grid md:grid-cols-2 gap-6">
              <Card className={pendingMerchantCount > 0 ? 'border-warning' : ''}>
                <CardHeader>
                  <CardTitle>Manage Merchants</CardTitle>
                  <CardDescription>
                    {pendingMerchantCount > 0 
                      ? `${pendingMerchantCount} pending approval${pendingMerchantCount !== 1 ? 's' : ''}`
                      : 'Approve or manage merchant applications'}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Link to="/admin/merchants">
                    <Button className="w-full" variant={pendingMerchantCount > 0 ? 'default' : 'outline'}>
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
                    <Button className="w-full" variant="outline">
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
                    {pendingPaymentsCount > 0 
                      ? `${pendingPaymentsCount} cash payment${pendingPaymentsCount !== 1 ? 's' : ''} pending`
                      : 'All payments reconciled'}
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
                  <CardTitle>Manage Customers</CardTitle>
                  <CardDescription>
                    View customer details and manage accounts
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Link to="/admin/customers">
                    <Button className="w-full" variant="outline">
                      View All Customers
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
