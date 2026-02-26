import api from './api';

export interface Debtor {
    customerId: string;
    customerName: string;
    customerPhone?: string;
    totalDebt: number;
    pendingInvoicesCount: number;
}

export interface PendingSale {
    id: string;
    invoiceNumber: string;
    total: number;
    totalPaid: number;
    pending: number;
    createdAt: string;
    isFullyPaid: boolean;
}

export const receivablesService = {
    getDebtors: async () => {
        const response = await api.get<Debtor[]>('/receivables');
        return response.data;
    },

    getCustomerDebtDetails: async (customerId: string) => {
        const response = await api.get<PendingSale[]>(`/receivables/${customerId}/details`);
        return response.data;
    },

    registerPayment: async (paymentData: { saleId: string; amount: number; method: string; reference?: string; notes?: string }) => {
        const response = await api.post('/receivables/pay', paymentData);
        return response.data;
    },

    getStatement: async (customerId: string) => {
        const response = await api.get(`/receivables/${customerId}/statement`);
        return response.data;
    }
};
