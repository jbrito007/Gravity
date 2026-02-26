import { useState, useEffect, useRef } from 'react';
import { Table, Tag, message, Button, Modal, DatePicker, Select, Space, InputNumber } from 'antd';
import { PrinterOutlined, SearchOutlined, ClearOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import api from '../services/api';
import { Receipt } from '../components/Receipt';

const { Option } = Select;

interface CashSession {
    id: string;
    openedAt: string;
    closedAt?: string;
    openingAmount: number;
    closingAmountCounted?: number;
    difference?: number;
    status: 'OPEN' | 'CLOSED';
    user: {
        id: string;
        fullName: string;
        username: string;
    };
}

interface User {
    id: string;
    fullName: string;
    username: string;
}

const CashSessions = () => {
    const [sessions, setSessions] = useState<CashSession[]>([]);
    const [loading, setLoading] = useState(false);
    const [reportModalVisible, setReportModalVisible] = useState(false);
    const [reportData, setReportData] = useState<any>(null);
    const [printing, setPrinting] = useState(false);
    const printRef = useRef<HTMLDivElement>(null);

    // Filters
    const [users, setUsers] = useState<User[]>([]);
    const [selectedUser, setSelectedUser] = useState<string | undefined>(undefined);
    const [selectedDate, setSelectedDate] = useState<dayjs.Dayjs | null>(null);

    const fetchSessions = async () => {
        setLoading(true);
        try {
            const params: any = {};
            if (selectedUser) params.userId = selectedUser;
            if (selectedDate) params.date = selectedDate.format('YYYY-MM-DD');

            const response = await api.get('/cash', { params });
            setSessions(response.data);
        } catch (error) {
            message.error('Error al cargar historial de caja');
        } finally {
            setLoading(false);
        }
    };

    const fetchUsers = async () => {
        try {
            const response = await api.get('/users');
            setUsers(response.data);
        } catch (error) {
            console.error('Error fetching users', error);
        }
    };

    useEffect(() => {
        fetchUsers();
    }, []);

    useEffect(() => {
        fetchSessions();
    }, [selectedUser, selectedDate]);

    const handlePrintReport = async (sessionId: string) => {
        setPrinting(true);
        try {
            const res = await api.get(`/cash/${sessionId}/report`);
            setReportData(res.data);
            setReportModalVisible(true);
        } catch (error) {
            message.error('Error al generar reporte');
        } finally {
            setPrinting(false);
        }
    };

    const executePrint = () => {
        const content = printRef.current;
        if (!content) return;

        const printWindow = window.open('', '', 'height=600,width=800');
        if (!printWindow) return;

        printWindow.document.write('<html><head><title>Reporte de Caja</title>');
        printWindow.document.write('<style>body { font-family: monospace; padding: 20px; } .header { text-align: center; margin-bottom: 20px; } .section { margin-bottom: 15px; } .row { display: flex; justify-content: space-between; margin-bottom: 5px; } .total { font-weight: bold; border-top: 1px dashed black; padding-top: 5px; margin-top: 5px; } hr { border: none; border-top: 1px dashed black; } </style>');
        printWindow.document.write('</head><body>');
        printWindow.document.write(content.innerHTML);
        printWindow.document.write('</body></html>');
        printWindow.document.close();
        printWindow.focus();
        printWindow.print();
        printWindow.close();
    };

    const clearFilters = () => {
        setSelectedUser(undefined);
        setSelectedDate(null);
    };

    const [closeModalVisible, setCloseModalVisible] = useState(false);
    const [closingSessionId, setClosingSessionId] = useState<string | null>(null);
    const [closingAmount, setClosingAmount] = useState<number>(0);
    const [closingSessionUserDisplay, setClosingSessionUserDisplay] = useState<string>('');

    const handleCloseClick = (record: CashSession) => {
        setClosingSessionId(record.id);
        const displayName = record.user.fullName || record.user.username || 'Usuario';
        setClosingSessionUserDisplay(displayName);
        setClosingAmount(0);
        setCloseModalVisible(true);
    };

    const handleConfirmClose = async () => {
        if (!closingSessionId) return;
        setLoading(true);
        try {
            await api.post('/cash/close', {
                closingAmount,
                sessionId: closingSessionId
            });
            message.success('Caja cerrada correctamente');
            setCloseModalVisible(false);
            fetchSessions();
        } catch (error: any) {
            message.error(error.response?.data?.message || 'Error al cerrar caja');
        } finally {
            setLoading(false);
        }
    };

    // Receipt & Sales List States
    const [salesModalVisible, setSalesModalVisible] = useState(false);
    const [selectedSessionSales, setSelectedSessionSales] = useState<any[]>([]);
    const [receiptModalVisible, setReceiptModalVisible] = useState(false);
    const [selectedReceipt, setSelectedReceipt] = useState<any>(null);

    const handleViewSales = async (sessionId: string) => {
        setLoading(true);
        try {
            const res = await api.get(`/cash/${sessionId}/report`);
            setSelectedSessionSales(res.data.session.sales);
            setSalesModalVisible(true);
        } catch (error) {
            message.error('Error al cargar ventas');
        } finally {
            setLoading(false);
        }
    };

    const salesColumns = [
        { title: 'Factura', dataIndex: 'invoiceNumber' },
        { title: 'Fecha', dataIndex: 'createdAt', render: (val: string) => dayjs(val).format('DD/MM HH:mm') },
        { title: 'Cliente', dataIndex: ['customer', 'name'], render: (val: string) => val || 'Público General' },
        { title: 'Total', dataIndex: 'total', render: (val: number) => `$${Number(val).toFixed(2)}` },
        {
            title: 'Acciones',
            key: 'action',
            render: (_: any, record: any) => (
                <Button
                    icon={<PrinterOutlined />}
                    size="small"
                    onClick={() => {
                        setSelectedReceipt(record);
                        setReceiptModalVisible(true);
                    }}
                />
            )
        }
    ];

    const columns = [
        {
            title: 'Usuario',
            dataIndex: ['user', 'fullName'],
            key: 'user',
            render: (text: string, record: CashSession) => record.user.fullName || record.user.username
        },
        {
            title: 'Estado',
            dataIndex: 'status',
            key: 'status',
            render: (status: string) => (
                <Tag color={status === 'OPEN' ? 'green' : 'red'}>
                    {status === 'OPEN' ? 'ABIERTA' : 'CERRADA'}
                </Tag>
            )
        },
        {
            title: 'Apertura',
            dataIndex: 'openedAt',
            key: 'openedAt',
            render: (date: string) => new Date(date).toLocaleString(),
        },
        {
            title: 'Cierre',
            dataIndex: 'closedAt',
            key: 'closedAt',
            render: (date: string) => date ? new Date(date).toLocaleString() : '-',
        },
        {
            title: 'Monto Inicial',
            dataIndex: 'openingAmount',
            key: 'openingAmount',
            render: (val: number) => `$${Number(val).toFixed(2)}`,
        },
        {
            title: 'Monto Cierre',
            dataIndex: 'closingAmountCounted',
            key: 'closingAmountCounted',
            render: (val: number) => val ? `$${Number(val).toFixed(2)}` : '-',
        },
        {
            title: 'Diferencia',
            dataIndex: 'difference',
            key: 'difference',
            render: (val: number) => {
                if (val === undefined || val === null) return '-';
                const color = val < 0 ? 'red' : val > 0 ? 'green' : 'gray';
                const num = Number(val);
                return <span style={{ color }}>{num > 0 ? '+' : ''}{num.toFixed(2)}</span>;
            }
        },
        {
            title: 'Detalle',
            key: 'detail',
            render: (_: any, record: CashSession) => (
                <Button
                    size="small"
                    icon={<SearchOutlined />}
                    onClick={() => handleViewSales(record.id)}
                >
                    Ver Ventas
                </Button>
            )
        },
        {
            title: 'Acciones',
            key: 'actions',
            render: (_: any, record: CashSession) => (
                <Space>
                    <Button
                        icon={<PrinterOutlined />}
                        size="small"
                        onClick={() => handlePrintReport(record.id)}
                        loading={printing && record.id === (reportData?.session?.id)}
                    >
                        Imprimir
                    </Button>
                    {record.status === 'OPEN' && (
                        <Button
                            danger
                            size="small"
                            onClick={() => handleCloseClick(record)}
                        >
                            Cerrar
                        </Button>
                    )}
                </Space>
            )
        }
    ];

    return (
        <div>
            {/* ... header ... */}
            <div className="flex justify-between items-center mb-4">
                <h1 className="text-2xl font-bold">Historial de Caja</h1>
                <Space>
                    <Select
                        style={{ width: 200 }}
                        placeholder="Filtrar por Cajero"
                        allowClear
                        value={selectedUser}
                        onChange={setSelectedUser}
                        showSearch
                        optionFilterProp="children"
                    >
                        {users.map(user => (
                            <Option key={user.id} value={user.id}>{user.fullName || user.username}</Option>
                        ))}
                    </Select>
                    <DatePicker
                        placeholder="Filtrar por Fecha"
                        value={selectedDate}
                        onChange={setSelectedDate}
                    />
                    {(selectedUser || selectedDate) && (
                        <Button icon={<ClearOutlined />} onClick={clearFilters}>Limpiar</Button>
                    )}
                </Space>
            </div>

            <Table
                columns={columns}
                dataSource={sessions}
                rowKey="id"
                loading={loading}
            />

            {/* Sales List Modal */}
            <Modal
                title="Ventas de la Sesión"
                open={salesModalVisible}
                onCancel={() => setSalesModalVisible(false)}
                width={800}
                footer={[<Button key="close" onClick={() => setSalesModalVisible(false)}>Cerrar</Button>]}
            >
                <Table
                    dataSource={selectedSessionSales}
                    columns={salesColumns}
                    rowKey="id"
                    pagination={{ pageSize: 5 }}
                    size="small"
                />
            </Modal>

            {/* Receipt Modal */}
            <Modal
                title="Imprimir Recibo"
                open={receiptModalVisible}
                onCancel={() => setReceiptModalVisible(false)}
                footer={[
                    <Button key="close" onClick={() => setReceiptModalVisible(false)}>Cerrar</Button>,
                    <Button key="print" type="primary" icon={<PrinterOutlined />} onClick={() => window.print()}>
                        Imprimir
                    </Button>
                ]}
                width={400}
            >
                <div className="flex justify-center">
                    {selectedReceipt && <Receipt sale={selectedReceipt} />}
                </div>
            </Modal>

            <Modal
                title="Cerrar Caja (Administrador)"
                open={closeModalVisible}
                onOk={handleConfirmClose}
                onCancel={() => setCloseModalVisible(false)}
                okText="Cerrar Caja"
                cancelText="Cancelar"
            >
                <p>
                    Cerrando caja de: <strong>{closingSessionUserDisplay}</strong>
                </p>
                <p>Ingrese el monto final contado en la caja:</p>
                <InputNumber
                    style={{ width: '100%' }}
                    prefix="$"
                    min={0}
                    value={closingAmount}
                    onChange={(val) => setClosingAmount(val || 0)}
                />
            </Modal>

            <Modal
                title="Vista Previa del Reporte"
                open={reportModalVisible}
                onCancel={() => setReportModalVisible(false)}
                footer={[
                    <Button key="close" onClick={() => setReportModalVisible(false)}>Cerrar</Button>,
                    <Button key="print" type="primary" icon={<PrinterOutlined />} onClick={executePrint}>Imprimir</Button>
                ]}
                width={500}
            >
                {/* ... existing modal content ... */}
                {reportData && (
                    <div ref={printRef} style={{ padding: '10px', fontSize: '14px' }}>
                        <div className="header">
                            <h3 style={{ margin: 0 }}>REPORTE DE CAJA</h3>
                            <p style={{ margin: '5px 0' }}>Gravity POS</p>
                            <p style={{ margin: 0 }}>{new Date().toLocaleString()}</p>
                        </div>
                        <hr />
                        <div className="section">
                            <div className="row"><span>Usuario:</span> <span>{reportData.session.user.fullName || reportData.session.user.username}</span></div>
                            <div className="row"><span>Almacén:</span> <span>{reportData.session.warehouse.name}</span></div>
                            <div className="row"><span>Apertura:</span> <span>{new Date(reportData.session.openedAt).toLocaleString()}</span></div>
                            <div className="row"><span>Cierre:</span> <span>{reportData.session.closedAt ? new Date(reportData.session.closedAt).toLocaleString() : 'EN CURSO'}</span></div>
                        </div>
                        <hr />
                        <div className="section">
                            <div className="row"><strong>Monto Inicial:</strong> <span>${Number(reportData.session.openingAmount).toFixed(2)}</span></div>
                        </div>
                        <div className="section">
                            <strong>Ventas por Método:</strong>
                            {Object.entries(reportData.salesByMethod).map(([method, amount]: [string, any]) => (
                                <div key={method} className="row" style={{ paddingLeft: '10px' }}>
                                    <span>{method}:</span>
                                    <span>${Number(amount).toFixed(2)}</span>
                                </div>
                            ))}
                            <div className="row total"><span>Total Ventas:</span> <span>${Number(reportData.totalSales).toFixed(2)}</span></div>
                        </div>
                        <div className="section">
                            <div className="row"><span>Entradas Efectivo:</span> <span>+${Number(reportData.cashIn).toFixed(2)}</span></div>
                            <div className="row"><span>Salidas Efectivo:</span> <span>-${Number(reportData.cashOut).toFixed(2)}</span></div>
                        </div>
                        <div className="section">
                            <strong>Detalle de Ventas:</strong>
                            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', marginTop: '5px' }}>
                                <thead>
                                    <tr style={{ borderBottom: '1px solid black' }}>
                                        <th style={{ textAlign: 'left' }}># Factura</th>
                                        <th style={{ textAlign: 'left' }}>Cliente</th>
                                        <th style={{ textAlign: 'left' }}>Pago</th>
                                        <th style={{ textAlign: 'left' }}>Hora</th>
                                        <th style={{ textAlign: 'right' }}>Total</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {reportData.session.sales.map((sale: any) => (
                                        <tr key={sale.id}>
                                            <td>{sale.invoiceNumber}</td>
                                            <td>{sale.customer?.name || 'Publico General'}</td>
                                            <td style={{ fontSize: '10px' }}>
                                                {sale.payments.map((p: any) => (
                                                    <div key={p.id}>
                                                        {p.method}: ${Number(p.amount).toFixed(2)}
                                                    </div>
                                                ))}
                                            </td>
                                            <td>{new Date(sale.soldAt).toLocaleTimeString()}</td>
                                            <td style={{ textAlign: 'right' }}>${Number(sale.total).toFixed(2)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <hr />
                        <div className="section">
                            <div className="row"><strong>Efectivo Esperado:</strong> <span>${Number(reportData.expectedCash).toFixed(2)}</span></div>
                            {reportData.session.closedAt && (
                                <>
                                    <div className="row"><strong>Efectivo Contado:</strong> <span>${Number(reportData.session.closingAmountCounted).toFixed(2)}</span></div>
                                    <div className="row total" style={{ color: Number(reportData.session.difference) !== 0 ? 'red' : 'black' }}>
                                        <span>Diferencia:</span>
                                        <span>${Number(reportData.session.difference).toFixed(2)}</span>
                                    </div>
                                </>
                            )}
                        </div>
                        <div style={{ textAlign: 'center', marginTop: '30px', borderTop: '1px solid black', width: '200px', marginLeft: 'auto', marginRight: 'auto', paddingTop: '5px' }}>
                            Firma Cajero
                        </div>
                    </div>
                )}
            </Modal>
        </div>
    );
};

export default CashSessions;
