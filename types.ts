
export interface OrderDetails {
  customerName: string;
  phoneNumber: string;
  orderDescription: string;
  address: string;
  price: string;
}

export interface ScannedOrder extends OrderDetails {
  id: string;
  image: string;
}
