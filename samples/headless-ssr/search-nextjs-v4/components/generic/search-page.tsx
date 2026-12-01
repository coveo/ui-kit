'use client';

import {useEffect, useState} from 'react';
import {
  type SearchHydratedState,
  type SearchStaticState,
  searchEngineDefinition,
} from '@/lib/generic/engine';
import HydrationMetadataCommon from '../common/hydration-metadata';
import ResultListCommon from '../common/result-list';
import Facet from './facet';
import ParameterManager from './parameter-manager';
import SearchBox from './search-box';
import Tab from './tab';
import {useControllerState} from './use-controller-state';

type Hydration =
  | {staticState: SearchStaticState; hydratedState: SearchHydratedState}
  | {staticState: SearchStaticState; error: unknown};

/**
 * Renders the static state fetched on the server, then hydrates it in the browser by hand, as an
 * application without the React wrapper does (Angular, Vue, plain Node.js).
 *
 * A hydration belongs to the static state it started from. When a new static state arrives (the
 * analytics banner refreshes the page once the visitor answers), the page renders it until its own
 * engine is hydrated, and drops the hydrations it supersedes. A failed hydration is thrown to the
 * nearest error boundary, as the React wrapper's provider does.
 */
export default function SearchPage({staticState}: {staticState: SearchStaticState}) {
  const [hydration, setHydration] = useState<Hydration>();
  const current = hydration?.staticState === staticState ? hydration : undefined;
  const hydratedState = current && 'hydratedState' in current ? current.hydratedState : undefined;

  useEffect(() => {
    let superseded = false;

    searchEngineDefinition.hydrateStaticState(staticState).then(
      (result) => {
        if (!superseded) {
          setHydration({staticState, hydratedState: result});
        }
      },
      (error: unknown) => {
        if (!superseded) {
          setHydration({staticState, error});
        }
      }
    );

    return () => {
      superseded = true;
    };
  }, [staticState]);

  const resultList = useControllerState(
    staticState.controllers.resultList.state,
    hydratedState?.controllers.resultList
  );

  if (current && 'error' in current) {
    throw current.error;
  }

  return (
    <>
      <ParameterManager
        staticState={staticState.controllers.parameterManager.state}
        controller={hydratedState?.controllers.parameterManager}
      />
      <SearchBox
        staticState={staticState.controllers.searchBox.state}
        controller={hydratedState?.controllers.searchBox}
      />
      <div role="group" aria-label="Tabs">
        <Tab
          label="All"
          staticState={staticState.controllers.tabAll.state}
          controller={hydratedState?.controllers.tabAll}
        />
        <Tab
          label="Countries"
          staticState={staticState.controllers.tabCountries.state}
          controller={hydratedState?.controllers.tabCountries}
        />
        <Tab
          label="Videos"
          staticState={staticState.controllers.tabVideos.state}
          controller={hydratedState?.controllers.tabVideos}
        />
      </div>
      <Facet
        title="Author"
        staticState={staticState.controllers.authorFacet.state}
        controller={hydratedState?.controllers.authorFacet}
      />
      <ResultListCommon results={resultList.results} />
      <HydrationMetadataCommon hydrated={!!hydratedState} resultCount={resultList.results.length} />
    </>
  );
}
