import { createSelector } from '@reduxjs/toolkit';
import { productsEntitySelectors } from './productsSlice.js';

export const selectProductEntities = productsEntitySelectors.selectEntities;
export const selectProductList = (state) => state.products.list;
const selectProductListIds = (state) => state.products.list.ids;

/** Turns ids into product objects. */
export function pickProducts(entities, ids) {
  return ids.map((id) => entities[id]).filter(Boolean);
}

/** Memoized: products of the current catalog page. */
export const selectProductListItems = createSelector([selectProductEntities, selectProductListIds], pickProducts);
