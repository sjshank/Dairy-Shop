import { CssBaseline } from "@mui/material";
import { ThemeProvider } from "@mui/material/styles";
import type { NextPage } from "next";
import type { AppProps } from "next/app";
import Head from "next/head";
import { ReactElement, ReactNode } from "react";
import { AppLayout } from "@/components/layout/app-layout";
import { DairyQueryClientProvider } from "@/components/query-client/provider";
import { theme } from "@/styles/theme";

/** A page may define `getLayout` to wrap itself in a custom layout (LPS pattern). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type NextPageWithLayout<P = any> = NextPage<P> & {
  getLayout?: (page: ReactElement) => ReactNode;
};

type AppPropsWithLayout = AppProps & { Component: NextPageWithLayout };

/**
 * Application root: theme, TanStack Query provider and the shared layout.
 * Global client state lives in zustand stores, so no React context providers are needed beyond these.
 * @param props - Next.js app props
 * @returns app
 */
const DairyApp = ({ Component, pageProps }: AppPropsWithLayout): ReactNode => {
  const getLayout = Component.getLayout ?? ((page: ReactElement) => <AppLayout>{page}</AppLayout>);

  return (
    <>
      <Head>
        <title>Dairy Shop</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <DairyQueryClientProvider>{getLayout(<Component {...pageProps} />)}</DairyQueryClientProvider>
      </ThemeProvider>
    </>
  );
};

export default DairyApp;
