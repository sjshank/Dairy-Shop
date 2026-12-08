# Request → Response Flow

This document traces a single HTTP request through every layer of the Dairy Shop, naming the exact files involved. The example is **"Add to cart"** (`POST /carts/{cartId}/items`) made by a signed-in customer. It touches every layer: UI, client state, server state, HTTP adapter, middleware chain, service, repository, and PostgreSQL. All other endpoints follow the same path. The login, token and ownership steps are drawn in detail in [authentication-flow.md](authentication-flow.md).

## Sequence diagram

```mermaid
sequenceDiagram
    autonumber
    actor User
    box rgb(232,244,253) Browser - packages/web
        participant Btn as AddToCartButton<br/>components/cart/add-to-cart-button.tsx
        participant Mut as useAddToCart<br/>resources/carts/mutations.ts
        participant Store as cartStore (zustand + localStorage)<br/>stores/cart/index.ts
        participant Api as CartsApi<br/>resources/carts/api.ts
        participant Fetch as FetchClient<br/>resources/base/fetch-client.ts
        participant QC as QueryClient cache<br/>components/query-client/provider.tsx
    end
    box rgb(255,248,225) Local API - packages/local
        participant Express as Express router<br/>src/index.ts
        participant Adapter as processRequest + convertToEvent<br/>src/lambdas.ts, src/convert-to-event.ts
    end
    box rgb(232,245,233) Lambda - packages/lambda
        participant Middy as defaultMiddyHandler chain<br/>layer/nodejs/src/middlewares/*
        participant Handler as addCartItem handler<br/>functions/src/carts/add-cart-item/index.ts
        participant Svc as CartService<br/>layer/nodejs/src/services/carts/cart.service.ts
        participant Repo as Cart/CartItem/Product repositories<br/>layer/nodejs/src/repositories/*
    end
    box rgb(243,229,245) Data - packages/dal
        participant ORM as DairyORM + entities<br/>dal/nodejs/src/index.ts, src/entity/*
        participant PG as PostgreSQL (schema "dairy")
    end

    User->>Btn: click "Add to cart"
    Btn->>Mut: mutate({ productId, quantity })
    Mut->>Store: getState().cartId
    alt no cart yet
        Mut->>Api: create() → POST /carts
        Api-->>Mut: CartModel
        Mut->>Store: setCartId(cart.id) (persisted)
    end
    Mut->>Api: addItem(cartId, productId, quantity)
    Api->>Fetch: fetch({ method: POST, data })
    Fetch->>Fetch: add Authorization: Bearer JWT (from authStore)
    Fetch->>Express: POST /carts/:cartId/items<br/>body { "data": { productId, quantity } }
    Express->>Adapter: route match → addCartItem
    Adapter->>Middy: handler(APIGatewayProxyEvent)

    Note over Middy: before hooks, top-down
    Middy->>Middy: init-di.ts → bind DairyORM singleton, event.container
    Middy->>Middy: user-data-retrieval.ts → verify the JWT, event.user = id, email, name, roles
    Middy->>Middy: resource-level-permission.ts → 401 if no user, 403 unless "isCustomer"
    Middy->>Middy: http-event-normalizer.ts → default params objects
    Middy->>Middy: json-parser.ts → JSON.parse, unwrap { data }
    Middy->>Middy: validator.ts → Zod: postCartItemDtoSchema + cartIdPathParamDtoSchema<br/>(dal/nodejs/src/schemas/cart.ts)

    Middy->>Handler: typed DairyGatewayProxyEvent
    Handler->>Svc: container.resolve(CartService).addItem(user.id, cartId, body)
    Svc->>Repo: cart owned by user and active? product exists? existing line?
    Repo->>ORM: TypeORM Repository / QueryBuilder
    ORM->>PG: SELECT … FROM "dairy"."Carts" / "Products" / "CartItems"
    PG-->>ORM: rows
    Svc->>Svc: assertQuantity (≤ 99, ≤ stock)
    Svc->>Repo: insert or update CartItem
    Repo->>ORM: save()
    ORM->>PG: INSERT/UPDATE "dairy"."CartItems"
    Svc->>Repo: getWithItemsOrFail(cartId, userId)
    Repo->>PG: SELECT cart + items + products
    Svc->>Svc: toCartDto() + pricing.ts (subtotal, 5% tax, total)
    Svc-->>Handler: CartDto
    Handler-->>Middy: sendSuccess(cart) (models/api-models.ts)

    Note over Middy: after hooks, bottom-up
    Middy->>Middy: validator.ts → cartResponseDtoSchema (output contract)
    Middy->>Middy: http-response-serializer.ts → JSON.stringify(body)
    Middy->>Middy: header-setter.ts → CORS headers
    Middy-->>Adapter: { statusCode: 200, headers, body }
    Adapter-->>Express: res.status(200).send(body) + structured log
    Express-->>Fetch: 200 { "success": true, "data": CartDto }
    Fetch-->>Api: envelope
    Api-->>Mut: CartModel
    Mut->>QC: setQueryData(["carts", cartId], cart)
    QC-->>Btn: header badge, cart page re-render (useCart)
    Btn-->>User: snackbar "Added 1 × … to cart" (stores/status-alert)

    opt any error thrown (ApiError, Zod, PG constraint)
        Middy->>Middy: http-error-handler.ts + utils/error-mapper.ts<br/>→ { success: false, error, errorDetails } with 400/401/403/404/409/500
        Fetch-->>Mut: throws ApiRequestError(statusCode, errorDetails)
        Mut->>QC: MutationCache.onError → snackbar (unless meta.silent)
    end
```

<!-- diagram-image -->
<details><summary>Static image (SVG)</summary>

![Sequence diagram](images/request-response-flow-01-sequence-diagram.svg)

</details>

## Files by layer

| Layer                     | File(s)                                                                                     | Responsibility                                                                  |
| ------------------------- | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| UI component              | `packages/web/src/components/cart/add-to-cart-button.tsx`                                   | Triggers the mutation and shows the success toast                               |
| Server-state hook         | `packages/web/src/resources/carts/mutations.ts`                                             | `useAddToCart`: lazy cart creation, retry on stale cart, cache write            |
| Client state              | `packages/web/src/stores/cart/index.ts`                                                     | Zustand store with the persisted `cartId`                                       |
| API client                | `packages/web/src/resources/carts/api.ts`, `resources/base/fetch-client.ts`                 | REST calls, `{ data }` request envelope, Bearer token header, `ApiRequestError` |
| Global error UX           | `packages/web/src/components/query-client/provider.tsx`, `stores/status-alert/index.ts`     | `MutationCache.onError` → snackbar, 401 → sign-out                              |
| HTTP adapter (local only) | `packages/local/src/index.ts`, `lambdas.ts`, `convert-to-event.ts`                          | Express → API Gateway event → Lambda → Express response                         |
| Middleware chain          | `packages/lambda/layer/nodejs/src/middlewares/middy-handler.ts` (+ one file per middleware) | DI, JWT auth, permissions, parsing, validation, CORS, serialisation, errors     |
| Handler                   | `packages/lambda/functions/src/carts/add-cart-item/index.ts`                                | Declares permissions and schemas, then calls the service                        |
| Service                   | `packages/lambda/layer/nodejs/src/services/carts/cart.service.ts`                           | Business rules, owner scoping and DTO mapping                                   |
| Repositories              | `packages/lambda/layer/nodejs/src/repositories/*.repository.ts`                             | Data access on top of TypeORM                                                   |
| Contracts                 | `packages/dal/nodejs/src/schemas/cart.ts`                                                   | Zod schemas and DTO types shared by handlers and services                       |
| ORM/entities              | `packages/dal/nodejs/src/index.ts`, `src/entity/*.ts`                                       | `DairyORM` DataSource and entity mapping                                        |
| Database                  | `packages/dal/nodejs/src/migrations/*.ts`                                                   | Tables, enums, FKs and CHECK constraints                                        |

## Middleware order

Middy runs `before` hooks in array order and `after`/`onError` hooks in **reverse** order. The array is defined in `middy-handler.ts`:

| #   | Middleware                                                            | before                                                                       | after          | onError              |
| --- | --------------------------------------------------------------------- | ---------------------------------------------------------------------------- | -------------- | -------------------- |
| 1   | `diInitializerMiddleware`                                             | connect ORM, set `event.container`                                           |                |                      |
| 2   | `userDataRetrievalMiddleware`                                         | verify the Bearer JWT, set `event.user` (left unset when missing or invalid) |                |                      |
| 3   | `resourceLevelPermissionMiddleware` (skipped for `isPublic` handlers) | 401 if no user, 403 if role missing                                          |                |                      |
| 4   | `httpEventNormalizerMiddleware`                                       | `{}` defaults                                                                |                |                      |
| 5   | `jsonBodyParserMiddleware` (only with body schema)                    | parse and unwrap `{ data }`                                                  |                |                      |
| 6   | `headerSetterMiddleware`                                              |                                                                              | CORS headers   | CORS headers         |
| 7   | `httpResponseSerializerMiddleware`                                    |                                                                              | stringify body | stringify body       |
| 8   | `validatorMiddleware`                                                 | Zod input                                                                    | Zod output     |                      |
| 9   | `httpErrorHandlerMiddleware`                                          |                                                                              |                | error → JSON failure |
