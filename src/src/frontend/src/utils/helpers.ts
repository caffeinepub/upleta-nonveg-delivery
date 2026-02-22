import { ExternalBlob } from '../backend';
import { useEffect, useState } from 'react';

export function useProductImage(blobId: ExternalBlob | undefined) {
  const [imageUrl, setImageUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!blobId) {
      setImageUrl(null);
      return;
    }

    // Use direct URL for better caching
    const url = blobId.getDirectURL();
    setImageUrl(url);

    // No cleanup needed for direct URLs
  }, [blobId]);

  return imageUrl;
}

export function formatRupees(amount: number | bigint): string {
  const num = typeof amount === 'bigint' ? Number(amount) : amount;
  return `₹${num.toFixed(2)}`;
}

export function formatTime(hour: number | bigint): string {
  const h = typeof hour === 'bigint' ? Number(hour) : hour;
  if (h === 0) return '12:00 AM';
  if (h === 12) return '12:00 PM';
  if (h < 12) return `${h}:00 AM`;
  return `${h - 12}:00 PM`;
}

export function formatDateTime(timestamp: bigint): string {
  const ms = Number(timestamp) / 1_000_000; // Convert nanoseconds to milliseconds
  const date = new Date(ms);
  return date.toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export function getOrderStatusColor(status: string): string {
  switch (status) {
    case 'pending':
      return 'bg-warning/20 text-warning-foreground';
    case 'accepted':
      return 'bg-primary/20 text-primary';
    case 'out_for_delivery':
      return 'bg-accent/20 text-accent-foreground';
    case 'completed':
      return 'bg-success/20 text-success-foreground';
    case 'rejected':
      return 'bg-destructive/20 text-destructive';
    default:
      return 'bg-muted text-muted-foreground';
  }
}

export function getOrderStatusLabel(status: string): string {
  switch (status) {
    case 'pending':
      return 'Pending';
    case 'accepted':
      return 'Accepted';
    case 'out_for_delivery':
      return 'Out for Delivery';
    case 'completed':
      return 'Completed';
    case 'rejected':
      return 'Rejected';
    default:
      return status;
  }
}

export function getPaymentStatusColor(status: string): string {
  switch (status) {
    case 'pending':
      return 'bg-warning/20 text-warning-foreground';
    case 'paid':
      return 'bg-success/20 text-success-foreground';
    case 'failed':
      return 'bg-destructive/20 text-destructive';
    default:
      return 'bg-muted text-muted-foreground';
  }
}

export function getPaymentStatusLabel(status: string): string {
  switch (status) {
    case 'pending':
      return 'Pending';
    case 'paid':
      return 'Paid';
    case 'failed':
      return 'Failed';
    default:
      return status;
  }
}

export function getPaymentMethodLabel(method: string): string {
  switch (method) {
    case 'cash':
      return 'Cash on Delivery';
    case 'online':
      return 'Online Payment';
    default:
      return method;
  }
}

export const PRODUCT_CATEGORIES = [
  'Chicken',
  'Mutton',
  'Fish',
  'Prawns',
  'Eggs',
  'Other',
];
