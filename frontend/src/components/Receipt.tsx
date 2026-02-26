import { forwardRef } from 'react';
import { Typography, Divider } from 'antd';
import { useSettings } from '../context/SettingsContext';
import api from '../services/api';

const { Text, Title } = Typography;

export interface ReceiptProps {
    sale: any; // Using any for flexibility, but ideally Sale type
}

export const Receipt = forwardRef<HTMLDivElement, ReceiptProps>(({ sale }, ref) => {
    const { settings } = useSettings();
    if (!sale) return null;

    return (
        <div ref={ref} style={{ padding: '20px', width: '80mm', fontFamily: 'monospace', fontSize: '12px' }} className="receipt-container">
            <style>
                {`
                    @media print {
                        body * {
                            visibility: hidden;
                        }
                        .receipt-container, .receipt-container * {
                            visibility: visible;
                        }
                        .receipt-container {
                            position: absolute;
                            left: 0;
                            top: 0;
                            width: 100%;
                            height: auto;
                            margin: 0;
                            padding: 0;
                        }
                    }
                `}
            </style>

            <div style={{ textAlign: 'center', marginBottom: '10px' }}>
                {settings?.logoUrl && (
                    <img
                        src={`${api.defaults.baseURL}${settings.logoUrl}`}
                        alt="Logo"
                        style={{ maxHeight: '50px', maxWidth: '100%', marginBottom: '5px', display: 'block', margin: '0 auto' }}
                    />
                )}
                <Title level={4} style={{ margin: 0 }}>{settings?.name || 'Gravity POS'}</Title>
                <Text>{settings?.address || 'Tienda Principal'}</Text><br />
                {settings?.phone && <><Text>Tel: {settings.phone}</Text><br /></>}
                {settings?.taxId && <><Text>RNC/Tax: {settings.taxId}</Text><br /></>}
                <Text>{new Date().toLocaleString()}</Text>
            </div>

            <Divider style={{ margin: '5px 0' }} />

            <div style={{ marginBottom: '5px' }}>
                <Text strong>Factura: {sale.invoiceNumber || 'N/A'}</Text><br />
                <Text>Cliente: {sale.customer?.name || 'Consumidor Final'}</Text>
            </div>

            <Divider style={{ margin: '5px 0' }} />

            <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse' }}>
                <thead>
                    <tr>
                        <th style={{ borderBottom: '1px solid black' }}>Cant</th>
                        <th style={{ borderBottom: '1px solid black' }}>Desc</th>
                        <th style={{ borderBottom: '1px solid black', textAlign: 'right' }}>Total</th>
                    </tr>
                </thead>
                <tbody>
                    {sale.details?.map((item: any, index: number) => (
                        <tr key={index}>
                            <td>{Number(item.qty || item.quantity)}</td>
                            <td>{item.product?.name || 'Producto'}</td>
                            <td style={{ textAlign: 'right' }}>${Number(item.lineTotal || (item.quantity * item.unitPrice)).toFixed(2)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>

            <Divider style={{ margin: '5px 0' }} />

            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <Text strong>TOTAL:</Text>
                <Text strong style={{ fontSize: '14px' }}>${Number(sale.total).toFixed(2)}</Text>
            </div>

            <div style={{ marginBottom: '5px' }}>
                <Text strong>Formas de Pago:</Text>
                {sale.payments?.map((p: any, i: number) => (
                    <div key={i} style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Text>{p.method === 'CASH' ? 'Efectivo' : p.method === 'CARD' ? 'Tarjeta' : p.method === 'TRANSFER' ? 'Transferencia' : p.method === 'CREDIT' ? 'Crédito' : 'Cheque'}:</Text>
                        <Text>${Number(p.amount).toFixed(2)}</Text>
                    </div>
                ))}
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px dashed black', paddingTop: '5px' }}>
                <Text>Cambio:</Text>
                <Text>${Math.max(0, (sale.payments?.reduce((sum: number, p: any) => sum + Number(p.amount), 0) || 0) - Number(sale.total)).toFixed(2)}</Text>
            </div>

            <Divider style={{ margin: '5px 0' }} />

            <div style={{ textAlign: 'center', marginTop: '10px' }}>
                <Text>{settings?.footerMessage || '¡Gracias por su compra!'}</Text><br />
                <Text style={{ fontSize: '10px' }}>Software por Antigravity</Text>
            </div>
        </div>
    );
});
