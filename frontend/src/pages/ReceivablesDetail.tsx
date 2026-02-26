import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Table, Card, Button, Tag, Modal, Form, InputNumber, Select, Input, message, Descriptions, Statistic } from 'antd';
import { ArrowLeftOutlined, DollarOutlined, CheckCircleOutlined, FileTextOutlined, PrinterOutlined } from '@ant-design/icons';
import { receivablesService } from '../services/receivables';
import type { PendingSale } from '../services/receivables';
import dayjs from 'dayjs';

const ReceivablesDetail = () => {
    const { customerId } = useParams<{ customerId: string }>();
    const navigate = useNavigate();
    const [invoices, setInvoices] = useState<PendingSale[]>([]);
    const [loading, setLoading] = useState(false);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedInvoice, setSelectedInvoice] = useState<PendingSale | null>(null);
    const [form] = Form.useForm();
    const [submitting, setSubmitting] = useState(false);

    const fetchDetails = useCallback(async () => {
        if (!customerId) return;
        setLoading(true);
        try {
            const data = await receivablesService.getCustomerDebtDetails(customerId);
            setInvoices(data);
        } catch (error) {
            message.error('Error al cargar detalles de deuda');
        } finally {
            setLoading(false);
        }
    }, [customerId]);

    useEffect(() => {
        fetchDetails();
    }, [fetchDetails]);

    const handlePayClick = (invoice: PendingSale) => {
        setSelectedInvoice(invoice);
        form.setFieldsValue({
            amount: invoice.pending, // Suggest full payment
            method: 'CASH'
        });
        setIsModalOpen(true);
    };

    const handlePaymentSubmit = async (values: any) => {
        if (!selectedInvoice) return;
        setSubmitting(true);
        try {
            await receivablesService.registerPayment({
                saleId: selectedInvoice.id,
                ...values
            });
            message.success('Pago registrado exitosamente');
            setIsModalOpen(false);
            fetchDetails(); // Refresh list
        } catch (error: any) {
            message.error(error.response?.data?.message || 'Error al registrar pago');
        } finally {
            setSubmitting(false);
        }
    };

    const totalDebt = invoices.reduce((sum, inv) => sum + Number(inv.pending), 0);

    const columns = [
        {
            title: 'Fecha',
            dataIndex: 'createdAt',
            render: (val: string) => dayjs(val).format('YYYY-MM-DD HH:mm')
        },
        {
            title: 'Factura #',
            dataIndex: 'invoiceNumber',
            render: (val: string) => <span className="font-mono">{val}</span>
        },
        {
            title: 'Total Original',
            dataIndex: 'total',
            render: (val: number) => `$${Number(val).toFixed(2)}`
        },
        {
            title: 'Pagado',
            dataIndex: 'totalPaid',
            render: (val: number) => <span className="text-green-600">${Number(val).toFixed(2)}</span>
        },
        {
            title: 'Pendiente',
            dataIndex: 'pending',
            render: (val: number) => <span className="font-bold text-red-600">${Number(val).toFixed(2)}</span>
        },
        {
            title: 'Acciones',
            key: 'actions',
            render: (_: any, record: PendingSale) => (
                <Button
                    type="primary"
                    size="small"
                    icon={<DollarOutlined />}
                    onClick={() => handlePayClick(record)}
                >
                    Abonar
                </Button>
            )
        }
    ];

    const [receiptModalOpen, setReceiptModalOpen] = useState(false);
    const [selectedReceipt, setSelectedReceipt] = useState<any>(null);
    const [statementOpen, setStatementOpen] = useState(false);
    const [statementData, setStatementData] = useState<any[]>([]);

    const fetchStatement = async () => {
        try {
            const data = await receivablesService.getStatement(customerId!);
            setStatementData(data);
            setStatementOpen(true);
        } catch (error) {
            message.error('Error al cargar estado de cuenta');
        }
    };

    const handlePrintReceipt = (record: any) => {
        setSelectedReceipt(record);
        setReceiptModalOpen(true);
    };

    const statementColumns = [
        { title: 'Fecha', dataIndex: 'date', render: (val: string) => dayjs(val).format('YYYY-MM-DD HH:mm') },
        { title: 'Referencia', dataIndex: 'reference' },
        { title: 'Concepto', dataIndex: 'type', render: (val: string) => val === 'SALE' ? 'Compra' : 'Abono' },
        { title: 'Cargo', dataIndex: 'debit', render: (val: number) => val > 0 ? `$${Number(val).toFixed(2)}` : '-' },
        { title: 'Abono', dataIndex: 'credit', render: (val: number) => val > 0 ? <span className="text-green-600">${Number(val).toFixed(2)}</span> : '-' },
        { title: 'Saldo', dataIndex: 'balance', render: (val: number) => <span className="font-bold">${Number(val).toFixed(2)}</span> },
        {
            title: 'Acciones',
            key: 'action',
            render: (_: any, record: any) => record.type === 'PAYMENT' && (
                <Button
                    size="small"
                    icon={<PrinterOutlined />}
                    onClick={() => handlePrintReceipt(record)}
                    title="Imprimir Recibo"
                />
            )
        }
    ];

    return (
        <div className="p-4 fade-in">
            <div className="flex justify-between items-center mb-4">
                <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/receivables')}>
                    Volver a Lista
                </Button>
                <Button icon={<FileTextOutlined />} onClick={fetchStatement}>
                    Ver Estado de Cuenta
                </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                {/* ... existing cards ... */}
                <Card className="col-span-2">
                    <Statistic
                        title="Deuda Total del Cliente"
                        value={totalDebt}
                        precision={2}
                        prefix="$"
                        valueStyle={{ color: '#cf1322' }}
                    />
                </Card>
                <Card>
                    <Statistic
                        title="Facturas Pendientes"
                        value={invoices.length}
                        prefix={<CheckCircleOutlined />}
                    />
                </Card>
            </div>

            <Card title="Facturas Pendientes de Pago">
                <Table
                    dataSource={invoices}
                    columns={columns}
                    rowKey="id"
                    loading={loading}
                    pagination={false}
                />
            </Card>

            {/* Payment Modal */}
            <Modal
                title={`Registrar Abono a Factura ${selectedInvoice?.invoiceNumber}`}
                open={isModalOpen}
                onCancel={() => setIsModalOpen(false)}
                footer={null}
            >
                <Form
                    form={form}
                    layout="vertical"
                    onFinish={handlePaymentSubmit}
                >
                    <div className="bg-gray-50 p-3 rounded mb-4">
                        <div className="flex justify-between">
                            <span>Total Factura:</span>
                            <strong>${Number(selectedInvoice?.total).toFixed(2)}</strong>
                        </div>
                        <div className="flex justify-between text-red-600">
                            <span>Pendiente:</span>
                            <strong>${Number(selectedInvoice?.pending).toFixed(2)}</strong>
                        </div>
                    </div>

                    <Form.Item
                        name="amount"
                        label="Monto a Abonar"
                        rules={[
                            { required: true, message: 'Ingrese el monto' },
                            ({ getFieldValue }) => ({
                                validator(_, value) {
                                    if (selectedInvoice && value > selectedInvoice.pending + 0.01) {
                                        return Promise.reject('El monto no puede exceder la deuda');
                                    }
                                    return Promise.resolve();
                                },
                            }),
                        ]}
                    >
                        <InputNumber
                            style={{ width: '100%' }}
                            formatter={value => `$ ${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                            parser={value => value!.replace(/\$\s?|(,*)/g, '')}
                        />
                    </Form.Item>

                    <Form.Item
                        name="method"
                        label="Método de Pago"
                        rules={[{ required: true }]}
                    >
                        <Select>
                            <Select.Option value="CASH">Efectivo</Select.Option>
                            <Select.Option value="CARD">Tarjeta</Select.Option>
                            <Select.Option value="TRANSFER">Transferencia</Select.Option>
                            <Select.Option value="CHECK">Cheque</Select.Option>
                        </Select>
                    </Form.Item>

                    <Form.Item name="reference" label="Referencia (Opcional)">
                        <Input placeholder="Núm. de Referencia / Cheque" />
                    </Form.Item>

                    <Form.Item name="notes" label="Notas">
                        <Input.TextArea rows={2} />
                    </Form.Item>

                    <div className="flex justify-end gap-2 mt-4">
                        <Button onClick={() => setIsModalOpen(false)}>Cancelar</Button>
                        <Button type="primary" htmlType="submit" loading={submitting}>
                            Registrar Pago
                        </Button>
                    </div>
                </Form>
            </Modal>

            {/* Statement Modal */}
            <Modal
                title="Estado de Cuenta"
                open={statementOpen}
                onCancel={() => setStatementOpen(false)}
                width={800}
                footer={[
                    <Button key="close" onClick={() => setStatementOpen(false)}>Cerrar</Button>,
                    <Button key="print" type="primary" icon={<PrinterOutlined />} onClick={() => window.print()}>
                        Imprimir
                    </Button>
                ]}
            >
                <div className={receiptModalOpen ? "" : "print-section"}>
                    <div className="hidden print-only mb-4 text-center border-b pb-4">
                        <h2 className="text-2xl font-bold">Estado de Cuenta</h2>
                        <p>{new Date().toLocaleString()}</p>
                    </div>
                    <Table
                        dataSource={statementData}
                        columns={statementColumns}
                        rowKey={(r) => r.date + r.reference}
                        pagination={false}
                        size="small"
                        summary={(pageData) => {
                            const lastBalance = pageData.length > 0 ? pageData[pageData.length - 1].balance : 0;
                            return (
                                <Table.Summary.Row>
                                    <Table.Summary.Cell index={0} colSpan={5} className="text-right font-bold">Saldo Final Pendiente:</Table.Summary.Cell>
                                    <Table.Summary.Cell index={1} className="font-bold text-red-600">${Number(lastBalance).toFixed(2)}</Table.Summary.Cell>
                                </Table.Summary.Row>
                            );
                        }}
                    />
                </div>
            </Modal>

            {/* Receipt Modal */}
            <Modal
                title="Recibo de Pago"
                open={receiptModalOpen}
                onCancel={() => setReceiptModalOpen(false)}
                footer={[
                    <Button key="close" onClick={() => setReceiptModalOpen(false)}>Cerrar</Button>,
                    <Button key="print" type="primary" icon={<PrinterOutlined />} onClick={() => window.print()}>
                        Imprimir Recibo
                    </Button>
                ]}
                width={400}
            >
                {selectedReceipt && (
                    <div className="print-section p-4 border rounded bg-white">
                        <div className="text-center border-b pb-4 mb-4">
                            <h2 className="text-xl font-bold">Recibo de Pago</h2>
                            <p className="text-gray-500">{dayjs(selectedReceipt.date).format('DD/MM/YYYY HH:mm')}</p>
                        </div>

                        <Descriptions column={1} size="small" bordered>
                            <Descriptions.Item label="Monto Abonado">
                                <span className="text-lg font-bold text-green-600">
                                    ${Number(selectedReceipt.credit).toFixed(2)}
                                </span>
                            </Descriptions.Item>
                            <Descriptions.Item label="Método de Pago">
                                {selectedReceipt.method}
                            </Descriptions.Item>
                            <Descriptions.Item label="Referencia">
                                {selectedReceipt.reference || '-'}
                            </Descriptions.Item>
                            {selectedReceipt.notes && (
                                <Descriptions.Item label="Notas">
                                    {selectedReceipt.notes}
                                </Descriptions.Item>
                            )}
                        </Descriptions>

                        <div className="mt-8 pt-4 border-t text-center text-sm text-gray-400">
                            <p>Gracias por su pago</p>
                        </div>
                    </div>
                )}
            </Modal>
        </div>
    );
};

export default ReceivablesDetail;
