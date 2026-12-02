import { createServiceThunk } from '../../app/createServiceThunk.js';
import * as ordersService from '../../services/ordersService.js';

export const fetchOrders = createServiceThunk('orders/fetch', (_arg, { uid }) => ordersService.listOrders(uid));

/** arg: { lines, source, setup, promoCode, shippingAddress } */
export const placeOrder = createServiceThunk('orders/place', (input, { uid }) =>
  ordersService.placeOrder(uid, input)
);

/** arg: orderId */
export const cancelOrder = createServiceThunk('orders/cancel', (orderId, { uid }) =>
  ordersService.cancelOrder(uid, orderId)
);
