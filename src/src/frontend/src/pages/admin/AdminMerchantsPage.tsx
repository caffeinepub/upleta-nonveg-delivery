import { useGetApprovedMerchants, useApproveMerchant, useRejectMerchant } from '../../hooks/useQueries';
import { formatTime } from '../../utils/helpers';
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
import { Loader2, Store, Check, X, Phone, Mail } from 'lucide-react';
import { toast } from 'sonner';
import type { Principal } from '@icp-sdk/core/principal';

export default function AdminMerchantsPage() {
  const { data: merchants, isLoading, refetch } = useGetApprovedMerchants();
  const approveMerchant = useApproveMerchant();
  const rejectMerchant = useRejectMerchant();

  const handleApprove = async (merchantId: Principal) => {
    try {
      await approveMerchant.mutateAsync(merchantId);
      toast.success('Merchant approved successfully');
      refetch();
    } catch (error) {
      console.error('Failed to approve merchant:', error);
      toast.error('Failed to approve merchant');
    }
  };

  const handleReject = async (merchantId: Principal) => {
    if (!confirm('Are you sure you want to reject this merchant?')) return;

    try {
      await rejectMerchant.mutateAsync(merchantId);
      toast.success('Merchant rejected');
      refetch();
    } catch (error) {
      console.error('Failed to reject merchant:', error);
      toast.error('Failed to reject merchant');
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'approved':
        return <Badge className="bg-success/20 text-success-foreground">Approved</Badge>;
      case 'pending':
        return <Badge className="bg-warning/20 text-warning-foreground">Pending</Badge>;
      case 'rejected':
        return <Badge variant="destructive">Rejected</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header userType="admin" />

      <main className="flex-1 container mx-auto px-4 py-6">
        <div className="mb-6">
          <h1 className="text-3xl font-display font-bold mb-2">Manage Merchants</h1>
          <p className="text-muted-foreground">
            Approve or reject merchant applications
          </p>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : merchants && merchants.length > 0 ? (
          <Card>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Shop Name</TableHead>
                      <TableHead>Contact</TableHead>
                      <TableHead>Timings</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {merchants.map(([merchantId, profile]) => (
                      <TableRow key={merchantId.toString()}>
                        <TableCell>
                          <div>
                            <div className="font-semibold">{profile.shopName}</div>
                            {profile.description && (
                              <div className="text-sm text-muted-foreground line-clamp-1">
                                {profile.description}
                              </div>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1 text-sm">
                            <div className="flex items-center gap-2">
                              <Phone className="h-3 w-3 text-muted-foreground" />
                              {profile.contactPhone}
                            </div>
                            {profile.email && (
                              <div className="flex items-center gap-2">
                                <Mail className="h-3 w-3 text-muted-foreground" />
                                {profile.email}
                              </div>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm">
                            {formatTime(profile.openTime)} - {formatTime(profile.closeTime)}
                          </div>
                        </TableCell>
                        <TableCell>{getStatusBadge(profile.status)}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex gap-2 justify-end">
                            {profile.status === 'pending' && (
                              <>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleReject(merchantId)}
                                  disabled={rejectMerchant.isPending || approveMerchant.isPending}
                                >
                                  <X className="h-4 w-4 mr-1" />
                                  Reject
                                </Button>
                                <Button
                                  size="sm"
                                  onClick={() => handleApprove(merchantId)}
                                  disabled={approveMerchant.isPending || rejectMerchant.isPending}
                                >
                                  <Check className="h-4 w-4 mr-1" />
                                  Approve
                                </Button>
                              </>
                            )}
                            {profile.status === 'rejected' && (
                              <Button
                                size="sm"
                                onClick={() => handleApprove(merchantId)}
                                disabled={approveMerchant.isPending}
                              >
                                <Check className="h-4 w-4 mr-1" />
                                Approve
                              </Button>
                            )}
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
              <Store className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
              <CardTitle className="text-xl mb-2">No Merchants</CardTitle>
              <CardDescription>
                No merchant applications to review at this time
              </CardDescription>
            </CardContent>
          </Card>
        )}
      </main>

      <Footer />
    </div>
  );
}
