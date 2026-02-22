import { useState, useMemo } from 'react';
import { 
  useGetAllCustomers, 
  useGetCustomerOrderHistory,
  useSuspendCustomer,
  useUnsuspendCustomer,
} from '../../hooks/useQueries';
import { formatRupees, formatDateTime, getOrderStatusColor, getOrderStatusLabel } from '../../utils/helpers';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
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
import { Loader2, Users, Eye, Ban, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';
import type { Principal } from '@icp-sdk/core/principal';

export default function AdminCustomersPage() {
  const { data: customers, isLoading } = useGetAllCustomers();
  const suspendCustomer = useSuspendCustomer();
  const unsuspendCustomer = useUnsuspendCustomer();

  const [viewingCustomer, setViewingCustomer] = useState<Principal | null>(null);
  const { data: customerOrders, isLoading: ordersLoading } = useGetCustomerOrderHistory(viewingCustomer);

  const customerStats = useMemo(() => {
    if (!customers) return new Map();

    const statsMap = new Map<string, { totalOrders: number; totalSpent: number }>();
    
    // We'll calculate stats when viewing individual customer orders
    return statsMap;
  }, [customers]);

  const handleSuspend = async (customerId: Principal, customerName: string) => {
    if (!confirm(`Are you sure you want to suspend ${customerName}? They will not be able to place new orders.`)) return;

    try {
      await suspendCustomer.mutateAsync(customerId);
      toast.success('Customer suspended successfully');
    } catch (error) {
      console.error('Failed to suspend customer:', error);
      toast.error('Failed to suspend customer');
    }
  };

  const handleUnsuspend = async (customerId: Principal, customerName: string) => {
    try {
      await unsuspendCustomer.mutateAsync(customerId);
      toast.success(`${customerName} has been unsuspended`);
    } catch (error) {
      console.error('Failed to unsuspend customer:', error);
      toast.error('Failed to unsuspend customer');
    }
  };

  const getCustomerStats = (customerId: string) => {
    // Placeholder - actual stats will be calculated from order history when viewed
    return { totalOrders: 0, totalSpent: 0 };
  };

  const calculateCustomerStats = (orders: typeof customerOrders) => {
    if (!orders) return { totalOrders: 0, totalSpent: 0 };

    const totalOrders = orders.length;
    const totalSpent = orders.reduce((sum, order) => sum + Number(order.totalAmount), 0);

    return { totalOrders, totalSpent };
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header userType="admin" />

      <main className="flex-1 container mx-auto px-4 py-6">
        <div className="mb-6">
          <h1 className="text-3xl font-display font-bold mb-2">Manage Customers</h1>
          <p className="text-muted-foreground">
            View customer details and manage accounts
          </p>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : customers && customers.length > 0 ? (
          <Card>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Customer Name</TableHead>
                      <TableHead>Principal ID</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {customers.map(([customerId, profile]) => {
                      const stats = getCustomerStats(customerId.toString());
                      
                      return (
                        <TableRow key={customerId.toString()}>
                          <TableCell>
                            <div className="font-semibold">{profile.name}</div>
                          </TableCell>
                          <TableCell>
                            <div className="font-mono text-xs max-w-[200px] truncate">
                              {customerId.toString()}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="secondary">{profile.role}</Badge>
                          </TableCell>
                          <TableCell>
                            {profile.isSuspended ? (
                              <Badge variant="destructive">Suspended</Badge>
                            ) : (
                              <Badge className="bg-success/20 text-success-foreground">Active</Badge>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex gap-2 justify-end">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setViewingCustomer(customerId)}
                              >
                                <Eye className="h-4 w-4 mr-1" />
                                View Orders
                              </Button>
                              {profile.isSuspended ? (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleUnsuspend(customerId, profile.name)}
                                  disabled={unsuspendCustomer.isPending}
                                >
                                  <CheckCircle className="h-4 w-4 mr-1" />
                                  Unsuspend
                                </Button>
                              ) : (
                                <Button
                                  size="sm"
                                  variant="destructive"
                                  onClick={() => handleSuspend(customerId, profile.name)}
                                  disabled={suspendCustomer.isPending}
                                >
                                  <Ban className="h-4 w-4 mr-1" />
                                  Suspend
                                </Button>
                              )}
                            </div>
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
              <Users className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
              <CardTitle className="text-xl mb-2">No Customers</CardTitle>
              <CardDescription>
                No customer accounts registered yet
              </CardDescription>
            </CardContent>
          </Card>
        )}
      </main>

      {/* View Customer Orders Dialog */}
      <Dialog open={!!viewingCustomer} onOpenChange={(open) => !open && setViewingCustomer(null)}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Customer Order History</DialogTitle>
            <DialogDescription>
              {viewingCustomer && customers && (
                <>
                  Customer: {customers.find(([id]) => id.toString() === viewingCustomer.toString())?.[1].name || 'Unknown'}
                </>
              )}
            </DialogDescription>
          </DialogHeader>

          {ordersLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : customerOrders && customerOrders.length > 0 ? (
            <>
              {/* Customer Stats */}
              <div className="grid grid-cols-2 gap-4 mb-4">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">
                      Total Orders
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{calculateCustomerStats(customerOrders).totalOrders}</div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">
                      Total Spent
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-primary">
                      {formatRupees(calculateCustomerStats(customerOrders).totalSpent)}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Orders Table */}
              <div className="border rounded-lg">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Items</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {customerOrders
                      .sort((a, b) => Number(b.createdTimestamp - a.createdTimestamp))
                      .map((order, idx) => (
                        <TableRow key={idx}>
                          <TableCell className="text-sm">
                            {formatDateTime(order.createdTimestamp)}
                          </TableCell>
                          <TableCell>
                            <div className="text-sm">
                              {order.items.length} item{order.items.length !== 1 ? 's' : ''}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {order.items.slice(0, 2).map((item) => item.productName).join(', ')}
                              {order.items.length > 2 && '...'}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="font-bold text-primary">
                              {formatRupees(order.totalAmount)}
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
            </>
          ) : (
            <div className="text-center py-12">
              <Users className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
              <CardTitle className="text-xl mb-2">No Orders</CardTitle>
              <CardDescription>
                This customer has not placed any orders yet
              </CardDescription>
            </div>
          )}

          <DialogFooter>
            <Button onClick={() => setViewingCustomer(null)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Footer />
    </div>
  );
}
