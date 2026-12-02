import type {Pagination} from '@coveo/headless/commerce';
import {useEffect, useState} from 'react';

interface IProductsPerPageProps {
  controller: Pagination;
}

export default function ProductsPerPage(props: IProductsPerPageProps) {
  const {controller} = props;

  const [state, setState] = useState(controller.state);

  const options = [12, 24, 48];

  useEffect(() => {
    controller.subscribe(() => setState(controller.state));
  }, [controller]);

  return (
    <span className="ProductsPerPage" role="radiogroup" aria-labelledby="products-per-page-label">
      <span className="ProductsPerPageLabel" id="products-per-page-label">
        Products per page:
      </span>
      {options.map((pageSize) => {
        const id = `page-size-${pageSize}`;
        return (
          <span key={id}>
            <input
              checked={state.pageSize === pageSize}
              id={id}
              name="pageSize"
              onChange={() => controller.setPageSize(pageSize)}
              type="radio"
              value={pageSize}
            />
            <label className="ProductsPerPageOption" htmlFor={id}>
              {pageSize}
            </label>
          </span>
        );
      })}
    </span>
  );
}
