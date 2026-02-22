import Map "mo:core/Map";
import Text "mo:core/Text";
import Principal "mo:core/Principal";
import List "mo:core/List";
import Order "mo:core/Order";
import Array "mo:core/Array";
import Iter "mo:core/Iter";
import Time "mo:core/Time";
import Blob "mo:core/Blob";
import Runtime "mo:core/Runtime";
import AccessControl "authorization/access-control";
import Storage "blob-storage/Storage";
import Stripe "stripe/stripe";
import OutCall "http-outcalls/outcall";
import MixinStorage "blob-storage/Mixin";
import MixinAuthorization "authorization/MixinAuthorization";

actor {
  // Initialize the user system state
  let accessControlState = AccessControl.initState();
  include MixinAuthorization(accessControlState);
  include MixinStorage();

  // User profile type
  public type UserProfile = {
    name : Text;
    role : Text; // "customer", "merchant", or "admin"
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

  public shared ({ caller }) func saveCallerUserProfile(profile : UserProfile) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can save profiles");
    };
    userProfiles.add(caller, profile);
  };

  // Helper function to check if user is a merchant
  func isMerchant(principal : Principal) : Bool {
    switch (userProfiles.get(principal)) {
      case (?profile) { profile.role == "merchant" };
      case (null) { false };
    };
  };

  // Helper function to check if user is a customer
  func isCustomer(principal : Principal) : Bool {
    switch (userProfiles.get(principal)) {
      case (?profile) { profile.role == "customer" };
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

  // Data stores
  let merchantProfiles = Map.empty<Principal, MerchantProfile>();
  let products = Map.empty<Text, Product>();
  let orders = Map.empty<Text, Order>();

  // Merchant profile functions
  public shared ({ caller }) func registerOrUpdateMerchantProfile(profile : MerchantProfile) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can perform this action");
    };
    if (not isMerchant(caller)) {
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
    updateMerchantStatus(merchant, #approved);
  };

  public shared ({ caller }) func rejectMerchant(merchant : Principal) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can reject merchants");
    };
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
      case (null) {
        Runtime.trap("Merchant not found");
      };
    };
  };

  // Product management functions
  public shared ({ caller }) func createProduct(product : Product) : async Text {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can perform this action");
    };
    if (not isMerchant(caller)) {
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
    if (not isMerchant(caller)) {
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
    if (not isMerchant(caller)) {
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
      func(product) {
        product.merchantId == merchant and product.available
      }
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

  // Order management functions
  public shared ({ caller }) func createOrder(order : Order) : async Text {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can perform this action");
    };
    if (not isCustomer(caller)) {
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
    if (not isCustomer(caller)) {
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
    if (not isMerchant(caller)) {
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

    switch (orders.get(orderId)) {
      case (?order) {
        // Merchants can only update their own orders
        if (isMerchant(caller) and order.merchantId != caller) {
          Runtime.trap("Unauthorized: You can only update orders for your shop");
        };

        // Only merchants and admins can update to certain statuses
        if (status == #accepted or status == #out_for_delivery or status == #completed or status == #rejected) {
          if (not isMerchant(caller) and not AccessControl.isAdmin(accessControlState, caller)) {
            Runtime.trap("Unauthorized: Only merchants or admins can update to this status");
          };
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

  // Stripe integration for payment processing
  var stripeConfig : ?Stripe.StripeConfiguration = null;

  public query func isStripeConfigured() : async Bool {
    stripeConfig != null;
  };

  public shared ({ caller }) func setStripeConfiguration(config : Stripe.StripeConfiguration) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can perform this action");
    };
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
    if (not isCustomer(caller)) {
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
};
