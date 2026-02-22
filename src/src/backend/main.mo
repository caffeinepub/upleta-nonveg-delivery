import Map "mo:core/Map";
import Text "mo:core/Text";
import Principal "mo:core/Principal";
import Array "mo:core/Array";
import Iter "mo:core/Iter";
import Time "mo:core/Time";
import Order "mo:core/Order";
import List "mo:core/List";
import Runtime "mo:core/Runtime";
import AccessControl "authorization/access-control";
import Storage "blob-storage/Storage";
import Stripe "stripe/stripe";
import OutCall "http-outcalls/outcall";
import MixinStorage "blob-storage/Mixin";
import MixinAuthorization "authorization/MixinAuthorization";
import Migration "migration";

(with migration = Migration.run)
actor {
  let accessControlState = AccessControl.initState();
  include MixinAuthorization(accessControlState);
  include MixinStorage();

  // User profile type
  public type UserRole = {
    #customer;
    #merchant;
    #admin;
  };

  public type UserProfile = {
    name : Text;
    role : UserRole;
    isSuspended : Bool;
  };

  let userProfiles = Map.empty<Principal, UserProfile>();

  public query ({ caller }) func getCallerUserProfile() : async ?UserProfile {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view profiles");
    };
    userProfiles.get(caller);
  };

  public query ({ caller }) func getUserProfile(user : Principal) : async ?UserProfile {
    if (caller != user and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Can only view your own profile");
    };
    userProfiles.get(user);
  };

  public shared ({ caller }) func saveCallerUserProfile(profile : UserProfile, adminCode : ?Text) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can save profiles");
    };

    // Validate admin code if registering as admin
    switch (profile.role) {
      case (#admin) {
        switch (adminCode) {
          case (null) { Runtime.trap("Admin code is required for admin registration") };
          case (?code) {
            if (not Text.equal(code, "RUHAAN040720")) {
              Runtime.trap("Invalid admin code");
            };
            // Grant admin role in AccessControl system
            AccessControl.assignRole(accessControlState, caller, caller, #admin);
          };
        };
      };
      case (_) {};
    };

    userProfiles.add(caller, profile);
  };

  public shared ({ caller }) func suspendUser(user : Principal) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can suspend users");
    };
    checkNotSuspended(caller);
    switch (userProfiles.get(user)) {
      case (?profile) {
        if (profile.isSuspended) {
          Runtime.trap("User is already suspended");
        };
        let updatedProfile = {
          name = profile.name;
          role = profile.role;
          isSuspended = true;
        };
        userProfiles.add(user, updatedProfile);
      };
      case (null) { Runtime.trap("User not found") };
    };
  };

  public shared ({ caller }) func unsuspendUser(user : Principal) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can unsuspend users");
    };
    checkNotSuspended(caller);
    switch (userProfiles.get(user)) {
      case (?profile) {
        if (not profile.isSuspended) {
          Runtime.trap("User is not suspended");
        };
        let updatedProfile = {
          name = profile.name;
          role = profile.role;
          isSuspended = false;
        };
        userProfiles.add(user, updatedProfile);
      };
      case (null) { Runtime.trap("User not found") };
    };
  };

  public query ({ caller }) func isUserSuspended(user : Principal) : async Bool {
    switch (userProfiles.get(user)) {
      case (?profile) { profile.isSuspended };
      case (null) { false };
    };
  };

  func checkNotSuspended(principal : Principal) {
    switch (userProfiles.get(principal)) {
      case (?profile) {
        if (profile.isSuspended) {
          Runtime.trap("User is suspended and cannot perform this action");
        };
      };
      case (null) { /* User not found in profiles, allow action to proceed */ };
    };
  };

  func hasRole(principal : Principal, role : UserRole) : Bool {
    switch (userProfiles.get(principal)) {
      case (?profile) { profile.role == role };
      case (null) { false };
    };
  };

  // Merchant profile and product definitions
  public type MerchantApprovalStatus = {
    #pending;
    #approved;
    #rejected;
  };

  public type MerchantProfile = {
    shopName : Text;
    description : Text;
    contactPhone : Text;
    email : Text;
    openTime : Nat;
    closeTime : Nat;
    status : MerchantApprovalStatus;
  };

  public type Product = {
    id : Text;
    name : Text;
    priceInRupees : Nat;
    description : Text;
    category : Text;
    unit : Text;
    imageBlobId : ?Storage.ExternalBlob;
    available : Bool;
    merchantId : Principal;
  };

  public type OrderItem = {
    productId : Text;
    productName : Text;
    quantity : Nat;
    unitPrice : Nat;
  };

  public type OrderStatus = {
    #pending;
    #accepted;
    #out_for_delivery;
    #completed;
    #rejected;
  };

  public type PaymentMethod = {
    #online;
    #cash;
  };

  public type PaymentStatus = {
    #pending;
    #paid;
    #failed;
  };

  public type Order = {
    customer : Principal;
    merchantId : Principal;
    items : [OrderItem];
    totalAmount : Nat;
    deliveryAddress : Text;
    customerPhone : Text;
    status : OrderStatus;
    paymentMethod : PaymentMethod;
    paymentStatus : PaymentStatus;
    createdTimestamp : Time.Time;
    updatedTimestamp : Time.Time;
    stripeSessionId : ?Text;
  };

  let merchantProfiles = Map.empty<Principal, MerchantProfile>();
  let products = Map.empty<Text, Product>();
  let orders = Map.empty<Text, Order>();

  public shared ({ caller }) func registerOrUpdateMerchantProfile(profile : MerchantProfile) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can perform this action");
    };
    checkNotSuspended(caller);
    if (not hasRole(caller, #merchant)) {
      Runtime.trap("Unauthorized: Only merchants can register merchant profiles");
    };

    let newProfile = {
      shopName = profile.shopName;
      description = profile.description;
      contactPhone = profile.contactPhone;
      email = profile.email;
      openTime = profile.openTime;
      closeTime = profile.closeTime;
      status = #pending;
    };

    merchantProfiles.add(caller, newProfile);
  };

  public query ({ caller }) func getMerchantProfile(merchant : Principal) : async ?MerchantProfile {
    merchantProfiles.get(merchant);
  };

  public query ({ caller }) func getApprovedMerchants() : async [(Principal, MerchantProfile)] {
    let filtered = merchantProfiles.entries().filter(
      func((_, profile)) { profile.status == #approved }
    );
    filtered.toArray();
  };

  public shared ({ caller }) func approveMerchant(merchant : Principal) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can approve merchants");
    };
    checkNotSuspended(caller);
    updateMerchantStatus(merchant, #approved);
  };

  public shared ({ caller }) func rejectMerchant(merchant : Principal) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can reject merchants");
    };
    checkNotSuspended(caller);
    updateMerchantStatus(merchant, #rejected);
  };

  func updateMerchantStatus(merchant : Principal, status : MerchantApprovalStatus) {
    switch (merchantProfiles.get(merchant)) {
      case (?profile) {
        let updatedProfile = {
          shopName = profile.shopName;
          description = profile.description;
          contactPhone = profile.contactPhone;
          email = profile.email;
          openTime = profile.openTime;
          closeTime = profile.closeTime;
          status;
        };
        merchantProfiles.add(merchant, updatedProfile);
      };
      case (null) { Runtime.trap("Merchant not found") };
    };
  };

  public query ({ caller }) func getAllMerchants() : async [(Principal, MerchantProfile)] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can view all merchants");
    };
    merchantProfiles.toArray();
  };

  public shared ({ caller }) func suspendMerchant(merchant : Principal) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can suspend merchants");
    };
    checkNotSuspended(caller);
    await suspendUser(merchant);
  };

  public shared ({ caller }) func unsuspendMerchant(merchant : Principal) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can unsuspend merchants");
    };
    checkNotSuspended(caller);
    await unsuspendUser(merchant);
  };

  public shared ({ caller }) func updateMerchantProfileAsAdmin(merchant : Principal, profile : MerchantProfile) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can update merchant profiles");
    };
    checkNotSuspended(caller);
    let updatedProfile = {
      shopName = profile.shopName;
      description = profile.description;
      contactPhone = profile.contactPhone;
      email = profile.email;
      openTime = profile.openTime;
      closeTime = profile.closeTime;
      status = profile.status;
    };
    merchantProfiles.add(merchant, updatedProfile);
  };

  public query ({ caller }) func getAllCustomers() : async [(Principal, UserProfile)] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can view all customers");
    };
    let filtered = userProfiles.entries().filter(
      func((_, profile)) { profile.role == #customer }
    );
    filtered.toArray();
  };

  public shared ({ caller }) func suspendCustomer(customer : Principal) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can suspend customers");
    };
    checkNotSuspended(caller);
    await suspendUser(customer);
  };

  public shared ({ caller }) func unsuspendCustomer(customer : Principal) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can unsuspend customers");
    };
    checkNotSuspended(caller);
    await unsuspendUser(customer);
  };

  public query ({ caller }) func getCustomerOrderHistory(customer : Principal) : async [Order] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can view customer order history");
    };
    let filtered = orders.values().filter(
      func(order) { order.customer == customer }
    );
    filtered.toArray();
  };

  public shared ({ caller }) func createProduct(product : Product) : async Text {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can perform this action");
    };
    checkNotSuspended(caller);
    if (not hasRole(caller, #merchant)) {
      Runtime.trap("Unauthorized: Only merchants can create products");
    };

    let id = product.id;
    let newProduct = {
      id;
      name = product.name;
      priceInRupees = product.priceInRupees;
      description = product.description;
      category = product.category;
      unit = product.unit;
      imageBlobId = product.imageBlobId;
      available = product.available;
      merchantId = caller;
    };
    products.add(id, newProduct);
    id;
  };

  public shared ({ caller }) func updateProduct(product : Product) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can perform this action");
    };
    checkNotSuspended(caller);
    if (not hasRole(caller, #merchant)) {
      Runtime.trap("Unauthorized: Only merchants can update products");
    };

    switch (products.get(product.id)) {
      case (?existing) {
        if (existing.merchantId != caller) {
          Runtime.trap("Unauthorized: You can only update your own products");
        };
        let updatedProduct = {
          id = product.id;
          name = product.name;
          priceInRupees = product.priceInRupees;
          description = product.description;
          category = product.category;
          unit = product.unit;
          imageBlobId = product.imageBlobId;
          available = product.available;
          merchantId = caller;
        };
        products.add(product.id, updatedProduct);
      };
      case (null) { Runtime.trap("Product not found") };
    };
  };

  public shared ({ caller }) func deleteProduct(productId : Text) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can perform this action");
    };
    checkNotSuspended(caller);
    if (not hasRole(caller, #merchant)) {
      Runtime.trap("Unauthorized: Only merchants can delete products");
    };

    switch (products.get(productId)) {
      case (?product) {
        if (product.merchantId != caller) {
          Runtime.trap("Unauthorized: You can only delete your own products");
        };
        products.remove(productId);
      };
      case (null) { Runtime.trap("Product not found") };
    };
  };

  public query ({ caller }) func getProductsByMerchant(merchant : Principal) : async [Product] {
    let filtered = products.values().filter(
      func(product) { product.merchantId == merchant and product.available }
    );
    filtered.toArray();
  };

  public query ({ caller }) func searchProductsByCategory(category : Text) : async [Product] {
    let filtered = products.values().filter(
      func(product) {
        Text.equal(product.category, category) and product.available
      }
    );
    filtered.toArray();
  };

  public query ({ caller }) func getProduct(productId : Text) : async ?Product {
    products.get(productId);
  };

  public shared ({ caller }) func createOrder(order : Order) : async Text {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can perform this action");
    };
    checkNotSuspended(caller);
    if (not hasRole(caller, #customer)) {
      Runtime.trap("Unauthorized: Only customers can create orders");
    };

    let id = getOrderId();
    let newOrder = {
      customer = caller;
      merchantId = order.merchantId;
      items = order.items;
      totalAmount = order.totalAmount;
      deliveryAddress = order.deliveryAddress;
      customerPhone = order.customerPhone;
      status = #pending;
      paymentMethod = order.paymentMethod;
      paymentStatus = if (order.paymentMethod == #online) { #pending } else { #pending };
      createdTimestamp = Time.now();
      updatedTimestamp = Time.now();
      stripeSessionId = null;
    };
    orders.add(id, newOrder);
    id;
  };

  public query ({ caller }) func getCustomerOrders() : async [Order] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view orders");
    };
    checkNotSuspended(caller);
    if (not hasRole(caller, #customer)) {
      Runtime.trap("Unauthorized: Only customers can view their orders");
    };

    let filtered = orders.values().filter(
      func(order) { order.customer == caller }
    );
    filtered.toArray();
  };

  public query ({ caller }) func getMerchantOrders() : async [Order] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view orders");
    };
    checkNotSuspended(caller);
    if (not hasRole(caller, #merchant)) {
      Runtime.trap("Unauthorized: Only merchants can view their orders");
    };

    let filtered = orders.values().filter(
      func(order) { order.merchantId == caller }
    );
    filtered.toArray();
  };

  public query ({ caller }) func getAllOrders() : async [Order] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can view all orders");
    };
    orders.values().toArray();
  };

  public shared ({ caller }) func updateOrderStatus(orderId : Text, status : OrderStatus) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can perform this action");
    };

    let isAdmin = AccessControl.isAdmin(accessControlState, caller);

    if (not isAdmin) {
      checkNotSuspended(caller);
    };

    switch (orders.get(orderId)) {
      case (?order) {
        if (not isAdmin) {
          if (not hasRole(caller, #merchant)) {
            Runtime.trap("Unauthorized: Only merchants or admins can update order status");
          };
          if (order.merchantId != caller) {
            Runtime.trap("Unauthorized: You can only update orders for your shop");
          };
        };

        if ((status == #accepted or status == #out_for_delivery or status == #completed or status == #rejected) and not (hasRole(caller, #merchant) or isAdmin)) {
          Runtime.trap("Unauthorized: Only merchants or admins can update to this status");
        };

        let updatedOrder = {
          customer = order.customer;
          merchantId = order.merchantId;
          items = order.items;
          totalAmount = order.totalAmount;
          deliveryAddress = order.deliveryAddress;
          customerPhone = order.customerPhone;
          status;
          paymentMethod = order.paymentMethod;
          paymentStatus = order.paymentStatus;
          createdTimestamp = order.createdTimestamp;
          updatedTimestamp = Time.now();
          stripeSessionId = order.stripeSessionId;
        };
        orders.add(orderId, updatedOrder);
      };
      case (null) { Runtime.trap("Order not found") };
    };
  };

  public shared ({ caller }) func updatePaymentStatus(orderId : Text, status : PaymentStatus) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can update payment status");
    };
    checkNotSuspended(caller);

    switch (orders.get(orderId)) {
      case (?order) {
        let updatedOrder = {
          customer = order.customer;
          merchantId = order.merchantId;
          items = order.items;
          totalAmount = order.totalAmount;
          deliveryAddress = order.deliveryAddress;
          customerPhone = order.customerPhone;
          status = order.status;
          paymentMethod = order.paymentMethod;
          paymentStatus = status;
          createdTimestamp = order.createdTimestamp;
          updatedTimestamp = Time.now();
          stripeSessionId = order.stripeSessionId;
        };
        orders.add(orderId, updatedOrder);
      };
      case (null) { Runtime.trap("Order not found") };
    };
  };

  public query ({ caller }) func getPendingCashPayments() : async [Order] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can view pending cash payments");
    };

    let filtered = orders.values().filter(
      func(order) {
        order.paymentMethod == #cash and order.paymentStatus == #pending
      }
    );
    filtered.toArray();
  };

  var stripeConfig : ?Stripe.StripeConfiguration = null;

  public query func isStripeConfigured() : async Bool {
    stripeConfig != null;
  };

  public shared ({ caller }) func setStripeConfiguration(config : Stripe.StripeConfiguration) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can perform this action");
    };
    checkNotSuspended(caller);
    stripeConfig := ?config;
  };

  func getStripeConfiguration() : Stripe.StripeConfiguration {
    switch (stripeConfig) {
      case (null) { Runtime.trap("Stripe needs to be first configured") };
      case (?value) { value };
    };
  };

  public shared ({ caller }) func createCheckoutSession(items : [Stripe.ShoppingItem], successUrl : Text, cancelUrl : Text) : async Text {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can perform this action");
    };
    checkNotSuspended(caller);
    if (not hasRole(caller, #customer)) {
      Runtime.trap("Unauthorized: Only customers can create payment sessions");
    };

    let config = getStripeConfiguration();
    await Stripe.createCheckoutSession(config, caller, items, successUrl, cancelUrl, transform);
  };

  public func getStripeSessionStatus(sessionId : Text) : async Stripe.StripeSessionStatus {
    let config = getStripeConfiguration();
    await Stripe.getSessionStatus(config, sessionId, transform);
  };

  public query func transform(input : OutCall.TransformationInput) : async OutCall.TransformationOutput {
    OutCall.transform(input);
  };

  func getOrderId() : Text {
    let newId = Time.now().toText();
    newId;
  };

  public type OrderStats = {
    totalCount : Nat;
    totalRevenue : Nat;
    completedCount : Nat;
    pendingCount : Nat;
    rejectedCount : Nat;
  };

  public query ({ caller }) func getOrderStatsByTimeRange(startTime : Time.Time, endTime : Time.Time) : async OrderStats {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can view order statistics");
    };

    let filtered = orders.values().filter(
      func(order) {
        order.createdTimestamp >= startTime and order.createdTimestamp <= endTime
      }
    );

    var totalCount = 0;
    var totalRevenue = 0;
    var completedCount = 0;
    var pendingCount = 0;
    var rejectedCount = 0;

    for (order in filtered) {
      totalCount += 1;
      totalRevenue += order.totalAmount;
      switch (order.status) {
        case (#completed) { completedCount += 1 };
        case (#pending) { pendingCount += 1 };
        case (#rejected) { rejectedCount += 1 };
        case (_) {};
      };
    };

    {
      totalCount;
      totalRevenue;
      completedCount;
      pendingCount;
      rejectedCount;
    };
  };

  public type ProductSalesInfo = {
    productId : Text;
    productName : Text;
    totalQuantity : Nat;
  };

  public query ({ caller }) func getTopSellingProducts(limit : Nat) : async [ProductSalesInfo] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can view top selling products");
    };

    let productSales = Map.empty<Text, (Text, Nat)>();

    for (order in orders.values()) {
      for (item in order.items.vals()) {
        switch (productSales.get(item.productId)) {
          case (?existing) {
            let (name, qty) = existing;
            productSales.add(item.productId, (name, qty + item.quantity));
          };
          case (null) {
            productSales.add(item.productId, (item.productName, item.quantity));
          };
        };
      };
    };

    let salesArray = productSales.entries().map(
      func((id, data)) : ProductSalesInfo {
        let (name, qty) = data;
        { productId = id; productName = name; totalQuantity = qty };
      }
    ).toArray();

    let sorted = salesArray.sort(
      func(a, b) {
        if (a.totalQuantity > b.totalQuantity) { #less } else if (a.totalQuantity < b.totalQuantity) { #greater } else { #equal }
      }
    );

    let resultSize = if (sorted.size() < limit) { sorted.size() } else { limit };
    Array.tabulate<ProductSalesInfo>(resultSize, func(i) { sorted[i] });
  };

  public query ({ caller }) func getRecentOrders(limit : Nat) : async [Order] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can view recent orders");
    };

    let allOrders = orders.values().toArray();
    let sorted = allOrders.sort(
      func(a, b) {
        if (a.createdTimestamp > b.createdTimestamp) { #less } else if (a.createdTimestamp < b.createdTimestamp) { #greater } else { #equal }
      }
    );

    let resultSize = if (sorted.size() < limit) { sorted.size() } else { limit };
    Array.tabulate<Order>(resultSize, func(i) { sorted[i] });
  };
};
