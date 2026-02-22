# Upleta Non-Veg Online Ordering & Delivery Platform

## Current State

This is a new Caffeine project with:
- Basic React + TypeScript frontend scaffold
- shadcn/ui components library installed
- Internet Identity authentication setup
- No backend APIs yet
- No App.tsx component yet
- No user interfaces built

## Requested Changes (Diff)

### Add

**Backend:**
- User management with role-based access control (Customer, Merchant, Admin)
- Merchant profile management (shop name, timings, contact info)
- Product catalog system with categories (chicken, mutton, fish, eggs, etc.)
- Product image storage using blob-storage
- Order management with full lifecycle tracking
- Payment processing supporting both online (Stripe) and cash-on-delivery
- Order status transitions: Pending → Accepted → Out for Delivery → Completed

**Frontend - Customer Interface:**
- Browse all merchants in Upleta
- View merchant profiles and shop timings
- Browse products by merchant with filtering by category
- Product cards showing name, price, quantity, category, image
- Shopping cart functionality
- Checkout flow with payment method selection (Online/Cash on Delivery)
- Order history and tracking
- User authentication (login required)

**Frontend - Merchant Interface:**
- Dashboard showing incoming orders
- Product management (add/edit/remove products with images)
- Shop timing configuration
- Order acceptance/rejection
- Order status updates (mark as out for delivery, completed)
- View order details and customer info

**Frontend - Admin Interface:**
- Overview dashboard of all merchants and orders
- View all transactions
- Manage payment reconciliation for cash orders
- Merchant approval/management
- System-wide order monitoring

**Authentication:**
- Role-based access control using authorization component
- Three roles: customer, merchant, admin
- Protected routes based on user role

### Modify

Nothing to modify (new project).

### Remove

Nothing to remove (new project).

## Implementation Plan

1. **Select Caffeine Components:**
   - `authorization` - Role-based access control for customer/merchant/admin
   - `blob-storage` - Product image storage
   - `stripe` - Online payment processing

2. **Backend API Generation:**
   - User management with roles (customer, merchant, admin)
   - Merchant profile CRUD (name, description, contact, shop timings, status)
   - Product CRUD with fields: name, price, description, category, quantity, imageId, merchantId, availability
   - Order management with: customerId, merchantId, items (productId, quantity, price), totalAmount, paymentMethod (online/cash), paymentStatus, orderStatus, timestamps
   - Payment reconciliation for admin
   - Query endpoints: list merchants, list products by merchant, list products by category, order history by customer, orders by merchant, all orders for admin

3. **Frontend Development:**
   - Create App.tsx with routing and role-based navigation
   - Build three separate interfaces:
     - **Customer:** Home (merchant list) → Merchant page (products) → Cart → Checkout → Order history
     - **Merchant:** Dashboard (orders) → Product management → Shop settings
     - **Admin:** Dashboard → All orders → All merchants → Payment management
   - Integrate Stripe payment flow for online payments
   - Implement order status tracking UI
   - Add product image upload using blob-storage
   - Mobile-responsive design using Tailwind CSS
   - Form validation and error handling

4. **Validation & Testing:**
   - TypeScript type checking
   - ESLint validation
   - Build process verification

## UX Notes

**Mobile-First Design:**
- All interfaces optimized for mobile browsers
- Touch-friendly buttons and controls
- Responsive layouts for various screen sizes
- Bottom navigation for main sections

**Customer Experience:**
- Simple browse and order flow
- Clear product images and pricing
- Real-time order status updates
- Order history easily accessible

**Merchant Experience:**
- Quick order notification and acceptance
- Easy product management
- Simple status update controls
- Clear view of pending orders

**Admin Experience:**
- Comprehensive overview dashboard
- Easy payment reconciliation for cash orders
- Merchant and order monitoring tools
- Transaction history and reporting

**Payment Flow:**
- Clear choice between online payment and cash on delivery
- For online: Stripe integration with card payment
- For cash: Order confirmed, admin marks as paid upon delivery
- Payment status visible to all parties
