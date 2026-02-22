# Upleta Non-Veg Online Ordering & Delivery Platform

## Current State

The application currently has:
- **User authentication** via Internet Identity with role-based access control (Customer/Merchant/Admin roles defined)
- **Profile setup page** that allows users to register as either Customer or Merchant only
- **Customer interface** for browsing merchants, viewing products, placing orders, and managing cart
- **Merchant interface** for managing products, shop settings, and viewing orders
- **Admin panel pages** exist (AdminDashboard, AdminMerchantsPage, AdminOrdersPage, AdminPaymentsPage, AdminCustomersPage) with full functionality for managing merchants, customers, orders, payments, and analytics
- **Payment integration** with Stripe for online payments and manual/COD payment options
- **Backend components** include authorization, blob-storage, stripe, and http-outcalls

**Critical Issue**: There is no way to register as an admin user. The ProfileSetupPage only offers Customer and Merchant role options. Admin users cannot be created through the current registration flow.

## Requested Changes (Diff)

### Add
- Admin role option in the ProfileSetupPage registration form with three role choices: Customer, Merchant, Admin
- Admin secret code input field that is always visible on the registration form
- Backend validation logic to verify the admin secret code (`RUHAAN040720`) when users select the Admin role
- Frontend validation to prevent admin registration without the correct secret code
- Visual distinction for the Admin role option in the registration UI

### Modify
- ProfileSetupPage component to include Admin as a third role option alongside Customer and Merchant
- Registration form UI to display an admin code input field that is always visible
- Backend `saveCallerUserProfile` function to validate the admin secret code before allowing admin role assignment
- Form submission logic to pass the admin code to the backend for validation

### Remove
- Nothing needs to be removed

## Implementation Plan

1. **Backend Changes**:
   - Modify the `saveCallerUserProfile` function signature to accept an optional `adminCode` parameter
   - Add validation logic: if role is `#admin`, verify that the provided `adminCode` matches the hardcoded secret `RUHAAN040720`
   - Trap with error message if admin code is incorrect or missing when admin role is selected
   - Allow profile creation to proceed normally for Customer/Merchant roles (ignore adminCode parameter)

2. **Frontend Changes - ProfileSetupPage**:
   - Add Admin as a third RadioGroupItem option with appropriate icon (Shield or UserCog)
   - Add a new Input field for "Admin Code" that is always visible in the form
   - Update the role state type from `'customer' | 'merchant'` to `'customer' | 'merchant' | 'admin'`
   - Modify form submission to include the adminCode value when calling saveCallerUserProfile
   - Add client-side validation: show error toast if Admin role is selected but admin code field is empty
   - Update visual design to clearly distinguish the admin option

3. **Backend Type Generation**:
   - Regenerate `backend.d.ts` to reflect the updated `saveCallerUserProfile` function signature

4. **Testing**:
   - Verify that Customer and Merchant registration still works without providing admin code
   - Verify that Admin registration requires the exact code `RUHAAN040720`
   - Verify that incorrect admin codes are rejected with appropriate error messages
   - Verify that after successful admin registration, the user can access admin panel routes

## UX Notes

- The admin code field should be clearly labeled as "Admin Code (required for Admin role only)"
- When a user selects the Admin role, show a subtle hint that the admin code is required
- Error messages should be user-friendly: "Invalid admin code. Please check and try again." for incorrect codes
- The admin code field should use type="password" to hide the input for security
- The Admin role option should use a distinctive icon (Shield) and description ("Manage platform, merchants, and customers")
- Form validation should happen both on client-side (immediate feedback) and server-side (security)
