'use client';

import dynamic from 'next/dynamic';

// Atomic components need browser APIs, so the page renders them in the browser only.
const SearchPage = dynamic(() => import('../components/atomic-search-page'), {ssr: false});

export default function Home() {
  return <SearchPage />;
}
