import type {NextConfig} from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@coveo/atomic-react', '@coveo/atomic'],
  turbopack: {
    // The Atomic search box ships the Stencil runtime, whose lazy loader has an import()
    // that Turbopack can't resolve. Atomic never calls that loader, so the error is safe to ignore.
    ignoreIssue: [
      {path: /@stencil\/core\/internal\/client\/index\.js$/, title: /^Module not found/},
    ],
  },
};

export default nextConfig;
