# Authentication: JWT Login, Flow and Sequence Diagrams

The Dairy Shop uses a simple **email + password login that returns a signed JWT**. The browser sends the token as `Authorization: Bearer <token>` on every API request. The Lambda middleware chain verifies it, attaches the caller to the event, checks roles, and the services only return data the caller owns.

| Piece            | Choice                                                                                                                                                                      |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Credentials      | Email + password. Registration creates **customers** only.                                                                                                                  |
| Password storage | `scrypt` (Node `crypto`, random 16-byte salt, cost N=2^15, r=8, p=3). Stored as `scrypt$N$r$p$salt$hash`.                                                                   |
| Token            | JWT signed with **HS256** (library: `jose`). Claims: `sub` (user id), `email`, `name`, `role`, `iss`, `aud`, `iat`, `exp`. Default lifetime **8 hours** (`JWT_EXPIRES_IN`). |
| Transport        | `Authorization: Bearer <token>` header. No cookies, so there is no CSRF surface.                                                                                            |
| Browser storage  | Zustand store `dairy-auth` persisted in `localStorage`.                                                                                                                     |
| Authorization    | Role check per handler (`isCustomer`, `isAdmin`) **plus** ownership check per row (carts and orders have a `UserId`).                                                       |
| First admin      | Created by `pnpm db:seed` from `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`. There is no way to register an admin.                                                            |

## 1. End-to-end flow

What the user and the app do, from opening a page to being signed in, using the app, and being signed out.

```mermaid
flowchart TD
    Start([Visitor opens a page]) --> Pub{"Public page?<br/>/ · /products · /products/detail<br/>/login · /register"}

    Pub -- yes --> Browse["Browse products<br/>GET /products is public"]
    Browse -->|"Add to cart"| Signed

    Pub -- no --> Signed{"Signed in?<br/>user in dairy-auth store"}
    Signed -- no --> LoginPage["/login?redirect=original page"]

    Signed -- yes --> AdminPage{"Admin-only page?<br/>/products/new · /products/edit"}
    AdminPage -- "yes, role is CUSTOMER" --> Deny["Toast: only for admins<br/>redirect to /products"]
    AdminPage -- "no, or role is ADMIN" --> Render["Render page<br/>API calls carry the Bearer token"]

    Render --> Check["GET /auth/me<br/>checks the stored token"]
    Check -- "401 expired or invalid" --> Expire["Clear session<br/>toast: session expired"]
    Expire --> LoginPage

    LoginPage --> Choice{"Have an account?"}
    Choice -- no --> Register["/register<br/>name · email · password"]
    Choice -- yes --> Login["/login<br/>email · password"]
    Register --> RegApi["POST /auth/register"]
    Login --> LoginApi["POST /auth/login"]

    RegApi -- "409 email taken · 400 invalid" --> ShowErr["Show error on the form"]
    LoginApi -- "401 wrong credentials · 400 invalid" --> ShowErr
    ShowErr --> LoginPage

    RegApi -- "201 token + user" --> Save
    LoginApi -- "200 token + user" --> Save["Save token + user in dairy-auth<br/>seed the me query cache"]
    Save --> Back["Route guard redirects to the original page<br/>safeRedirect allows same-site paths only"]
    Back --> Render

    Render -->|"Sign out"| Out["Go to /products, clear session<br/>wipe cached carts, orders, cart id, checkout draft"]
    Out --> Browse
```

<!-- diagram-image -->
<details><summary>Static image (SVG)</summary>

![1. End-to-end flow](images/authentication-flow-01-end-to-end-flow.svg)

</details>

## 2. How the API decides: authenticate, authorize, scope

Every handler goes through the same checks, in this order. The code is in `layer/nodejs/src/middlewares/` and in the services.

```mermaid
flowchart TD
    Req["HTTP request<br/>Authorization header optional"] --> Tok{"Bearer token present?"}
    Tok -- no --> NoUser["event.user stays unset"]
    Tok -- yes --> Ver{"verifyAccessToken<br/>HS256 signature · iss · aud · exp · claims shape"}
    Ver -- fail --> NoUser
    Ver -- ok --> User["event.user = id, email, name, roles<br/>role ADMIN gives isAdmin + isCustomer<br/>role CUSTOMER gives isCustomer"]

    NoUser --> Pub{"Handler isPublic?"}
    User --> Pub
    Pub -- yes --> Run["Run handler<br/>register · login · GET /products"]
    Pub -- no --> Has{"event.user set?"}
    Has -- no --> E401["401 Authentication required"]
    Has -- yes --> Role{"Has a required role?"}
    Role -- no --> E403["403 No permission"]
    Role -- yes --> Svc["Handler passes user.id to the service"]

    Svc --> Own{"Row owned by user.id?<br/>Carts.UserId · Orders.UserId"}
    Own -- no --> E404["404 Not found<br/>same answer as a missing row"]
    Own -- yes --> Ok["Business logic runs"]
```

<!-- diagram-image -->
<details><summary>Static image (SVG)</summary>

![2. How the API decides: authenticate, authorize, scope](images/authentication-flow-02-api-authorization-decision.svg)

</details>

A cart or order that belongs to someone else returns **404, not 403**, so callers cannot probe which ids exist. Admins are not exempt from ownership: an admin sees only their own carts and orders.

## 3. Sequence: register

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant View as RegisterView<br/>components/auth/register-view.tsx
    participant Mut as useRegister<br/>resources/auth/mutations.ts
    participant Fetch as FetchClient<br/>resources/base/fetch-client.ts
    participant Chain as Middy chain, isPublic<br/>layer/.../middlewares/*
    participant Svc as AuthService<br/>services/auth/auth.service.ts
    participant Pw as password.ts<br/>scrypt
    participant Jwt as jwt.ts<br/>jose HS256
    participant DB as PostgreSQL<br/>dairy.Users
    participant Store as authStore<br/>stores/auth/index.ts
    participant Guard as useRouteGuard<br/>hooks/use-route-guard.ts

    User->>View: name, email, password
    View->>View: client validation, name 2+, email format, password 8+
    View->>Mut: mutate
    Mut->>Fetch: POST /auth/register { data: { name, email, password } }
    Fetch->>Chain: HTTP, no Authorization header
    Chain->>Chain: user-data-retrieval finds no token, user unset
    Chain->>Chain: permission check skipped because the handler is public
    Chain->>Chain: json-parser unwraps data, validator runs postRegisterDtoSchema<br/>email is trimmed and lower-cased, password 8 to 128 chars
    Chain->>Svc: register(body)
    Svc->>DB: SELECT by Email
    alt email already registered
        DB-->>Svc: row found
        Svc-->>Chain: ApiError 409 email already exists
        Chain-->>Fetch: 409 { success: false, error }
        Fetch-->>View: ApiRequestError, message shown in the form
    else new email
        Svc->>Pw: hashPassword(password)
        Pw-->>Svc: scrypt$N$r$p$salt$hash
        Svc->>DB: INSERT user, Role = CUSTOMER
        Svc->>Jwt: signAccessToken(id, email, name, role)
        Jwt-->>Svc: compact JWT
        Svc-->>Chain: { token, user }
        Chain->>Chain: output validator authResponseDtoSchema, password hash never included
        Chain-->>Fetch: 201 { success: true, data: { token, user } }
        Fetch-->>Mut: AuthModel
        Mut->>Store: setSession(token, user) and seed the me query
        Store-->>Guard: user is now set
        Guard->>View: router.replace(safeRedirect(?redirect))
        View-->>User: back on the page they wanted, header shows their name
    end
```

<!-- diagram-image -->
<details><summary>Static image (SVG)</summary>

![3. Sequence: register](images/authentication-flow-03-sequence-register.svg)

</details>

## 4. Sequence: login

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant View as LoginView<br/>components/auth/login-view.tsx
    participant Mut as useLogin<br/>resources/auth/mutations.ts
    participant Fetch as FetchClient
    participant Chain as Middy chain, isPublic
    participant Svc as AuthService
    participant Pw as password.ts
    participant Jwt as jwt.ts
    participant DB as PostgreSQL<br/>dairy.Users
    participant Store as authStore
    participant Guard as useRouteGuard

    User->>View: email, password
    View->>Mut: mutate
    Mut->>Fetch: POST /auth/login { data: { email, password } }
    Fetch->>Chain: HTTP
    Chain->>Chain: validator runs postLoginDtoSchema, email lower-cased
    Chain->>Svc: login(body)
    Svc->>DB: SELECT user including PasswordHash by Email

    alt unknown email
        DB-->>Svc: no row
        Svc->>Pw: burnPasswordCheck(password)
        Note over Svc,Pw: spends the same time as a real check so timing does not reveal registered emails
        Svc-->>Chain: ApiError 401 Invalid email or password
    else known email
        DB-->>Svc: user with PasswordHash
        Svc->>Pw: verifyPassword(password, hash)
        Note over Pw: scrypt again, then timingSafeEqual
        alt wrong password
            Pw-->>Svc: false
            Svc-->>Chain: ApiError 401 Invalid email or password
        else correct password
            Pw-->>Svc: true
            Svc->>Jwt: signAccessToken(user)
            Jwt-->>Svc: JWT, exp = now + JWT_EXPIRES_IN
            Svc-->>Chain: { token, user }
        end
    end

    alt success
        Chain-->>Fetch: 200 { success: true, data: { token, user } }
        Fetch-->>Mut: AuthModel
        Mut->>Store: setSession(token, user), persisted in localStorage
        Store-->>Guard: user set
        Guard->>View: router.replace(safeRedirect(?redirect))
        View-->>User: welcome toast, original page opens
    else failure
        Chain-->>Fetch: 401 { success: false, error: Invalid email or password }
        Fetch-->>View: ApiRequestError, same message for both failure cases
    end
```

<!-- diagram-image -->
<details><summary>Static image (SVG)</summary>

![4. Sequence: login](images/authentication-flow-04-sequence-login.svg)

</details>

## 5. Sequence: an authenticated request (add to cart)

The same request as in [request-response-flow.md](request-response-flow.md), showing only what authentication adds.

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant UI as AddToCartButton
    participant Fetch as FetchClient
    participant Chain as Middy chain
    participant Handler as addCartItem handler
    participant Svc as CartService
    participant DB as PostgreSQL

    User->>UI: click Add to cart
    alt not signed in
        UI->>User: router.push /login?redirect=current page
    else signed in
        UI->>Fetch: POST /carts/:cartId/items
        Fetch->>Fetch: read token from authStore, add Authorization: Bearer token
        Fetch->>Chain: HTTP request

        Chain->>Chain: user-data-retrieval, verify signature, iss, aud, exp
        Chain->>Chain: attach event.user = id, email, name, roles
        Chain->>Chain: resource-level-permission, 401 if no user, 403 if no isCustomer

        Chain->>Handler: typed event
        Handler->>Svc: addItem(user.id, cartId, body)
        Svc->>DB: SELECT cart WHERE Id = cartId AND UserId = user.id

        alt cart belongs to another user, or does not exist
            DB-->>Svc: no row
            Svc-->>Chain: ApiError 404
            Chain-->>Fetch: 404 Cart not found
        else cart belongs to the caller
            DB-->>Svc: cart
            Svc->>DB: stock check, INSERT or UPDATE CartItems
            Svc-->>Handler: CartDto
            Handler-->>Chain: sendSuccess
            Chain-->>Fetch: 200 { success: true, data: CartDto }
            Fetch-->>UI: cart, written to the query cache
        end
    end
```

<!-- diagram-image -->
<details><summary>Static image (SVG)</summary>

![5. Sequence: an authenticated request (add to cart)](images/authentication-flow-05-sequence-authenticated-request.svg)

</details>

## 6. Sequence: expired token and sign out

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant Layout as AppLayout<br/>useCurrentUser + useRouteGuard
    participant QC as QueryClient provider<br/>components/query-client/provider.tsx
    participant Fetch as FetchClient
    participant API as API
    participant Store as authStore
    participant Local as cartStore + checkoutStore

    rect rgb(255,243,224)
    Note over User,API: Token expired, tampered with, or the account was deleted
    User->>Layout: open or reload any page
    Layout->>Fetch: GET /auth/me with the stored token
    Fetch->>API: Authorization: Bearer token
    API-->>Fetch: 401 Authentication required
    Fetch-->>QC: ApiRequestError 401
    QC->>QC: handleExpiredSession, only counts when a token was actually sent
    QC->>Store: clearSession()
    QC->>User: toast Your session has expired
    end

    rect rgb(232,245,233)
    Note over User,Local: Sign out, or the session was cleared above
    User->>Layout: click Sign out
    Layout->>Layout: router.replace /products first, so the guard does not bounce to login
    Layout->>Store: clearSession()
    Store-->>QC: token went from set to null
    QC->>Local: clearCartId(), checkout draft reset()
    QC->>QC: next tick, queryClient.clear() drops cached carts and orders
    Note over QC: waits one tick so mounted queries are disabled first, otherwise they refetch without a token
    end

    Layout->>Layout: guard sees no user on a protected page
    Layout->>User: redirect to /login?redirect=page
```

<!-- diagram-image -->
<details><summary>Static image (SVG)</summary>

![6. Sequence: expired token and sign out](images/authentication-flow-06-sequence-expired-token-and-sign-out.svg)

</details>

## API surface

| Method | Path             | Access             | Success               | Errors                                                    |
| ------ | ---------------- | ------------------ | --------------------- | --------------------------------------------------------- |
| POST   | `/auth/register` | public             | 201 `{ token, user }` | 400 invalid input, 409 email already registered           |
| POST   | `/auth/login`    | public             | 200 `{ token, user }` | 400 invalid input, 401 wrong email or password            |
| GET    | `/auth/me`       | any signed-in user | 200 `user`            | 401 missing, invalid or expired token, or account deleted |

Handlers: `packages/lambda/functions/src/auth/{register,login,me}/index.ts`. Routes: `packages/local/src/index.ts`.

## Who can call what

| Endpoint group                        | Anonymous | Customer        | Admin           |
| ------------------------------------- | --------- | --------------- | --------------- |
| `GET /products`, `GET /products/{id}` | yes       | yes             | yes             |
| `POST/PUT/DELETE /products`           | 401       | 403             | yes             |
| `/carts/**`                           | 401       | own carts only  | own carts only  |
| `/orders/**`                          | 401       | own orders only | own orders only |
| `/auth/me`                            | 401       | yes             | yes             |

Front-end pages follow the same rules. The route guard (`hooks/use-route-guard.ts`, `lib/routes.ts`) only avoids dead-end screens. **The API enforces access; the UI checks are convenience, not security.**

## Configuration

| Variable                                                     | Where  | Description                                                                                                                                                                                                   |
| ------------------------------------------------------------ | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `JWT_SECRET`                                                 | `.env` | HS256 signing key, **at least 32 characters**. If it is missing or short, the API answers 500 for any call that needs it, instead of treating tokens as invalid. Generate one with `openssl rand -base64 48`. |
| `JWT_EXPIRES_IN`                                             | `.env` | Token lifetime such as `15m`, `8h`, `7d`. Default `8h`.                                                                                                                                                       |
| `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, `SEED_ADMIN_NAME` | `.env` | The first admin, created by `pnpm db:seed`. Leave the password empty to skip.                                                                                                                                 |

## Files

| Concern                                           | File                                                                                                  |
| ------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Schemas (request, response, user)                 | `packages/dal/nodejs/src/schemas/auth.ts`                                                             |
| `User` entity, `UserRole` enum                    | `packages/dal/nodejs/src/entity/user.ts`, `schemas/enums.ts`                                          |
| Migration (`Users`, `UserId` on carts and orders) | `packages/dal/nodejs/src/migrations/1765100000000-add-users-and-ownership.ts`                         |
| Password hashing                                  | `packages/lambda/layer/nodejs/src/utils/password.ts`                                                  |
| JWT sign and verify                               | `packages/lambda/layer/nodejs/src/utils/jwt.ts`                                                       |
| Token to `event.user`                             | `packages/lambda/layer/nodejs/src/middlewares/user-data-retrieval.ts`                                 |
| 401 and 403                                       | `packages/lambda/layer/nodejs/src/middlewares/resource-level-permission.ts`                           |
| Public vs protected handlers                      | `packages/lambda/layer/nodejs/src/middlewares/middy-handler.ts` (`isPublic` or `requiredPermissions`) |
| Register, login, profile logic                    | `packages/lambda/layer/nodejs/src/services/auth/auth.service.ts`                                      |
| Ownership filters                                 | `repositories/cart.repository.ts`, `repositories/order.repository.ts`, `CartService`, `OrderService`  |
| Session store                                     | `packages/web/src/stores/auth/index.ts`                                                               |
| Auth API, mutations, `me` query                   | `packages/web/src/resources/auth/*`                                                                   |
| Bearer header                                     | `packages/web/src/resources/base/fetch-client.ts`                                                     |
| 401 handling and wipe on sign-out                 | `packages/web/src/components/query-client/provider.tsx`                                               |
| Route guard and safe redirects                    | `packages/web/src/hooks/use-route-guard.ts`, `lib/routes.ts`                                          |
| Pages and forms                                   | `packages/web/src/pages/login.page.tsx`, `register.page.tsx`, `components/auth/*`                     |

## Security notes and trade-offs

- **Stateless tokens cannot be revoked early.** A token stays valid until `exp`. Deleting an account makes `/auth/me` return 401, but the same token would still pass role checks elsewhere until it expires. Role changes also need a new login, because the role is inside the token. Keep `JWT_EXPIRES_IN` short, or add a refresh-token and revocation list if this matters.
- **`localStorage` is readable by any script on the page.** An XSS bug would expose the token. The alternative is an `HttpOnly` cookie, which needs CORS credentials and CSRF protection. React escapes output by default and the app renders no raw HTML.
- **Passwords:** only the `scrypt` hash is stored, the hash column is excluded from normal queries (`select: false`), and the API never returns it.
- **Account enumeration:** login gives one message and one timing for unknown email and wrong password. Registration does reveal that an email is taken, which is unavoidable without email verification.
- **Open redirects:** the post-login `?redirect=` value is only used when it is a same-site path (`/…`, not `//…`).
- **HTTPS:** tokens travel in a header, so any real deployment must use HTTPS.
- **Not included:** rate limiting or lockout on login, password reset, email verification, refresh tokens, multiple sessions management, and an admin UI to promote users. Anyone building on this should add rate limiting first.
- **Existing data:** carts and orders created before this change have no owner (`UserId` is null) and are no longer reachable through the API.
- **Carts are not restored after sign-out.** The browser forgets the cart id on sign-out, and there is no "get my active cart" endpoint, so the next sign-in starts with a new empty cart. Add such an endpoint if carts should follow the user across sessions and devices.
