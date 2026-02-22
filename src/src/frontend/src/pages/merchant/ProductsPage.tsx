import { useState } from 'react';
import { useInternetIdentity } from '../../hooks/useInternetIdentity';
import {
  useGetProductsByMerchant,
  useCreateProduct,
  useUpdateProduct,
  useDeleteProduct,
} from '../../hooks/useQueries';
import { useProductImage, formatRupees, PRODUCT_CATEGORIES } from '../../utils/helpers';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Textarea } from '../../components/ui/textarea';
import { Switch } from '../../components/ui/switch';
import { Badge } from '../../components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from '../../components/ui/dialog';
import { Loader2, Plus, Package, Edit, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { ExternalBlob, type Product } from '../../backend';

interface ProductFormProps {
  product?: Product;
  onSave: (product: Product) => void;
  onCancel: () => void;
  isSubmitting: boolean;
}

function ProductForm({ product, onSave, onCancel, isSubmitting }: ProductFormProps) {
  const { identity } = useInternetIdentity();
  const [name, setName] = useState(product?.name || '');
  const [price, setPrice] = useState(product ? Number(product.priceInRupees).toString() : '');
  const [description, setDescription] = useState(product?.description || '');
  const [category, setCategory] = useState(product?.category || PRODUCT_CATEGORIES[0]);
  const [unit, setUnit] = useState(product?.unit || 'kg');
  const [available, setAvailable] = useState(product?.available ?? true);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!identity) {
      toast.error('Please login to continue');
      return;
    }

    if (!name.trim() || !price || !category || !unit) {
      toast.error('Please fill all required fields');
      return;
    }

    try {
      let imageBlobId = product?.imageBlobId;

      if (imageFile) {
        const arrayBuffer = await imageFile.arrayBuffer();
        const uint8Array = new Uint8Array(arrayBuffer);
        imageBlobId = ExternalBlob.fromBytes(uint8Array).withUploadProgress((percentage) => {
          setUploadProgress(percentage);
        });
      }

      const productData: Product = {
        id: product?.id || crypto.randomUUID(),
        name: name.trim(),
        priceInRupees: BigInt(Math.round(parseFloat(price) * 100)) / BigInt(100),
        description: description.trim(),
        category,
        unit,
        available,
        merchantId: identity.getPrincipal(),
        imageBlobId,
      };

      await onSave(productData);
      setUploadProgress(0);
    } catch (error) {
      console.error('Failed to save product:', error);
      toast.error('Failed to save product');
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {uploadProgress > 0 && uploadProgress < 100 && (
        <div className="bg-primary/10 rounded-lg p-3">
          <div className="flex items-center justify-between text-sm mb-2">
            <span>Uploading image...</span>
            <span className="font-medium">{uploadProgress}%</span>
          </div>
          <div className="w-full bg-muted rounded-full h-2">
            <div
              className="bg-primary h-2 rounded-full transition-all duration-300"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="name">Product Name *</Label>
        <Input
          id="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g., Fresh Chicken Breast"
          required
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="price">Price (₹) *</Label>
          <Input
            id="price"
            type="number"
            step="0.01"
            min="0"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="0.00"
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="unit">Unit *</Label>
          <Input
            id="unit"
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            placeholder="kg, piece, etc."
            required
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="category">Category *</Label>
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {PRODUCT_CATEGORIES.map((cat) => (
              <SelectItem key={cat} value={cat}>
                {cat}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Describe your product..."
          rows={3}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="image">Product Image</Label>
        <Input
          id="image"
          type="file"
          accept="image/*"
          onChange={(e) => setImageFile(e.target.files?.[0] || null)}
        />
      </div>

      <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
        <div>
          <Label htmlFor="available" className="cursor-pointer font-medium">
            Available for sale
          </Label>
          <p className="text-sm text-muted-foreground">
            Customers can add this to cart
          </p>
        </div>
        <Switch
          id="available"
          checked={available}
          onCheckedChange={setAvailable}
        />
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Saving...
            </>
          ) : (
            'Save Product'
          )}
        </Button>
      </DialogFooter>
    </form>
  );
}

function ProductCard({ product, onEdit, onDelete }: { product: Product; onEdit: () => void; onDelete: () => void }) {
  const imageUrl = useProductImage(product.imageBlobId);

  return (
    <Card>
      <div className="aspect-square bg-muted relative overflow-hidden">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={product.name}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Package className="h-16 w-16 text-muted-foreground" />
          </div>
        )}
        {!product.available && (
          <div className="absolute inset-0 bg-background/80 flex items-center justify-center">
            <Badge variant="destructive">Unavailable</Badge>
          </div>
        )}
        <div className="absolute top-2 right-2 flex gap-1">
          <Button size="icon" variant="secondary" className="h-8 w-8" onClick={onEdit}>
            <Edit className="h-4 w-4" />
          </Button>
          <Button size="icon" variant="destructive" className="h-8 w-8" onClick={onDelete}>
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>
      <CardHeader className="pb-2">
        <CardTitle className="text-lg flex items-start justify-between gap-2">
          <span className="line-clamp-1">{product.name}</span>
          <Badge variant="secondary">{product.category}</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <CardDescription className="line-clamp-2 min-h-[2.5rem] mb-2">
          {product.description || 'No description'}
        </CardDescription>
        <div className="flex items-center justify-between">
          <div>
            <div className="text-2xl font-bold text-primary">
              {formatRupees(product.priceInRupees)}
            </div>
            <div className="text-xs text-muted-foreground">per {product.unit}</div>
          </div>
          <Badge variant={product.available ? 'default' : 'secondary'}>
            {product.available ? 'In Stock' : 'Out of Stock'}
          </Badge>
        </div>
      </CardContent>
    </Card>
  );
}

export default function ProductsPage() {
  const { identity } = useInternetIdentity();
  const merchantPrincipal = identity?.getPrincipal() || null;
  const { data: products, isLoading, refetch } = useGetProductsByMerchant(merchantPrincipal);
  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const deleteProduct = useDeleteProduct();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | undefined>(undefined);

  const handleSaveProduct = async (product: Product) => {
    try {
      if (editingProduct) {
        await updateProduct.mutateAsync(product);
        toast.success('Product updated successfully');
      } else {
        await createProduct.mutateAsync(product);
        toast.success('Product added successfully');
      }
      setDialogOpen(false);
      setEditingProduct(undefined);
      refetch();
    } catch (error) {
      console.error('Failed to save product:', error);
      throw error;
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    if (!confirm('Are you sure you want to delete this product?')) return;

    try {
      await deleteProduct.mutateAsync(productId);
      toast.success('Product deleted successfully');
      refetch();
    } catch (error) {
      console.error('Failed to delete product:', error);
      toast.error('Failed to delete product');
    }
  };

  const handleOpenDialog = (product?: Product) => {
    setEditingProduct(product);
    setDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setEditingProduct(undefined);
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header userType="merchant" />

      <main className="flex-1 container mx-auto px-4 py-6">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-3xl font-display font-bold">My Products</h1>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={() => handleOpenDialog()}>
                <Plus className="mr-2 h-4 w-4" />
                Add Product
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>
                  {editingProduct ? 'Edit Product' : 'Add New Product'}
                </DialogTitle>
                <DialogDescription>
                  {editingProduct
                    ? 'Update your product details'
                    : 'Add a new product to your catalog'}
                </DialogDescription>
              </DialogHeader>
              <ProductForm
                product={editingProduct}
                onSave={handleSaveProduct}
                onCancel={handleCloseDialog}
                isSubmitting={createProduct.isPending || updateProduct.isPending}
              />
            </DialogContent>
          </Dialog>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : products && products.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onEdit={() => handleOpenDialog(product)}
                onDelete={() => handleDeleteProduct(product.id)}
              />
            ))}
          </div>
        ) : (
          <Card className="text-center py-12">
            <CardContent>
              <Package className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
              <CardTitle className="text-xl mb-2">No Products Yet</CardTitle>
              <CardDescription className="mb-4">
                Start by adding your first product to your catalog
              </CardDescription>
              <Button onClick={() => handleOpenDialog()}>
                <Plus className="mr-2 h-4 w-4" />
                Add Your First Product
              </Button>
            </CardContent>
          </Card>
        )}
      </main>

      <Footer />
    </div>
  );
}
