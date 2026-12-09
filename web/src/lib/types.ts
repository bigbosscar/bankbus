export type Money = number;

export interface Customer {
  customer_id: number;
  name: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  date_of_birth: string | null;
  created_date: string;
  verification_status: string | null;
}

export interface Account {
  account_id: number;
  account_number: string;
  account_type: string;
  balance: Money;
  currency: string;
  open_date: string;
  status: string;
  updated_date?: string;
  card_count?: number;
}

export interface TransactionRow {
  transaction_id: number;
  account_id: number;
  account_number?: string;
  trans_type: string;
  amount: Money;
  trans_date: string;
  description: string | null;
  balance_after: Money;
  status: string;
  reference_number: string | null;
}

export interface CardRow {
  card_id: number;
  account_id: number;
  card_number: string;
  card_type: string;
  expiry_date: string;
  status: string;
  created_date: string;
  account_number?: string;
  currency?: string;
  balance?: Money;
}

export interface LoanRow {
  loan_id: number;
  principal: Money;
  interest_rate: number;
  term_months: number;
  remaining_balance: Money;
  start_date: string;
  status: string;
  payment_count: number;
  last_payment_date: string | null;
  principal_paid: Money;
  interest_paid: Money;
}

export interface LoanPayment {
  loan_payment_id: number;
  payment_amount: Money;
  principal_paid: Money;
  interest_paid: Money;
  payment_date: string;
  status: string;
}

export interface SavingsRow {
  savings_id: number;
  account_id: number;
  saved_amount: Money;
  goal_amount: Money | null;
  interest_rate: number | null;
  start_date: string;
  maturity_date: string | null;
  last_interest_date: string | null;
  status: string;
  account_number?: string;
  currency?: string;
}

export interface Beneficiary {
  beneficiary_id: number;
  beneficiary_name: string;
  account_number: string;
  bank_name: string;
  created_date: string;
}

export interface BillPayment {
  payment_id: number;
  account_id: number;
  bill_type: string;
  provider_name: string | null;
  amount: Money;
  payment_date: string;
  status: string;
  transaction_id: number | null;
  account_number?: string;
}

export interface IncomeRow {
  income_id: number;
  account_id: number;
  income_type: string;
  source_name: string | null;
  amount: Money;
  income_date: string;
  description: string | null;
  status: string;
  account_number?: string;
}

export interface ScheduledPayment {
  scheduled_payment_id: number;
  account_id: number;
  recipient_name: string;
  amount: Money;
  scheduled_date: string;
  frequency: string;
  status: string;
  account_number?: string;
}

export interface NotificationRow {
  notification_id: number;
  notification_type: string;
  message: string;
  created_date: string;
  is_read: boolean;
}

export interface SupportTicket {
  ticket_id: number;
  subject: string;
  message: string;
  created_date: string;
  status: string;
}

export interface TransferRow {
  transfer_id: number;
  amount: Money;
  transfer_date: string;
  description: string | null;
  status: string;
  reference_number: string;
  from_account_number: string;
  to_account_number: string;
  to_customer_name: string;
}

export interface MonthFlow {
  month: string;
  inflow: Money;
  outflow: Money;
}

export interface DashboardData {
  customer: Pick<Customer, 'customer_id' | 'name' | 'email' | 'verification_status'>;
  totals: Record<string, Money>;
  accounts: Account[];
  monthly: MonthFlow[];
  expenses: { category: string; amount: Money }[];
  recentTransactions: TransactionRow[];
  scheduled: ScheduledPayment[];
  unreadNotifications: number;
}

export interface LoginHistoryRow {
  login_history_id: number;
  login_time: string;
  result: string;
  device_info: string | null;
}
