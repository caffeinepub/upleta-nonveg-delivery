import { useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useCart } from '../../contexts/CartContext';
import { useInternetIdentity } from '../../hooks/useInternetIdentity';
import { useCreateOrder, useCreateCheckoutSession } from '../../hooks/useQueries';
import { formatRupees } from '../../utils/helpers';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Textarea } from '../../components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '../../components/ui/radio-group';
import { Loader2, CreditCard, Wallet } from 'lucide-react';
import { toast } from 'sonner';
import type { Order, OrderItem, PaymentMethod, PaymentStatus, OrderStatus, ShoppingItem } from '../../backend';

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { identity } = useInternetIdentity();
  const { items, getTotalAmount, clearCart } = useCart();
  const createOrder = useCreateOrder();
  const createCheckoutSession = useCreateCheckoutSession();

  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'online'>('cash');

  const totalAmount = getTotalAmount();

  if (items.length === 0) {
    navigate({ to: '/cart' });
    return null;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!deliveryAddress.trim()) {
      toast.error('Please enter delivery address');
      return;
    }

    if (!phone.trim()) {
      toast.error('Please enter phone number');
      return;
    }

    if (!identity) {
      toast.error('Please login to place order');
      return;
    }

    try {
      // Group items by merchant
      const merchantGroups = new Map<string, typeof items>();
      items.forEach((item) => {
        const merchantId = item.product.merchantId.toString();
        if (!merchantGroups.has(merchantId)) {
          merchantGroups.set(merchantId, []);
        }
        merchantGroups.get(merchantId)!.push(item);
      });

      // For online payment, create Stripe session first
      if (paymentMethod === 'online') {
        const shoppingItems: ShoppingItem[] = items.map((item) => ({
          productName: item.product.name,
          productDescription: item.product.description,
          quantity: BigInt(item.quantity),
          priceInCents: BigInt(Math.round(Number(item.product.priceInRupees) * 100)), // Convert rupees to cents (assuming 1 INR = 1 cent for simplicity)
          currency: 'INR',
        }));

        const session = await createCheckoutSession.mutateAsync(shoppingItems);
        
        // Create order with pending payment status and stripe session ID
        for (const [merchantIdStr, merchantItems] of merchantGroups) {
          const orderItems: OrderItem[] = merchantItems.map((item) => ({
            productId: item.product.id,
            productName: item.product.name,
            quantity: BigInt(item.quantity),
            unitPrice: item.product.priceInRupees,
          }));

          const merchantTotal = merchantItems.reduce((sum, item) => {
            return sum + Number(item.product.priceInRupees) * item.quantity;
          }, 0);

          const order: Order = {
            customer: identity.getPrincipal(),
            merchantId: items[0].product.merchantId, // Use the merchant from first item
            items: orderItems,
            totalAmount: BigInt(merchantTotal),
            deliveryAddress: deliveryAddress.trim(),
            customerPhone: phone.trim(),
            paymentMethod: paymentMethod as PaymentMethod,
            paymentStatus: 'pending' as PaymentStatus,
            status: 'pending' as OrderStatus,
            createdTimestamp: BigInt(Date.now() * 1_000_000),
            updatedTimestamp: BigInt(Date.now() * 1_000_000),
            stripeSessionId: session.id,
          };

          await createOrder.mutateAsync(order);
        }

        // Clear cart and redirect to Stripe
        clearCart();
        if (!session?.url) {
          throw new Error('Stripe session missing url');
        }
        window.location.href = session.url;
        return;
      }

      // For cash payment, create orders directly
      for (const [merchantIdStr, merchantItems] of merchantGroups) {
        const orderItems: OrderItem[] = merchantItems.map((item) => ({
          productId: item.product.id,
          productName: item.product.name,
          quantity: BigInt(item.quantity),
          unitPrice: item.product.priceInRupees,
        }));

        const merchantTotal = merchantItems.reduce((sum, item) => {
          return sum + Number(item.product.priceInRupees) * item.quantity;
        }, 0);

        const order: Order = {
          customer: identity.getPrincipal(),
          merchantId: merchantItems[0].product.merchantId,
          items: orderItems,
          totalAmount: BigInt(merchantTotal),
          deliveryAddress: deliveryAddress.trim(),
          customerPhone: phone.trim(),
          paymentMethod: paymentMethod as PaymentMethod,
          paymentStatus: 'pending' as PaymentStatus,
          status: 'pending' as OrderStatus,
          createdTimestamp: BigInt(Date.now() * 1_000_000),
          updatedTimestamp: BigInt(Date.now() * 1_000_000),
        };

        await createOrder.mutateAsync(order);
      }

      clearCart();
      toast.success('Order placed successfully!');
      navigate({ to: '/orders' });
    } catch (error: any) {
      console.error('Failed to place order:', error);
      toast.error(error.message || 'Failed to place order. Please try again.');
    }
  };

  const isSubmitting = createOrder.isPending || createCheckoutSession.isPending;

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header userType="customer" />

      <main className="flex-1 container mx-auto px-4 py-6 max-w-4xl">
        <h1 className="text-3xl font-display font-bold mb-6">Checkout</h1>

        <form onSubmit={handleSubmit} className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Delivery Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="address">Delivery Address *</Label>
                  <Textarea
                    id="address"
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder="Enter your complete delivery address"
                    rows={3}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone Number *</Label>
                  <Input
                    id="phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Enter your phone number"
                    required
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Payment Method</CardTitle>
                <CardDescription>Choose how you want to pay</CardDescription>
              </CardHeader>
              <CardContent>
                <RadioGroup value={paymentMethod} onValueChange={(val) => setPaymentMethod(val as 'cash' | 'online')}>
                  <div className="flex items-center space-x-3 border border-border rounded-lg p-4 cursor-pointer hover:bg-accent/50 transition-colors">
                    <RadioGroupItem value="cash" id="cash" />
                    <Label htmlFor="cash" className="flex items-center gap-3 cursor-pointer flex-1">
                      <div className="bg-success/10 text-success p-2 rounded-lg">
                        <Wallet className="h-5 w-5" />
                      </div>
                      <div>
                        <div className="font-medium">Cash on Delivery</div>
                        <div className="text-xs text-muted-foreground">
                          Pay when you receive your order
                        </div>
                      </div>
                    </Label>
                  </div>

                  <div className="flex items-center space-x-3 border border-border rounded-lg p-4 cursor-pointer hover:bg-accent/50 transition-colors">
                    <RadioGroupItem value="online" id="online" />
                    <Label htmlFor="online" className="flex items-center gap-3 cursor-pointer flex-1">
                      <div className="bg-primary/10 text-primary p-2 rounded-lg">
                        <CreditCard className="h-5 w-5" />
                      </div>
                      <div>
                        <div className="font-medium">Online Payment</div>
                        <div className="text-xs text-muted-foreground">
                          Pay securely with card via Stripe
                        </div>
                      </div>
                    </Label>
                  </div>
                </RadioGroup>
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-1">
            <Card className="sticky top-20">
              <CardHeader>
                <CardTitle>Order Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  {items.map((item) => (
                    <div key={item.product.id} className="flex justify-between text-sm">
                      <span className="text-muted-foreground">
                        {item.product.name} x {item.quantity}
                      </span>
                      <span>{formatRupees(Number(item.product.priceInRupees) * item.quantity)}</span>
                    </div>
                  ))}
                </div>
                <div className="h-px bg-border" />
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span className="font-medium">{formatRupees(totalAmount)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Delivery</span>
                  <span className="font-medium text-success">Free</span>
                </div>
                <div className="h-px bg-border" />
                <div className="flex justify-between text-lg font-bold">
                  <span>Total</span>
                  <span className="text-primary">{formatRupees(totalAmount)}</span>
                </div>
                <Button type="submit" disabled={isSubmitting} size="lg" className="w-full">
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    `Place Order (${formatRupees(totalAmount)})`
                  )}
                </Button>
              </CardContent>
            </Card>
          </div>
        </form>
      </main>

      <Footer />
    </div>
  );
}
