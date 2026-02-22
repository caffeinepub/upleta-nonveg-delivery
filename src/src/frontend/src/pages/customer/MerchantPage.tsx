import { useState } from 'react';
import { useParams, Link } from '@tanstack/react-router';
import { Principal } from '@icp-sdk/core/principal';
import { useGetMerchantProfile, useGetProductsByMerchant } from '../../hooks/useQueries';
import { useCart } from '../../contexts/CartContext';
import { useProductImage, formatRupees, formatTime, PRODUCT_CATEGORIES } from '../../utils/helpers';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { Loader2, Clock, MapPin, Plus, ShoppingCart, ArrowLeft, Package } from 'lucide-react';
import { toast } from 'sonner';
import type { Product } from '../../backend';

function ProductCard({ product }: { product: Product }) {
  const imageUrl = useProductImage(product.imageBlobId);
  const { addItem } = useCart();

  const handleAddToCart = () => {
    addItem(product, 1);
    toast.success(`${product.name} added to cart`);
  };

  return (
    <Card className="overflow-hidden group hover:shadow-lg transition-all duration-200">
      <div className="aspect-square bg-muted relative overflow-hidden">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={product.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Package className="h-16 w-16 text-muted-foreground" />
          </div>
        )}
        {!product.available && (
          <div className="absolute inset-0 bg-background/80 flex items-center justify-center">
            <Badge variant="destructive">Out of Stock</Badge>
          </div>
        )}
      </div>
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-2">
          <CardTitle className="text-lg font-semibold line-clamp-1">
            {product.name}
          </CardTitle>
          <Badge variant="secondary" className="shrink-0">
            {product.category}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <CardDescription className="line-clamp-2 min-h-[2.5rem]">
          {product.description}
        </CardDescription>

        <div className="flex items-center justify-between">
          <div>
            <div className="text-2xl font-bold text-primary">
              {formatRupees(product.priceInRupees)}
            </div>
            <div className="text-xs text-muted-foreground">per {product.unit}</div>
          </div>
          <Button
            onClick={handleAddToCart}
            disabled={!product.available}
            size="sm"
            className="gap-1.5"
          >
            <Plus className="h-4 w-4" />
            Add
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export default function MerchantPage() {
  const { merchantId } = useParams({ from: '/merchant/$merchantId' });
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const merchantPrincipal = merchantId ? Principal.fromText(merchantId) : null;
  const { data: merchantProfile, isLoading: profileLoading } = useGetMerchantProfile(merchantPrincipal);
  const { data: products, isLoading: productsLoading } = useGetProductsByMerchant(merchantPrincipal);

  const filteredProducts = selectedCategory === 'all'
    ? products
    : products?.filter((p) => p.category === selectedCategory);

  const availableCategories = products
    ? Array.from(new Set(products.map((p) => p.category)))
    : [];

  if (profileLoading) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <Header userType="customer" />
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
        <Footer />
      </div>
    );
  }

  if (!merchantProfile) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <Header userType="customer" />
        <div className="flex-1 container mx-auto px-4 py-8">
          <Card className="text-center py-12">
            <CardContent>
              <CardTitle className="text-xl mb-2">Merchant Not Found</CardTitle>
              <CardDescription>
                This merchant profile could not be found.
              </CardDescription>
              <Link to="/">
                <Button className="mt-4">
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Back to Home
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header userType="customer" />

      <main className="flex-1 container mx-auto px-4 py-6">
        <Link to="/">
          <Button variant="ghost" size="sm" className="mb-4 -ml-2">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Merchants
          </Button>
        </Link>

        <Card className="mb-6">
          <CardHeader>
            <div className="flex items-start gap-4">
              <div className="bg-primary/10 text-primary p-4 rounded-xl">
                <ShoppingCart className="h-8 w-8" />
              </div>
              <div className="flex-1">
                <CardTitle className="text-3xl font-display mb-2">
                  {merchantProfile.shopName}
                </CardTitle>
                <CardDescription className="text-base">
                  {merchantProfile.description}
                </CardDescription>
                <div className="flex flex-wrap gap-4 mt-4 text-sm text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-primary" />
                    <span>
                      {formatTime(merchantProfile.openTime)} - {formatTime(merchantProfile.closeTime)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-primary" />
                    <span>Upleta</span>
                  </div>
                </div>
              </div>
            </div>
          </CardHeader>
        </Card>

        <Tabs value={selectedCategory} onValueChange={setSelectedCategory} className="mb-6">
          <TabsList className="w-full justify-start overflow-x-auto">
            <TabsTrigger value="all">All Products</TabsTrigger>
            {availableCategories.map((category) => (
              <TabsTrigger key={category} value={category}>
                {category}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        {productsLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : filteredProducts && filteredProducts.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <Card className="text-center py-12">
            <CardContent>
              <Package className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
              <CardTitle className="text-xl mb-2">No Products Available</CardTitle>
              <CardDescription>
                {selectedCategory === 'all'
                  ? 'This merchant has not added any products yet.'
                  : `No ${selectedCategory} products available at the moment.`}
              </CardDescription>
            </CardContent>
          </Card>
        )}
      </main>

      <Footer />
    </div>
  );
}
