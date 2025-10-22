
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

export interface User {
  name: string;
  phone: string;
  password?: string;
}
