import { Logout as LogoutIcon, ShoppingCart as ShoppingCartIcon } from "@mui/icons-material";
import { AppBar, Badge, Box, Button, Container, IconButton, Toolbar, Typography } from "@mui/material";
import Link from "next/link";
import { useRouter } from "next/router";
import { ReactNode } from "react";
import { LoadingState } from "@/components/common/states";
import { StatusAlert } from "@/components/status-alert/status-alert";
import { useHydrated } from "@/hooks/use-hydrated";
import { useLogout } from "@/hooks/use-logout";
import { useRouteGuard } from "@/hooks/use-route-guard";
import { useCurrentUser } from "@/resources/auth";
import { useCart } from "@/resources/carts";
import { useAuthUser } from "@/stores/auth";

const NAV_LINKS = [
  { href: "/products", label: "Products", signedInOnly: false },
  { href: "/orders", label: "Orders", signedInOnly: true },
];

/**
 * Top navigation: links, a live cart badge (item count comes from the cart query) and sign in/out.
 * @returns app bar
 */
const AppHeader = (): ReactNode => {
  const { pathname } = useRouter();
  const { data: cart } = useCart();
  const user = useAuthUser();
  const logout = useLogout();

  return (
    <AppBar position="sticky" color="primary" elevation={0}>
      <Toolbar sx={{ gap: 2 }}>
        <Typography
          variant="h6"
          component={Link}
          href="/products"
          sx={{ color: "inherit", textDecoration: "none", mr: 2 }}
        >
          🐄 Dairy Shop
        </Typography>
        <Box sx={{ display: "flex", gap: 1, flexGrow: 1 }}>
          {NAV_LINKS.filter(({ signedInOnly }) => user || !signedInOnly).map(({ href, label }) => (
            <Button
              key={href}
              component={Link}
              href={href}
              color="inherit"
              sx={{ fontWeight: pathname.startsWith(href) ? 700 : 400, opacity: pathname.startsWith(href) ? 1 : 0.85 }}
            >
              {label}
            </Button>
          ))}
        </Box>
        {user ? (
          <>
            <IconButton
              component={Link}
              href="/cart"
              color="inherit"
              aria-label={`Cart with ${cart?.itemCount ?? 0} items`}
            >
              <Badge badgeContent={cart?.itemCount ?? 0} color="secondary" showZero={false}>
                <ShoppingCartIcon />
              </Badge>
            </IconButton>
            <Typography variant="body2" sx={{ display: { xs: "none", sm: "block" } }}>
              {user.name}
              {user.role === "ADMIN" && " (admin)"}
            </Typography>
            <Button color="inherit" startIcon={<LogoutIcon />} onClick={() => void logout()}>
              Sign out
            </Button>
          </>
        ) : (
          <>
            <Button component={Link} href="/login" color="inherit">
              Sign in
            </Button>
            <Button component={Link} href="/register" color="inherit" variant="outlined">
              Register
            </Button>
          </>
        )}
      </Toolbar>
    </AppBar>
  );
};

/**
 * Page shell: header, content container and the global snackbar. Content renders only after
 * hydration (persisted zustand state must not cause hydration mismatches) and once the route
 * guard has decided the visitor may see this page.
 * @param props - props
 * @param props.children - page content
 * @returns layout
 */
export const AppLayout = ({ children }: { children: ReactNode }): ReactNode => {
  const hydrated = useHydrated();
  const allowed = useRouteGuard();
  useCurrentUser();

  if (!hydrated || !allowed) return <LoadingState label="Loading app" />;

  return (
    <>
      <AppHeader />
      <Container maxWidth="lg" sx={{ py: 4 }}>
        {children}
      </Container>
      <StatusAlert />
    </>
  );
};
