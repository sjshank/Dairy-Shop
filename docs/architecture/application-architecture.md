# Application Architecture

The Dairy Shop copies the **LPS Legal Platform** architecture at a smaller scale: a pnpm TypeScript monorepo with a Next.js SPA, API Gateway-style Lambda handlers wrapped in Middy, a shared Lambda layer for business logic, and a TypeORM/PostgreSQL data-access package. In AWS, API Gateway would invoke the handlers. Locally, an Express server does that job.

## System context

```mermaid
flowchart LR
    U[Browser] -->|HTTP :3000| W["@dairy/web<br/>Next.js pages router<br/>MUI + TanStack Query + Zustand"]
    W -->|"fetch JSON { data } :4000"| L["@dairy/local<br/>Express adapter<br/>(API Gateway stand-in)"]
    L -->|APIGatewayProxyEvent| F["@dairy/lambda-functions<br/>one handler per route"]
    F --> LIB["@dairy/lib (Lambda layer)<br/>middlewares · services · repositories"]
    LIB --> DAL["@dairy/dal<br/>entities · Zod schemas · migrations"]
    DAL -->|TypeORM / pg| DB[(PostgreSQL<br/>schema dairy)]
```

<!-- diagram-image -->
<details><summary>Static image (SVG)</summary>

![System context](images/application-architecture-01-system-context.svg)

</details>

## Package map (LPS → replica)

| LPS package             | Replica package           | Path                           | Purpose                                                         |
| ----------------------- | ------------------------- | ------------------------------ | --------------------------------------------------------------- |
| `@lps/web`              | `@dairy/web`              | `packages/web`                 | Next.js SPA (`*.page.tsx`, static export)                       |
| `local`                 | `@dairy/local`            | `packages/local`               | Express server that runs Lambdas locally                        |
| `@lps/lambda-functions` | `@dairy/lambda-functions` | `packages/lambda/functions`    | Route handlers, `src/<resource>/<action>/index.ts`              |
| `@lps/lib`              | `@dairy/lib`              | `packages/lambda/layer/nodejs` | Middlewares, models, services, repositories, utils, seed        |
| `@lps/dal`              | `@dairy/dal`              | `packages/dal/nodejs`          | `DairyORM` (≈ `LegalORM`), entities, schemas, migrations        |
| `@lps/iac`              | _(omitted)_               | -                              | CDK infrastructure is out of scope for a local learning replica |

Dependency direction is one-way: `web` → (HTTP) → `local` → `functions` → `lib` → `dal`.

## Backend layers

```mermaid
flowchart TB
    subgraph Handler["Handler - functions/src/products/create-product/index.ts"]
        H1["middyParams: requiredPermissions + validatorOptions (Zod)"]
        H2["business fn: container.resolve(Service) → sendSuccess()"]
    end
    subgraph Middy["defaultMiddyHandler - lib/src/middlewares"]
        M1[init-di] --> M2[user-data-retrieval] --> M3[resource-level-permission] --> M4[http-event-normalizer] --> M5[json-parser] --> M6[validator]
        M7[http-error-handler]
    end
    subgraph Services["Services - lib/src/services (@singleton)"]
        S0[AuthService]
        S1[ProductService]
        S2[CartService]
        S3[OrderService]
    end
    subgraph Repos["Repositories - lib/src/repositories (@singleton)"]
        R0[ReadRepository → StandardRepository]
        R1[ProductRepository]
        R2[CartRepository / CartItemRepository]
        R3[OrderRepository]
        R4[UserRepository]
    end
    subgraph DAL["@dairy/dal"]
        D1[DairyORM DataSource]
        D2[Entities + toDto]
        D3[Zod schemas = API contract]
    end
    Middy --> Handler --> Services --> Repos --> DAL
```

<!-- diagram-image -->
<details><summary>Static image (SVG)</summary>

![Backend layers](images/application-architecture-02-backend-layers.svg)

</details>

### Key conventions carried over from LPS

- **Handler pattern.** Each route is one folder with an `index.ts` that exports `handler = defaultMiddyHandler<Event, Response>(fn, middyParams)`. `validatorOptions` is required, and so is exactly one of `requiredPermissions` (protected) or `isPublic: true`. A handler cannot become public by leaving permissions out.
- **Typed events.** `DairyGatewayProxyEvent<TBody, TPath, TQuery>` (≈ `LegalGatewayProxyEvent`) carries the validated `body`, `pathParameters`, `queryStringParameters`, plus `container` and `user`.
- **Response envelope.** `sendSuccess(data, status)` → `{ success: true, data }`. Errors → `{ success: false, error, errorDetails }`.
- **Request envelope.** The web client sends `{ data: payload }`. `jsonBodyParserMiddleware` unwraps it.
- **Dependency injection.** tsyringe `@singleton()` services and repositories use constructor injection. This needs `emitDecoratorMetadata`, which is why the local runtime uses `ts-node/esm`, as in LPS.
- **Zod contracts in DAL.** Input and output schemas live in `@dairy/dal/schemas`. They are validated on the way in (400) and on the way out (500 if the API would break its own contract).
- **Error mapping.** `ErrorMapper` turns Postgres codes into HTTP errors (`23505` → 409, `23514` → 409, `22P02` → 400) without leaking SQL details.
- **Structured JSON logs** from middlewares, the local adapter and scripts.
- **JWT authentication.** `userDataRetrievalMiddleware` verifies the `Authorization: Bearer` token and sets `event.user` (id, email, name, roles). `resourceLevelPermissionMiddleware` answers 401 when nobody is signed in and 403 when the role is missing. Services take the caller's id and only return rows they own (carts, orders), answering 404 otherwise. See [authentication-flow.md](authentication-flow.md) for flow and sequence diagrams.

### Transactions and consistency (checkout)

`OrderService.placeOrder` runs in one DB transaction:

1. It locks the cart with `SELECT … FOR UPDATE` and checks that the cart is `ACTIVE`.
2. It loads the cart lines, then locks the products in id order to avoid deadlocks.
3. It checks stock for every line. If any line is short, it returns 409 with `errorDetails.shortages`.
4. It decrements stock. As a second line of defence, the DB has `CHECK ("StockQuantity" >= 0)`.
5. It inserts the order and order items. The items store a price snapshot.
6. It marks the cart `CHECKED_OUT`.

Prices and totals are always computed **server-side**, using integer cents in `utils/pricing.ts`.

## Frontend architecture

```mermaid
flowchart LR
    subgraph Pages["pages/*.page.tsx (routing only)"]
        P1["/products"]; P2["/products/detail?id"]; P3["/products/new, /products/edit?id"]
        P4["/cart"]; P5["/checkout"]; P6["/orders, /orders/detail?id"]; P7["/login, /register"]
    end
    subgraph Components["components/* (UI)"]
        C1[product-list / card / detail / form]
        C2[cart-view / cart-line / totals-summary]
        C3[checkout-view]
        C4[orders-table / order-detail]
        C5[login-view / register-view]
    end
    subgraph Server["resources/* - server state (TanStack Query)"]
        Q1["products: api · queries · mutations · defaults(keys)"]
        Q2["carts: api · queries · mutations"]
        Q3["orders: api · queries · mutations"]
        Q4["auth: api · login/register mutations · me query"]
    end
    subgraph Client["stores/* - client state (Zustand)"]
        Z1["cart: cartId (localStorage)"]
        Z2["product-filters: search, category"]
        Z3["checkout: form draft (sessionStorage, createBaseStore)"]
        Z4["status-alert: global snackbar"]
        Z5["auth: JWT + user (localStorage)"]
    end
    Pages --> Components
    Components --> Server
    Components --> Client
    Server -->|FetchClient| API[(Local API)]
```

<!-- diagram-image -->
<details><summary>Static image (SVG)</summary>

![Frontend architecture](images/application-architecture-03-frontend-architecture.svg)

</details>

| Concern                                                 | Tool                   | Why                                                                                                                            |
| ------------------------------------------------------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Server data: products, cart contents, orders            | TanStack Query         | Caching, invalidation, loading and error states. Mutations write responses straight into the cache.                            |
| Cart identity, filters, checkout draft, toasts, session | Zustand                | Small global UI state, usable outside React (for example, from `MutationCache.onError` or `FetchClient`, which reads the JWT). |
| React Context                                           | Not used for app state | The only providers are MUI `ThemeProvider` and `QueryClientProvider`. LPS's `StatusAlertContext` became a Zustand store here.  |

- `resources/<resource>/` matches LPS `contexts/<resource>/` (`api.ts`, `models.ts`, `defaults.ts`, `queries.ts`, `mutations.ts`). It was renamed because it contains no React Context.
- `stores/base` mirrors LPS `createBaseStore`/`createBaseSelectors`. The checkout store builds on it.
- Detail pages use `?id=` query params instead of dynamic routes, so `output: "export"` keeps working (LPS uses the same approach).
- `AppLayout` renders after hydration (`useHydrated`). Persisted Zustand state therefore never causes SSR hydration mismatches.
- `AppLayout` also runs the client-side route guard (`useRouteGuard`): signed-out visitors are sent to `/login`, non-admins are kept off admin pages. The API enforces the same rules.

## Data model

```mermaid
erDiagram
    Products ||--o{ CartItems : "in carts (ON DELETE CASCADE)"
    Carts ||--o{ CartItems : contains
    Orders ||--|{ OrderItems : contains
    Products |o--o{ OrderItems : "snapshot of (ON DELETE SET NULL)"
    Users |o--o{ Carts : "owns (ON DELETE CASCADE)"
    Users |o--o{ Orders : "placed by (ON DELETE SET NULL)"

    Users {
        uuid Id PK
        varchar Email UK "lower-case"
        varchar Name
        varchar PasswordHash "scrypt, never returned"
        enum Role "ADMIN | CUSTOMER"
        timestamptz CreatedAt
        timestamptz UpdatedAt
    }
    Products {
        uuid Id PK
        varchar Sku UK
        varchar Name
        text Description
        enum Category
        numeric Price "CHECK > 0"
        varchar Unit
        int StockQuantity "CHECK >= 0"
        text ImageUrl
        timestamptz CreatedAt
        timestamptz UpdatedAt
    }
    Carts {
        uuid Id PK
        uuid UserId FK "owner, nullable for pre-auth rows"
        enum Status "ACTIVE | CHECKED_OUT"
        timestamptz CreatedAt
        timestamptz UpdatedAt
    }
    CartItems {
        uuid Id PK
        uuid CartId FK
        uuid ProductId FK
        int Quantity "CHECK > 0"
    }
    Orders {
        uuid Id PK
        uuid UserId FK "owner, nullable"
        serial OrderNumber UK
        enum Status
        varchar CustomerName
        varchar CustomerEmail
        text ShippingAddress
        text Notes
        numeric Subtotal
        numeric Tax
        numeric Total
    }
    OrderItems {
        uuid Id PK
        uuid OrderId FK
        uuid ProductId FK "nullable"
        varchar Sku
        varchar ProductName
        numeric UnitPrice
        int Quantity
        numeric LineTotal
    }
```

<!-- diagram-image -->
<details><summary>Static image (SVG)</summary>

![Data model](images/application-architecture-04-data-model.svg)

</details>

## API surface

| Method | Path                                | Handler folder            | Access                |
| ------ | ----------------------------------- | ------------------------- | --------------------- |
| POST   | `/auth/register`                    | `auth/register`           | public                |
| POST   | `/auth/login`                       | `auth/login`              | public                |
| GET    | `/auth/me`                          | `auth/me`                 | any signed-in user    |
| GET    | `/products?search=&category=`       | `products/get-products`   | public                |
| GET    | `/products/{productId}`             | `products/get-product`    | public                |
| POST   | `/products`                         | `products/create-product` | admin                 |
| PUT    | `/products/{productId}`             | `products/update-product` | admin                 |
| DELETE | `/products/{productId}`             | `products/delete-product` | admin                 |
| POST   | `/carts`                            | `carts/create-cart`       | customer (own cart)   |
| GET    | `/carts/{cartId}`                   | `carts/get-cart`          | customer (own cart)   |
| POST   | `/carts/{cartId}/items`             | `carts/add-cart-item`     | customer (own cart)   |
| PUT    | `/carts/{cartId}/items/{productId}` | `carts/update-cart-item`  | customer (own cart)   |
| DELETE | `/carts/{cartId}/items/{productId}` | `carts/remove-cart-item`  | customer (own cart)   |
| DELETE | `/carts/{cartId}/items`             | `carts/clear-cart`        | customer (own cart)   |
| POST   | `/orders`                           | `orders/create-order`     | customer (own cart)   |
| GET    | `/orders`                           | `orders/get-orders`       | customer (own orders) |
| GET    | `/orders/{orderId}`                 | `orders/get-order`        | customer (own orders) |
| GET    | `/heartbeat`                        | _(local only)_            | -                     |

Every admin is also a customer, so admins can shop. "Own" rows are those with the caller's `UserId`; anything else returns 404.

## Adding a new endpoint (LPS checklist)

1. Add Zod schemas and DTO types in `packages/dal/nodejs/src/schemas/<resource>.ts`. If the model changes, add an entity and a migration too.
2. Add the repository method in `packages/lambda/layer/nodejs/src/repositories/` and the service method in `src/services/`. Export the service from `services/index.ts`.
3. Create `packages/lambda/functions/src/<resource>/<action>/index.ts` with `defaultMiddyHandler`.
4. Register the handler in `packages/local/src/lambdas.ts` (`processRequest`) and the route in `packages/local/src/index.ts`.
5. Add the `api`/`queries`/`mutations` methods in `packages/web/src/resources/<resource>/` and use them from components.
6. Add unit tests next to the service (`*.test.ts`).
