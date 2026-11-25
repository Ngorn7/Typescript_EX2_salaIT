"use strict";
// mini-pos.ts
// Mini Point of Sale (POS) System - TypeScript + OOP
// Run with: npx ts-node mini-pos.ts   (or compile with tsc and run with node)
// ============================================================
// Helper validation functions
// ============================================================
function assertPositive(value, label) {
    if (!Number.isFinite(value) || value <= 0) {
        throw new Error(`${label} must be a positive number (got: ${value})`);
    }
}
function assertNonNegative(value, label) {
    if (!Number.isFinite(value) || value < 0) {
        throw new Error(`${label} cannot be negative (got: ${value})`);
    }
}
// ============================================================
// 6. Abstraction + 1. Class & Object + 2. Constructor
// ============================================================
class BaseEntity {
    id;
    constructor(id) {
        this.id = id;
        if (!Number.isInteger(id) || id <= 0) {
            throw new Error(`Invalid ID: ${id}`);
        }
    }
}
// ============================================================
// Product (Encapsulation, Getter/Setter, Static)
// ============================================================
class Product extends BaseEntity {
    // 10. Static property
    static productCount = 0;
    // 4. Encapsulation: private state
    _name;
    _price;
    _stock;
    category;
    constructor(id, name, price, stock, category) {
        super(id);
        assertNonNegative(price, "Price");
        assertNonNegative(stock, "Stock");
        this._name = name;
        this._price = price;
        this._stock = stock;
        this.category = category;
        Product.productCount++;
    }
    // 10. Static methods
    static getProductCount() {
        return Product.productCount;
    }
    static formatPrice(amount) {
        return `$${amount.toFixed(2)}`;
    }
    // 9. Getter & Setter
    get name() {
        return this._name;
    }
    get price() {
        return this._price;
    }
    set price(value) {
        assertNonNegative(value, "Price");
        this._price = value;
    }
    get stock() {
        return this._stock;
    }
    // Polymorphic hook: subclasses may override how the unit price is computed
    getUnitPrice() {
        return this._price;
    }
    getInfo() {
        return `[${this.id}] ${this._name} | ${this.category} | ${Product.formatPrice(this.getUnitPrice())} | Stock: ${this._stock}`;
    }
    updatePrice(newPrice) {
        this.price = newPrice; // goes through the validating setter
    }
    increaseStock(quantity) {
        assertPositive(quantity, "Quantity");
        this._stock += quantity;
    }
    decreaseStock(quantity) {
        assertPositive(quantity, "Quantity");
        if (!this.isAvailable(quantity)) {
            throw new Error(`Not enough stock for "${this._name}" (available: ${this._stock})`);
        }
        this._stock -= quantity;
    }
    isAvailable(quantity) {
        return this._stock >= quantity;
    }
}
// ============================================================
// 3. Inheritance + 5. Polymorphism
// ============================================================
class PromotionalProduct extends Product {
    discountPercent;
    constructor(id, name, price, stock, category, discountPercent) {
        super(id, name, price, stock, category);
        if (discountPercent < 0 || discountPercent > 100) {
            throw new Error("Discount must be between 0 and 100");
        }
        this.discountPercent = discountPercent;
    }
    getUnitPrice() {
        return this.price * (1 - this.discountPercent / 100);
    }
    getInfo() {
        return `${super.getInfo()} | ${this.discountPercent}% off`;
    }
}
// ============================================================
// Customer
// ============================================================
class Customer extends BaseEntity {
    _name;
    _phone;
    constructor(id, name, phone) {
        super(id);
        this._name = name;
        this._phone = Customer.validatePhone(phone);
    }
    static validatePhone(phone) {
        const cleaned = phone.trim();
        if (!/^\+?[0-9\s-]{6,}$/.test(cleaned)) {
            throw new Error(`Invalid phone number: ${phone}`);
        }
        return cleaned;
    }
    get name() {
        return this._name;
    }
    get phone() {
        return this._phone;
    }
    updatePhone(newPhone) {
        this._phone = Customer.validatePhone(newPhone);
    }
    getInfo() {
        return `[${this.id}] ${this._name} | Phone: ${this._phone}`;
    }
}
// ============================================================
// Generic repository: stores entities and finds them by ID
// ============================================================
class Repository {
    items = [];
    add(item) {
        if (this.findById(item.id)) {
            throw new Error(`ID ${item.id} already exists`);
        }
        this.items.push(item);
    }
    findById(id) {
        return this.items.find((item) => item.id === id);
    }
    getAll() {
        return [...this.items];
    }
    displayAll() {
        if (this.items.length === 0) {
            console.log("No data");
            return;
        }
        this.items.forEach((item) => console.log(item.getInfo()));
    }
}
class ProductManager extends Repository {
}
class CustomerManager extends Repository {
}
// ============================================================
// CartItem
// ============================================================
class CartItem {
    product;
    _quantity;
    constructor(product, quantity) {
        this.product = product;
        assertPositive(quantity, "Quantity");
        if (!product.isAvailable(quantity)) {
            throw new Error(`Not enough stock for "${product.name}"`);
        }
        this._quantity = quantity;
    }
    get quantity() {
        return this._quantity;
    }
    getSubtotal() {
        return this.product.getUnitPrice() * this._quantity;
    }
    updateQuantity(quantity) {
        assertPositive(quantity, "Quantity");
        if (!this.product.isAvailable(quantity)) {
            throw new Error(`Not enough stock for "${this.product.name}" (available: ${this.product.stock})`);
        }
        this._quantity = quantity;
    }
    getInfo() {
        return `${this.product.name} x${this._quantity} = ${Product.formatPrice(this.getSubtotal())}`;
    }
}
// ============================================================
// ShoppingCart
// ============================================================
class ShoppingCart {
    _items = [];
    get items() {
        return [...this._items];
    }
    findItem(productId) {
        return this._items.find((item) => item.product.id === productId);
    }
    addItem(product, quantity) {
        assertPositive(quantity, "Quantity");
        const existing = this.findItem(product.id);
        const newTotal = (existing?.quantity ?? 0) + quantity;
        // Do not allow exceeding available stock
        if (!product.isAvailable(newTotal)) {
            throw new Error(`Not allowed! "${product.name}" has only ${product.stock} in stock`);
        }
        if (existing) {
            existing.updateQuantity(newTotal);
        }
        else {
            this._items.push(new CartItem(product, quantity));
        }
        console.log(`+ Added ${product.name} x${quantity}`);
    }
    removeItem(productId) {
        const index = this._items.findIndex((item) => item.product.id === productId);
        if (index === -1) {
            throw new Error(`No item with ID ${productId} in cart`);
        }
        this._items.splice(index, 1);
    }
    updateItemQuantity(productId, quantity) {
        const item = this.findItem(productId);
        if (!item) {
            throw new Error(`No item with ID ${productId} in cart`);
        }
        item.updateQuantity(quantity);
    }
    getTotal() {
        return this._items.reduce((sum, item) => sum + item.getSubtotal(), 0);
    }
    clearCart() {
        this._items = [];
    }
    displayCart() {
        console.log("\nCart:");
        if (this._items.length === 0) {
            console.log("  (empty)");
            return;
        }
        this._items.forEach((item) => console.log(`  - ${item.getInfo()}`));
        console.log(`  Total: ${Product.formatPrice(this.getTotal())}`);
    }
    // Extra: complete the sale. Stock is deducted only at checkout.
    checkout() {
        if (this._items.length === 0) {
            throw new Error("Cart is empty, cannot checkout");
        }
        // Validate everything first so a failure does not leave partial updates
        for (const item of this._items) {
            if (!item.product.isAvailable(item.quantity)) {
                throw new Error(`Not enough stock for "${item.product.name}" at checkout`);
            }
        }
        const total = this.getTotal();
        for (const item of this._items) {
            item.product.decreaseStock(item.quantity);
        }
        this.clearCart();
        return total;
    }
}
// ============================================================
// Demo (main program)
// ============================================================
function requireProduct(manager, id) {
    const product = manager.findById(id);
    if (!product) {
        throw new Error(`Product with ID ${id} not found`);
    }
    return product;
}
function tryRun(action) {
    try {
        action();
    }
    catch (error) {
        console.log(`x ${error.message}`);
    }
}
function main() {
    const products = new ProductManager();
    const customers = new CustomerManager();
    // Register products
    products.add(new Product(1, "Coffee", 2.5, 10, "Drinks"));
    products.add(new PromotionalProduct(2, "Bread", 1.2, 20, "Bakery", 10));
    products.add(new Product(3, "Milk", 1.8, 5, "Dairy"));
    // Register customer
    customers.add(new Customer(1, "Sokha", "012 345 678"));
    console.log("--- Customers ---");
    customers.displayAll();
    console.log(`\n--- Products (total created: ${Product.getProductCount()}) ---`);
    products.displayAll();
    // Polymorphism: treat all printable entities uniformly
    console.log("\n--- Polymorphism ---");
    const everything = [...products.getAll(), ...customers.getAll()];
    everything.forEach((entity) => console.log(entity.getInfo()));
    // Shopping flow
    console.log("\n--- Sales ---");
    const cart = new ShoppingCart();
    const coffee = requireProduct(products, 1);
    const bread = requireProduct(products, 2);
    const milk = requireProduct(products, 3);
    cart.addItem(coffee, 2);
    cart.addItem(bread, 3);
    tryRun(() => cart.addItem(milk, 10)); // x exceeds stock (only 5)
    cart.addItem(milk, 2);
    cart.updateItemQuantity(1, 3);
    cart.displayCart();
    cart.removeItem(3);
    cart.displayCart();
    const paid = cart.checkout();
    console.log(`\nPaid: ${Product.formatPrice(paid)}`);
    console.log("\n--- Stock after sale ---");
    products.displayAll();
}
main();
