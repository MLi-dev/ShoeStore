export type PaymentMethod = "credit_card" | "paypal" | "apple_pay";
export type PaymentStatus = "pending" | "paid" | "failed" | "refunded";
export type OrderStatus =
	| "placed"
	| "paid"
	| "processing"
	| "shipped"
	| "canceled"
	| "returned";

export interface OrderItem {
	productId: string;
	productName: string;
	size: string;
	quantity: number;
	unitPrice: number;
}

export interface Order {
	id: string;
	userId: string;
	items: OrderItem[];
	totalAmount: number;
	paymentMethod: PaymentMethod;
	paymentStatus: PaymentStatus;
	orderStatus: OrderStatus;
	transactionId?: string;
	cancellationReason?: string;
	createdAt: string;
	updatedAt: string;
}
