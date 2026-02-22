import { useState } from 'react';
import { 
  useGetAllMerchants, 
  useApproveMerchant, 
  useRejectMerchant,
  useSuspendMerchant,
  useUnsuspendMerchant,
  useUpdateMerchantProfileAsAdmin,
  useGetAllOrders,
} from '../../hooks/useQueries';
import { formatTime } from '../../utils/helpers';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Textarea } from '../../components/ui/textarea';
import { Badge } from '../../components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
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
import { Loader2, Store, Check, X, Phone, Mail, Edit, Ban, CheckCircle, TrendingUp } from 'lucide-react';
import { toast } from 'sonner';
import type { Principal } from '@icp-sdk/core/principal';
import type { MerchantProfile } from '../../backend';

export default function AdminMerchantsPage() {
  const { data: merchants, isLoading, refetch } = useGetAllMerchants();
  const { data: allOrders } = useGetAllOrders();
  const approveMerchant = useApproveMerchant();
  const rejectMerchant = useRejectMerchant();
  const suspendMerchant = useSuspendMerchant();
  const unsuspendMerchant = useUnsuspendMerchant();
  const updateMerchantProfile = useUpdateMerchantProfileAsAdmin();

  const [editingMerchant, setEditingMerchant] = useState<{ id: Principal; profile: MerchantProfile } | null>(null);
  const [editForm, setEditForm] = useState<MerchantProfile | null>(null);

  const pendingMerchants = merchants?.filter(([_, profile]) => profile.status === 'pending') || [];
  const approvedMerchants = merchants?.filter(([_, profile]) => profile.status === 'approved') || [];
  const rejectedMerchants = merchants?.filter(([_, profile]) => profile.status === 'rejected') || [];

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

  const handleSuspend = async (merchantId: Principal) => {
    if (!confirm('Are you sure you want to suspend this merchant? They will not be able to accept new orders.')) return;

    try {
      await suspendMerchant.mutateAsync(merchantId);
      toast.success('Merchant suspended');
      refetch();
    } catch (error) {
      console.error('Failed to suspend merchant:', error);
      toast.error('Failed to suspend merchant');
    }
  };

  const handleUnsuspend = async (merchantId: Principal) => {
    try {
      await unsuspendMerchant.mutateAsync(merchantId);
      toast.success('Merchant unsuspended');
      refetch();
    } catch (error) {
      console.error('Failed to unsuspend merchant:', error);
      toast.error('Failed to unsuspend merchant');
    }
  };

  const openEditDialog = (merchantId: Principal, profile: MerchantProfile) => {
    setEditingMerchant({ id: merchantId, profile });
    setEditForm({ ...profile });
  };

  const closeEditDialog = () => {
    setEditingMerchant(null);
    setEditForm(null);
  };

  const handleSaveEdit = async () => {
    if (!editingMerchant || !editForm) return;

    try {
      await updateMerchantProfile.mutateAsync({
        merchant: editingMerchant.id,
        profile: editForm,
      });
      toast.success('Merchant profile updated');
      refetch();
      closeEditDialog();
    } catch (error) {
      console.error('Failed to update merchant:', error);
      toast.error('Failed to update merchant profile');
    }
  };

  const getMerchantStats = (merchantId: Principal) => {
    if (!allOrders) return { totalOrders: 0, totalRevenue: 0 };

    const merchantOrders = allOrders.filter((order) => order.merchantId.toString() === merchantId.toString());
    const totalOrders = merchantOrders.length;
    const totalRevenue = merchantOrders.reduce((sum, order) => sum + Number(order.totalAmount), 0);

    return { totalOrders, totalRevenue };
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

  const renderMerchantsTable = (merchantsList: Array<[Principal, MerchantProfile]>, showActions: 'pending' | 'approved' | 'rejected') => {
    if (merchantsList.length === 0) {
      return (
        <Card className="text-center py-12">
          <CardContent>
            <Store className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
            <CardTitle className="text-xl mb-2">No Merchants</CardTitle>
            <CardDescription>
              No {showActions} merchants at this time
            </CardDescription>
          </CardContent>
        </Card>
      );
    }

    return (
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Shop Name</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>Timings</TableHead>
                  <TableHead>Stats</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {merchantsList.map(([merchantId, profile]) => {
                  const stats = getMerchantStats(merchantId);
                  
                  return (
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
                      <TableCell>
                        <div className="text-sm space-y-1">
                          <div>{stats.totalOrders} orders</div>
                          <div className="text-muted-foreground">₹{stats.totalRevenue.toFixed(2)}</div>
                        </div>
                      </TableCell>
                      <TableCell>{getStatusBadge(profile.status)}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex gap-2 justify-end flex-wrap">
                          {showActions === 'pending' && (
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
                          {showActions === 'approved' && (
                            <>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => openEditDialog(merchantId, profile)}
                              >
                                <Edit className="h-4 w-4 mr-1" />
                                Edit
                              </Button>
                              <Button
                                size="sm"
                                variant="destructive"
                                onClick={() => handleSuspend(merchantId)}
                                disabled={suspendMerchant.isPending}
                              >
                                <Ban className="h-4 w-4 mr-1" />
                                Suspend
                              </Button>
                            </>
                          )}
                          {showActions === 'rejected' && (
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
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header userType="admin" />

      <main className="flex-1 container mx-auto px-4 py-6">
        <div className="mb-6">
          <h1 className="text-3xl font-display font-bold mb-2">Manage Merchants</h1>
          <p className="text-muted-foreground">
            Approve, suspend, or manage merchant accounts
          </p>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : (
          <Tabs defaultValue="pending" className="w-full">
            <TabsList className="grid w-full max-w-md grid-cols-3 mb-6">
              <TabsTrigger value="pending" className="relative">
                Pending Approval
                {pendingMerchants.length > 0 && (
                  <Badge className="ml-2 h-5 px-1.5 text-xs">{pendingMerchants.length}</Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="approved">
                Approved
                {approvedMerchants.length > 0 && (
                  <Badge variant="secondary" className="ml-2 h-5 px-1.5 text-xs">{approvedMerchants.length}</Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="rejected">
                Rejected
                {rejectedMerchants.length > 0 && (
                  <Badge variant="secondary" className="ml-2 h-5 px-1.5 text-xs">{rejectedMerchants.length}</Badge>
                )}
              </TabsTrigger>
            </TabsList>

            <TabsContent value="pending">
              {renderMerchantsTable(pendingMerchants, 'pending')}
            </TabsContent>

            <TabsContent value="approved">
              {renderMerchantsTable(approvedMerchants, 'approved')}
            </TabsContent>

            <TabsContent value="rejected">
              {renderMerchantsTable(rejectedMerchants, 'rejected')}
            </TabsContent>
          </Tabs>
        )}
      </main>

      {/* Edit Merchant Dialog */}
      <Dialog open={!!editingMerchant} onOpenChange={(open) => !open && closeEditDialog()}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit Merchant Profile</DialogTitle>
            <DialogDescription>
              Update merchant information. Changes will be reflected immediately.
            </DialogDescription>
          </DialogHeader>

          {editForm && (
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="edit-shopName">Shop Name</Label>
                <Input
                  id="edit-shopName"
                  value={editForm.shopName}
                  onChange={(e) => setEditForm({ ...editForm, shopName: e.target.value })}
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="edit-description">Description</Label>
                <Textarea
                  id="edit-description"
                  value={editForm.description}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                  rows={3}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="edit-contactPhone">Contact Phone</Label>
                  <Input
                    id="edit-contactPhone"
                    value={editForm.contactPhone}
                    onChange={(e) => setEditForm({ ...editForm, contactPhone: e.target.value })}
                  />
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="edit-email">Email</Label>
                  <Input
                    id="edit-email"
                    type="email"
                    value={editForm.email}
                    onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="edit-openTime">Opening Time (Hour 0-23)</Label>
                  <Input
                    id="edit-openTime"
                    type="number"
                    min="0"
                    max="23"
                    value={Number(editForm.openTime)}
                    onChange={(e) => setEditForm({ ...editForm, openTime: BigInt(e.target.value) })}
                  />
                  <p className="text-xs text-muted-foreground">{formatTime(editForm.openTime)}</p>
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="edit-closeTime">Closing Time (Hour 0-23)</Label>
                  <Input
                    id="edit-closeTime"
                    type="number"
                    min="0"
                    max="23"
                    value={Number(editForm.closeTime)}
                    onChange={(e) => setEditForm({ ...editForm, closeTime: BigInt(e.target.value) })}
                  />
                  <p className="text-xs text-muted-foreground">{formatTime(editForm.closeTime)}</p>
                </div>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={closeEditDialog}>
              Cancel
            </Button>
            <Button onClick={handleSaveEdit} disabled={updateMerchantProfile.isPending}>
              {updateMerchantProfile.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                'Save Changes'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Footer />
    </div>
  );
}
