import { Link, useNavigate } from '@tanstack/react-router';
import { useCart } from '../../contexts/CartContext';
import { useProductImage, formatRupees } from '../../utils/helpers';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { ArrowLeft, Minus, Plus, Trash2, ShoppingCart, Package } from 'lucide-react';

function CartItemRow({ item }: { item: any }) {
  const { updateQuantity, removeItem } = useCart();
  const imageUrl = useProductImage(item.product.imageBlobId);

  return (
    <div className="flex gap-4 py-4 border-b border-border last:border-0">
      <div className="w-20 h-20 bg-muted rounded-lg overflow-hidden shrink-0">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={item.product.name}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Package className="h-8 w-8 text-muted-foreground" />
          </div>
        )}
      </div>

      <div className="flex-1 min-w-0">
        <h3 className="font-semibold text-foreground truncate">
          {item.product.name}
        </h3>
        <p className="text-sm text-muted-foreground">
          {formatRupees(item.product.priceInRupees)} per {item.product.unit}
        </p>
        <div className="flex items-center gap-2 mt-2">
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8"
            onClick={() => updateQuantity(item.product.id, item.quantity - 1)}
          >
            <Minus className="h-3 w-3" />
          </Button>
          <Input
            type="number"
            value={item.quantity}
            onChange={(e) => {
              const val = parseInt(e.target.value) || 1;
              updateQuantity(item.product.id, val);
            }}
            className="w-16 h-8 text-center"
            min="1"
          />
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8"
            onClick={() => updateQuantity(item.product.id, item.quantity + 1)}
          >
            <Plus className="h-3 w-3" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 ml-auto text-destructive hover:text-destructive"
            onClick={() => removeItem(item.product.id)}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="text-right shrink-0">
        <div className="font-bold text-lg text-primary">
          {formatRupees(Number(item.product.priceInRupees) * item.quantity)}
        </div>
      </div>
    </div>
  );
}

export default function CartPage() {
  const { items, getTotalAmount, clearCart } = useCart();
  const navigate = useNavigate();

  const totalAmount = getTotalAmount();

  const handleCheckout = () => {
    navigate({ to: '/checkout' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header userType="customer" />

      <main className="flex-1 container mx-auto px-4 py-6 max-w-4xl">
        <Link to="/">
          <Button variant="ghost" size="sm" className="mb-4 -ml-2">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Continue Shopping
          </Button>
        </Link>

        <h1 className="text-3xl font-display font-bold mb-6">Your Cart</h1>

        {items.length === 0 ? (
          <Card className="text-center py-12">
            <CardContent>
              <ShoppingCart className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
              <CardTitle className="text-xl mb-2">Your cart is empty</CardTitle>
              <p className="text-muted-foreground mb-4">
                Add some delicious products to get started
              </p>
              <Link to="/">
                <Button>Browse Products</Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle>Items ({items.length})</CardTitle>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={clearCart}
                    className="text-destructive hover:text-destructive"
                  >
                    Clear Cart
                  </Button>
                </CardHeader>
                <CardContent>
                  {items.map((item) => (
                    <CartItemRow key={item.product.id} item={item} />
                  ))}
                </CardContent>
              </Card>
            </div>

            <div className="lg:col-span-1">
              <Card className="sticky top-20">
                <CardHeader>
                  <CardTitle>Order Summary</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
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
                  <Button
                    onClick={handleCheckout}
                    size="lg"
                    className="w-full"
                  >
                    Proceed to Checkout
                  </Button>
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
