# Upleta Fresh - Non-Veg Online Ordering & Delivery Platform

## Frontend Implementation Complete ✅

### Design System
- **Color Palette**: Warm terracotta/burnt orange primary (appetite-inducing), deep forest green secondary (fresh), neutral beige tones
- **Typography**: Playfair Display for headings, Inter for body text
- **Theme**: Light/dark mode support with OKLCH color tokens
- **Mobile-First**: Fully responsive design optimized for mobile browsers

### Authentication & Authorization
- Internet Identity integration for secure login
- Role-based access control (Customer, Merchant, Admin)
- Profile setup flow for new users with role selection
- Protected routes based on user role

### Customer Interface
**Pages:**
- Home (`/`) - Browse approved merchants with shop details
- Merchant Page (`/merchant/:id`) - View products by merchant, filter by category
- Cart (`/cart`) - Shopping cart with quantity management
- Checkout (`/checkout`) - Delivery details and payment method selection (Online/Cash)
- Order History (`/orders`) - Track order status and view past orders
- Payment Success/Failure pages

**Features:**
- Product browsing with images, categories, pricing
- Add to cart functionality with localStorage persistence
- Checkout with delivery address and phone number
- Payment method selection: Cash on Delivery or Online (Stripe)
- Order tracking with real-time status updates

### Merchant Interface
**Pages:**
- Dashboard (`/merchant-dashboard`) - View and manage incoming orders by status
- Products (`/products`) - CRUD operations for product catalog
- Settings (`/settings`) - Manage shop profile, contact info, and timings

**Features:**
- Order tabs: Pending, Accepted, Out for Delivery, Completed
- Accept/reject pending orders
- Update order status (mark out for delivery, mark completed)
- Product management with image upload (blob storage)
- Shop profile management with approval status indicators
- Product availability toggle

### Admin Interface
**Pages:**
- Dashboard (`/admin`) - Platform overview with key metrics
- Merchants (`/admin/merchants`) - Approve/reject merchant applications
- Orders (`/admin/orders`) - View all platform orders
- Payments (`/admin/payments`) - Reconcile cash-on-delivery payments

**Features:**
- Platform metrics: total merchants, orders, revenue, pending payments
- Merchant approval workflow
- Complete order visibility across all merchants
- Payment reconciliation for cash orders
- Quick navigation to customer view

### Technical Stack
- **Framework**: React 19 + TypeScript
- **Routing**: TanStack Router with role-based navigation
- **State Management**: React Query for server state, Context API for cart
- **UI Components**: shadcn/ui (Radix primitives)
- **Styling**: Tailwind CSS with OKLCH color system
- **Authentication**: Internet Identity via @dfinity/auth-client
- **Backend Integration**: Type-safe actor hooks with React Query
- **File Storage**: Blob storage for product images
- **Payments**: Stripe integration for online payments

### Key Features Implemented
✅ Role-based authentication and authorization
✅ Three distinct user interfaces (Customer, Merchant, Admin)
✅ Product catalog with categories and images
✅ Shopping cart with local storage
✅ Order management with status tracking
✅ Dual payment methods (Online/Cash)
✅ Merchant approval workflow
✅ Payment reconciliation for admin
✅ Mobile-responsive design throughout
✅ Real-time order updates
✅ Product image upload and display
✅ Shop timings management
✅ Toast notifications for user actions
✅ Loading and error states
✅ Form validation

### Code Quality
- ✅ TypeScript type checking passed
- ✅ ESLint validation passed (only warnings in generated files)
- ✅ Production build successful
- ✅ All backend API integrations typed correctly
- ✅ Component composition patterns followed
- ✅ Proper error handling throughout

### File Structure
```
src/frontend/src/
├── App.tsx                          # Main app with routing
├── main.tsx                         # Entry point with providers
├── contexts/
│   └── CartContext.tsx              # Shopping cart state management
├── hooks/
│   ├── useQueries.ts                # React Query hooks for all backend APIs
│   ├── useActor.ts                  # Actor initialization (generated)
│   └── useInternetIdentity.ts      # Auth hook (generated)
├── pages/
│   ├── LoginPage.tsx               # Authentication page
│   ├── ProfileSetupPage.tsx        # New user profile setup
│   ├── PaymentSuccessPage.tsx      # Stripe payment success
│   ├── PaymentFailurePage.tsx      # Stripe payment failure
│   ├── customer/
│   │   ├── CustomerHome.tsx        # Browse merchants
│   │   ├── MerchantPage.tsx        # View merchant products
│   │   ├── CartPage.tsx            # Shopping cart
│   │   ├── CheckoutPage.tsx        # Checkout flow
│   │   └── OrderHistoryPage.tsx    # Order tracking
│   ├── merchant/
│   │   ├── MerchantDashboard.tsx   # Order management
│   │   ├── ProductsPage.tsx        # Product catalog management
│   │   └── MerchantSettingsPage.tsx # Shop profile settings
│   └── admin/
│       ├── AdminDashboard.tsx      # Platform overview
│       ├── AdminMerchantsPage.tsx  # Merchant approval
│       ├── AdminOrdersPage.tsx     # All orders view
│       └── AdminPaymentsPage.tsx   # Payment reconciliation
├── components/
│   ├── Header.tsx                  # Role-aware navigation header
│   ├── Footer.tsx                  # Platform footer
│   └── ui/                         # shadcn/ui components (read-only)
└── utils/
    └── helpers.ts                  # Formatting and utility functions
```

### Next Steps for Deployment
1. Deploy the backend canister
2. Configure Stripe API keys in admin panel
3. Create initial admin user
4. Merchants can register and await approval
5. Customers can browse and order

### Notes
- Cart data persists in localStorage
- Product images stored using blob storage with direct URL access
- Order IDs generated by backend using composite key
- All monetary values in Indian Rupees (₹)
- Timestamps in nanoseconds (Internet Computer convention)
