import { createSelector } from '@reduxjs/toolkit';
import { pickProducts, selectProductEntities } from '../products/productsSelectors.js';

export const selectProductDetails = (state) => state.productDetails;

/** The opened product, or null. */
export const selectCurrentProduct = (state) =>
  selectProductEntities(state)[state.productDetails.itemId] ?? null;

/** Memoized: products related to the opened one. */
export const selectRelatedProducts = createSelector(
  [selectProductEntities, (state) => state.productDetails.relatedIds],
  pickProducts
);
