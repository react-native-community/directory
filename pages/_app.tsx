import '~/styles/styles.css';

import * as TooltipPrimitive from '@radix-ui/react-tooltip';
import * as Sentry from '@sentry/react';
import { type AppProps } from 'next/app';
import Head from 'next/head';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import Footer from '~/components/Footer';
import PageMeta from '~/components/PageMeta';
import { BookmarksProvider } from '~/context/BookmarksContext';
import CustomAppearanceProvider from '~/context/CustomAppearanceProvider';
import { QuickSearchStateProvider } from '~/context/QuickSearchState';
import { type PageWithMeta } from '~/types/pages';
import tw from '~/util/tailwind';

const isProd = process.env.NODE_ENV === 'production';

if (!Sentry.getClient()) {
  Sentry.init({
    enabled: isProd,
    dsn: 'https://d91de4406c74494dbfcadfd007774ba6@o574947.ingest.sentry.io/5727369',
    environment: isProd ? 'production' : 'development',
    allowUrls: isProd ? [/https:\/\/reactnative\.directory/] : [],
    integrations: isProd ? [Sentry.browserTracingIntegration()] : [],
    tracesSampleRate: isProd ? 0.5 : 1.0,
  });
}

const ERROR_META = {
  title: 'Error',
  description: 'Uh oh, something went wrong',
};

function App({ pageProps, Component }: AppProps & { Component: PageWithMeta }) {
  const meta = Component.getMeta?.(pageProps) ?? ERROR_META;

  return (
    <TooltipPrimitive.Provider>
      {/* Keep outside of SafeAreaProvider, which does not render its children on the server. */}
      <PageMeta {...meta} />
      <QuickSearchStateProvider>
        <CustomAppearanceProvider>
          <BookmarksProvider>
            <SafeAreaProvider>
              <Head>
                <meta
                  name="viewport"
                  content="width=device-width,initial-scale=1,minimum-scale=1,maximum-scale=1,viewport-fit=cover"
                />
              </Head>
              <main style={tw`flex flex-1 flex-col`}>
                <Component {...pageProps} />
              </main>
              <Footer />
            </SafeAreaProvider>
          </BookmarksProvider>
        </CustomAppearanceProvider>
      </QuickSearchStateProvider>
    </TooltipPrimitive.Provider>
  );
}

export default Sentry.withProfiler(App);
