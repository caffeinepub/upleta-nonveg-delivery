import { useState, useEffect } from 'react';
import { useInternetIdentity } from '../../hooks/useInternetIdentity';
import { useGetMerchantProfile, useRegisterOrUpdateMerchantProfile } from '../../hooks/useQueries';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Textarea } from '../../components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Loader2, Store } from 'lucide-react';
import { toast } from 'sonner';
import type { MerchantProfile, MerchantApprovalStatus } from '../../backend';

export default function MerchantSettingsPage() {
  const { identity } = useInternetIdentity();
  const merchantPrincipal = identity?.getPrincipal() || null;
  const { data: existingProfile, isLoading } = useGetMerchantProfile(merchantPrincipal);
  const updateProfile = useRegisterOrUpdateMerchantProfile();

  const [shopName, setShopName] = useState('');
  const [description, setDescription] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [email, setEmail] = useState('');
  const [openTime, setOpenTime] = useState('8');
  const [closeTime, setCloseTime] = useState('20');

  useEffect(() => {
    if (existingProfile) {
      setShopName(existingProfile.shopName);
      setDescription(existingProfile.description);
      setContactPhone(existingProfile.contactPhone);
      setEmail(existingProfile.email);
      setOpenTime(existingProfile.openTime.toString());
      setCloseTime(existingProfile.closeTime.toString());
    }
  }, [existingProfile]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!shopName.trim() || !contactPhone.trim()) {
      toast.error('Please fill all required fields');
      return;
    }

    try {
      const profile: MerchantProfile = {
        shopName: shopName.trim(),
        description: description.trim(),
        contactPhone: contactPhone.trim(),
        email: email.trim(),
        openTime: BigInt(parseInt(openTime)),
        closeTime: BigInt(parseInt(closeTime)),
        status: (existingProfile?.status || 'pending') as MerchantApprovalStatus,
      };

      await updateProfile.mutateAsync(profile);
      toast.success(existingProfile ? 'Settings updated successfully' : 'Shop profile created! Awaiting admin approval.');
    } catch (error) {
      console.error('Failed to save profile:', error);
      toast.error('Failed to save settings');
    }
  };

  const hours = Array.from({ length: 24 }, (_, i) => i);

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <Header userType="merchant" />
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header userType="merchant" />

      <main className="flex-1 container mx-auto px-4 py-6 max-w-2xl">
        <div className="mb-6">
          <h1 className="text-3xl font-display font-bold mb-2">Shop Settings</h1>
          <p className="text-muted-foreground">
            Manage your shop information and timings
          </p>
        </div>

        {existingProfile?.status === 'pending' && (
          <Card className="mb-6 border-warning bg-warning/5">
            <CardContent className="pt-6">
              <div className="flex items-start gap-3">
                <div className="bg-warning/20 text-warning p-2 rounded-lg">
                  <Store className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-semibold mb-1">Pending Approval</h3>
                  <p className="text-sm text-muted-foreground">
                    Your shop profile is pending admin approval. You can manage products, but customers won't see your shop until it's approved.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {existingProfile?.status === 'rejected' && (
          <Card className="mb-6 border-destructive bg-destructive/5">
            <CardContent className="pt-6">
              <div className="flex items-start gap-3">
                <div className="bg-destructive/20 text-destructive p-2 rounded-lg">
                  <Store className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-semibold mb-1">Application Rejected</h3>
                  <p className="text-sm text-muted-foreground">
                    Your shop profile was not approved. Please contact the admin for more information or update your profile and resubmit.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Shop Information</CardTitle>
            <CardDescription>
              This information will be visible to customers
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="shopName">Shop Name *</Label>
                <Input
                  id="shopName"
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  placeholder="e.g., Fresh Meat Shop"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe your shop and products..."
                  rows={3}
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="phone">Contact Phone *</Label>
                  <Input
                    id="phone"
                    type="tel"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    placeholder="+91 9876543210"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="shop@example.com"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="openTime">Opening Time</Label>
                  <Select value={openTime} onValueChange={setOpenTime}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {hours.map((hour) => (
                        <SelectItem key={hour} value={hour.toString()}>
                          {hour === 0 ? '12:00 AM' : hour < 12 ? `${hour}:00 AM` : hour === 12 ? '12:00 PM' : `${hour - 12}:00 PM`}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="closeTime">Closing Time</Label>
                  <Select value={closeTime} onValueChange={setCloseTime}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {hours.map((hour) => (
                        <SelectItem key={hour} value={hour.toString()}>
                          {hour === 0 ? '12:00 AM' : hour < 12 ? `${hour}:00 AM` : hour === 12 ? '12:00 PM' : `${hour - 12}:00 PM`}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <Button
                type="submit"
                disabled={updateProfile.isPending}
                size="lg"
                className="w-full"
              >
                {updateProfile.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Saving...
                  </>
                ) : (
                  existingProfile ? 'Update Settings' : 'Create Shop Profile'
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </main>

      <Footer />
    </div>
  );
}
