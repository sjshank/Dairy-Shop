# Dairy Shop Business Workflows

## 0. Accounts and access

Anyone can browse products. Shopping needs an account, and managing the catalogue needs an admin account.

| Who                  | Can do                                                                                                                                            |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Visitor (signed out) | Browse the product list and detail pages. Register or sign in.                                                                                    |
| Customer             | Everything a visitor can, plus their own cart, checkout and order history.                                                                        |
| Admin                | Everything a customer can, plus add, edit and delete products. The first admin is created by `pnpm db:seed`; registration only creates customers. |

```mermaid
flowchart LR
    V[Visitor] -->|Register| C[Customer, signed in]
    V -->|Sign in| C
    V -->|Sign in with seeded admin| A[Admin, signed in]
    V -->|Add to cart| L[Sent to /login, then back to the product]
    C -->|Sign out| V
    A -->|Sign out| V
```

Carts and orders belong to the user who created them. Another user's cart or order id answers 404. Signing out discards the stored cart id and checkout draft. See [authentication-flow.md](../architecture/authentication-flow.md) for the diagrams.

## 1. Catalogue management (Add / Edit / Delete product)

The Add, Edit and Delete controls are shown to admins only, and the API rejects everyone else (401 signed out, 403 customer).

```mermaid
flowchart TD
    A["Products list /products"] -->|Add product| B["/products/new<br/>ProductForm"]
    A -->|click card| D["/products/detail?id"]
    D -->|Edit| E["/products/edit?id<br/>ProductForm prefilled"]
    D -->|Delete| X{Confirm dialog}
    B --> V{"Client validation<br/>validateProduct"}
    E --> V
    V -- invalid --> B
    V -- valid --> S["POST or PUT /products"]
    S --> Z{"Server: Zod + SKU unique"}
    Z -- 400 field errors --> F[Errors shown on fields]
    Z -- 409 duplicate SKU --> F
    Z -- 201/200 --> D2["Detail page + success toast<br/>product lists invalidated"]
    X -- confirm --> DEL["DELETE /products/:id"]
    DEL --> C1["FK cascade removes product from carts<br/>order history keeps snapshot, ProductId = NULL"]
    C1 --> A
```

**Rules**

- SKU: 3-32 characters, `A-Z 0-9 -`, unique (409 on conflict).
- Price > 0, stock is an integer ≥ 0, and the image URL must be `http(s)` (optional; the category emoji is used otherwise).
- On a fresh database, `pnpm db:seed` seeds 5 products through `ProductService`. The seed is idempotent per SKU.

## 2. Browsing (list and detail view)

```mermaid
flowchart LR
    F[ProductFilters<br/>zustand product-filters store] -->|debounced 300ms| Q["useProducts(filters)<br/>GET /products?search&category"]
    Q --> G[Card grid<br/>price · stock chips · Add to cart]
    G -->|click| DT["useProduct(id)<br/>GET /products/:id"]
    DT --> QTY["Quantity picker ≤ min(stock, 99)"] --> ATC[Add to cart]
```

Filters live in a Zustand store, so they persist when you open a product and come back. Search matches name, SKU and description, case-insensitively, and LIKE wildcards are escaped.

## 3. Cart lifecycle

```mermaid
stateDiagram-v2
    [*] --> NoCart: first visit (cartId = null in localStorage)
    NoCart --> Active: first "Add to cart" → POST /carts, then add item
    Active --> Active: add / update qty / remove / clear
    Active --> CheckedOut: POST /orders succeeds
    CheckedOut --> NoCart: client forgets cartId
    Active --> NoCart: cart missing or not yours (404) → id discarded, new cart on next add
    Active --> NoCart: sign out or session expiry → cartId discarded (the cart stays in the database but is not restored at the next sign-in)
```

```mermaid
flowchart TD
    A[Add to cart] --> B{cartId in zustand?}
    B -- no --> C[POST /carts → store cartId]
    B -- yes --> D
    C --> D[POST /carts/:id/items]
    D --> E{Server checks}
    E -- cart not ACTIVE / missing --> R[clear cartId → create new cart → retry once]
    E -- qty > stock or > 99 --> ERR[409/400 → snackbar]
    E -- ok --> OK[Full CartDto returned → written to query cache<br/>header badge updates]
```

- The cart stores only `productId` and `quantity`. Product names, prices and stock are joined **live**, so price edits show up in the cart immediately.
- Totals come from the server: subtotal, a flat 5% tax, and the total, computed with integer cents.
- The cart page disables checkout when a line exceeds current stock, for example after an admin lowers stock.

## 4. Order summary and submission

```mermaid
sequenceDiagram
    actor C as Customer
    participant UI as /checkout (CheckoutView)
    participant Z as checkout store (sessionStorage)
    participant API as POST /orders
    participant DB as PostgreSQL (one transaction)

    C->>UI: open checkout from cart
    UI->>UI: show read-only order summary (cart query)
    C->>UI: type name / email / address / notes
    UI->>Z: updateField() (draft survives navigation)
    C->>UI: Place order
    UI->>UI: validateCheckout()
    UI->>API: { cartId, customerName, customerEmail, shippingAddress, notes }
    API->>DB: lock cart FOR UPDATE (must be ACTIVE, non-empty)
    API->>DB: lock products FOR UPDATE (ordered by id)
    alt any line short on stock
        API-->>UI: 409 + errorDetails.shortages[]
        UI-->>C: inline alert listing shortages
    else all in stock
        API->>DB: decrement stock, insert Order + OrderItems (price snapshot), cart → CHECKED_OUT
        API-->>UI: 201 OrderDto (ORD-000123)
        UI->>Z: reset draft, clear cartId, refresh products and orders
        UI-->>C: /orders/detail?id&placed=1 confirmation
    end
```

## 5. Order history

- `/orders` lists **your** orders, newest first: order number, date, customer, item count, total and status. Other users' orders are never returned, not even to admins.
- `/orders/detail?id=` shows the line snapshot, totals and delivery details. Right after checkout it also shows a thank-you banner.
