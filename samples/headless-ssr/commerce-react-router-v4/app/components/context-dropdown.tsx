import {
  loadProductListingActions,
  loadSearchActions,
} from '@coveo/headless-react/ssr-commerce-next';
import {useFetcher} from 'react-router';
import {useCommerceContext, useEngine} from '@/lib/commerce-engine';
import {
  findStorefrontContext,
  storefrontContexts,
  toStorefrontKey,
} from '@/lib/storefront-contexts';

export default function ContextDropdown({useCase}: {useCase?: 'listing' | 'search'}) {
  const {state, methods} = useCommerceContext();
  const engine = useEngine();
  const fetcher = useFetcher();

  const onChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const storefrontContext = findStorefrontContext(e.target.value);
    if (!storefrontContext || !methods || !engine) {
      return;
    }

    methods.setLanguage(storefrontContext.language);
    methods.setCountry(storefrontContext.country);
    methods.setCurrency(storefrontContext.currency);

    // The external system keeps the visitor's choice for the next pages they load.
    fetcher.submit({storefront: e.target.value}, {method: 'post', action: '/context/update'});

    // The products of the page depend on the context: fetch them again.
    if (useCase === 'search') {
      engine.dispatch(loadSearchActions(engine).executeSearch());
    } else if (useCase === 'listing') {
      engine.dispatch(loadProductListingActions(engine).fetchProductListing());
    }
  };

  return (
    <div>
      <label>
        Context:{' '}
        <select value={toStorefrontKey(state)} onChange={onChange} disabled={!methods}>
          {storefrontContexts.map((storefrontContext) => {
            const key = toStorefrontKey(storefrontContext);
            return (
              <option key={key} value={key}>
                {key}
              </option>
            );
          })}
        </select>
      </label>
    </div>
  );
}
