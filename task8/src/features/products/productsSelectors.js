import { createSelector } from '@reduxjs/toolkit';
import { productsEntitySelectors } from './productsSlice.js';

/* Plain selectors: they only return a part of the state. */
export const selectProductEntities = productsEntitySelectors.selectEntities;
export const selectProductList = (state) => state.products.list;
export const selectProductListIds = (state) => state.products.list.ids;
export const selectIsMutating = (state) => state.products.mutation.pendingCount > 0;
export const selectMutationError = (state) => state.products.mutation.error;

/** Turns ids into product objects and skips products that were deleted. */
export function pickProducts(entities, ids) {
  return ids.map((id) => entities[id]).filter(Boolean);
}

/** Memoized: products of the current catalog page. */
export const selectProductListItems = createSelector(
  [selectProductEntities, selectProductListIds],
  pickProducts
);
