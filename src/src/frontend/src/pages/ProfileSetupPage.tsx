import { useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useSaveCallerUserProfile } from '../hooks/useQueries';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { RadioGroup, RadioGroupItem } from '../components/ui/radio-group';
import { Loader2, User, Store } from 'lucide-react';
import { toast } from 'sonner';

export default function ProfileSetupPage() {
  const [name, setName] = useState('');
  const [role, setRole] = useState<'customer' | 'merchant'>('customer');
  const navigate = useNavigate();
  const saveProfile = useSaveCallerUserProfile();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      toast.error('Please enter your name');
      return;
    }

    try {
      await saveProfile.mutateAsync({
        name: name.trim(),
        role,
      });
      toast.success('Profile created successfully');
      
      // Navigate based on role
      if (role === 'merchant') {
        navigate({ to: '/settings' });
      } else {
        navigate({ to: '/' });
      }
    } catch (error) {
      console.error('Failed to save profile:', error);
      toast.error('Failed to create profile. Please try again.');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-accent/5 to-primary/10 p-4">
      <Card className="w-full max-w-md shadow-lg">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-display font-bold">
            Complete Your Profile
          </CardTitle>
          <CardDescription>
            Tell us about yourself to get started
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="name">Your Name *</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your full name"
                disabled={saveProfile.isPending}
                className="h-11"
              />
            </div>

            <div className="space-y-3">
              <Label>I am a *</Label>
              <RadioGroup
                value={role}
                onValueChange={(value) => setRole(value as 'customer' | 'merchant')}
                disabled={saveProfile.isPending}
              >
                <div className="flex items-center space-x-3 border border-border rounded-lg p-4 cursor-pointer hover:bg-accent/50 transition-colors">
                  <RadioGroupItem value="customer" id="customer" />
                  <Label
                    htmlFor="customer"
                    className="flex items-center gap-3 cursor-pointer flex-1"
                  >
                    <div className="bg-primary/10 text-primary p-2 rounded-lg">
                      <User className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="font-medium">Customer</div>
                      <div className="text-xs text-muted-foreground">
                        Browse and order products
                      </div>
                    </div>
                  </Label>
                </div>

                <div className="flex items-center space-x-3 border border-border rounded-lg p-4 cursor-pointer hover:bg-accent/50 transition-colors">
                  <RadioGroupItem value="merchant" id="merchant" />
                  <Label
                    htmlFor="merchant"
                    className="flex items-center gap-3 cursor-pointer flex-1"
                  >
                    <div className="bg-secondary/20 text-secondary p-2 rounded-lg">
                      <Store className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="font-medium">Merchant</div>
                      <div className="text-xs text-muted-foreground">
                        Sell products and manage orders
                      </div>
                    </div>
                  </Label>
                </div>
              </RadioGroup>
            </div>

            <Button
              type="submit"
              disabled={saveProfile.isPending}
              size="lg"
              className="w-full text-base h-12"
            >
              {saveProfile.isPending ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Creating Profile...
                </>
              ) : (
                'Continue'
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
