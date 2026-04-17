export type TicketStatus = 'open' | 'in_progress' | 'resolved' | 'closed'
export type TicketCategory = 'order_issue' | 'return_request' | 'payment_issue' | 'general'

export interface SupportTicket {
  id: string
  userId: string
  orderId?: string
  category: TicketCategory
  subject: string
  message: string
  status: TicketStatus
  createdAt: string
  updatedAt: string
}
