'use client';

import {useHydration, useResultList} from '@/lib/react/engine';
import HydrationMetadataCommon from '../common/hydration-metadata';

export default function HydrationMetadata() {
  const {status} = useHydration();
  const {state} = useResultList();

  return (
    <HydrationMetadataCommon hydrated={status === 'hydrated'} resultCount={state.results.length} />
  );
}
