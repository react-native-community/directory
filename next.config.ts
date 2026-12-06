import { withExpo } from '@expo/next-adapter';
import BundleAnalyzer from '@next/bundle-analyzer';
import { type NextConfig } from 'next';
import withPlugins from 'next-compose-plugins';
import withFonts from 'next-fonts';
import withImages from 'next-images';

const PACKAGES_TO_OPTIMIZE = [
  '@expo/html-elements',
  '@react-native-picker/picker',
  '@sentry/*',
  '@shikijs/*',
  '@videojs/*',
  '@visx/*',
  'es-toolkit',
  'es-toolkit/*',
  'node-emoji',
  'react-native',
  'react-native-safe-area-context',
  'react-native-svg',
  'react-native-web',
  'react-shiki',
  'semver',
  'shiki/*',
  'twrnc',
];

const withBundleAnalyzer = BundleAnalyzer({
  enabled: process.env.ANALYZE === 'true',
});

export default withPlugins([withExpo, withImages, withFonts, withBundleAnalyzer], {
  productionBrowserSourceMaps: true,
  reactStrictMode: true,
  poweredByHeader: false,
  devIndicators: false,
  reactCompiler: true,
  agentRules: false,
  images: {
    disableStaticImages: true,
  },
  transpilePackages: PACKAGES_TO_OPTIMIZE,
  logging: {
    browserToTerminal: true,
  },
  experimental: {
    forceSwcTransforms: true,
    webpackBuildWorker: true,
    useTypeScriptCli: true,
    optimizePackageImports: PACKAGES_TO_OPTIMIZE,
    agentUpgrade: false,
  },
  async headers() {
    return [
      {
        source: '/api/libraries',
        headers: [
          { key: 'Access-Control-Allow-Origin', value: '*' },
          { key: 'Access-Control-Allow-Methods', value: 'GET,HEAD' },
        ],
      },
      {
        source: '/fonts/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
      {
        source: '/favicon.:ext',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
      {
        source: '/icon-:name.:ext',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
    ];
  },
} satisfies NextConfig);
