import { useState, useEffect } from 'react';
import { Row, Col, Card, Statistic, Tabs, Table, DatePicker, Button, message, Tag, Spin, Modal } from 'antd';
import { DollarOutlined, WarningOutlined, FileTextOutlined, PrinterOutlined } from '@ant-design/icons';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, BarChart, Bar } from 'recharts';
import api from '../services/api';
import { Receipt } from '../components/Receipt';
import dayjs from 'dayjs';
import { useSettings } from '../context/SettingsContext';

const { RangePicker } = DatePicker;

const Reports = () => {
    const { settings } = useSettings();
    const [dashboardStats, setDashboardStats] = useState<any>(null);
    const [salesData, setSalesData] = useState([]);
    const [inventoryData, setInventoryData] = useState<any>(null);
    const [loading, setLoading] = useState(false);
    const [dateRange, setDateRange] = useState<any>([dayjs().startOf('month'), dayjs().endOf('month')]);

    // New States for Charts
    const [salesChartData, setSalesChartData] = useState([]);
    const [topProductsData, setTopProductsData] = useState([]);
    const [chartsLoading, setChartsLoading] = useState(false);

    // Receipt Printing
    const [printingSale, setPrintingSale] = useState<any>(null);
    const [receiptVisible, setReceiptVisible] = useState(false);

    useEffect(() => {
        fetchDashboard();
        fetchInventory();
    }, []);

    useEffect(() => {
        if (dateRange) {
            fetchSales();
            fetchCharts();
        }
    }, [dateRange]);

    const fetchDashboard = async () => {
        try {
            const res = await api.get('/reports/dashboard');
            setDashboardStats(res.data);
        } catch (error) {
            console.error(error);
        }
    };

    const fetchCharts = async () => {
        console.log('Fetching charts...');
        setChartsLoading(true);
        try {
            const start = dateRange[0].toISOString();
            const end = dateRange[1].toISOString();
            console.log(`Date Range: ${start} - ${end}`);

            const [chartRes, topRes] = await Promise.all([
                api.get(`/reports/sales-chart?startDate=${start}&endDate=${end}`),
                api.get(`/reports/top-products?startDate=${start}&endDate=${end}`)
            ]);

            console.log('Sales Chart Data:', chartRes.data);
            console.log('Top Products Data:', topRes.data);

            setSalesChartData(chartRes.data);
            setTopProductsData(topRes.data);
        } catch (error) {
            console.error('Error fetching charts:', error);
        } finally {
            setChartsLoading(false);
        }
    }

    const fetchSales = async () => {
        setLoading(true);
        try {
            const start = dateRange[0].toISOString();
            const end = dateRange[1].toISOString();
            const res = await api.get(`/reports/sales?startDate=${start}&endDate=${end}`);
            setSalesData(res.data);
        } catch (error) {
            message.error('Failed to load sales');
        } finally {
            setLoading(false);
        }
    };

    const fetchInventory = async () => {
        try {
            const res = await api.get('/reports/inventory');
            setInventoryData(res.data);
        } catch (error) {
            console.error(error);
        }
    };

    // Columns
    // Mobile-friendly columns mapping
    const salesColumns = [
        { title: 'Fecha', dataIndex: 'createdAt', render: (val: string) => dayjs(val).format('YYYY-MM-DD HH:mm') },
        { title: 'Usuario', dataIndex: ['user', 'name'], key: 'user' },
        { title: 'Factura', dataIndex: 'invoiceNumber', render: (val: string) => val || 'N/A' },
        { title: 'Total', dataIndex: 'total', render: (val: number) => `$${Number(val).toFixed(2)}` },
        { title: 'Método', dataIndex: 'paymentMethod', render: (val: string) => <Tag color="blue">{val}</Tag> },
        {
            title: 'Acciones',
            key: 'action',
            render: (_: any, record: any) => (
                <Button
                    icon={<PrinterOutlined />}
                    size="small"
                    onClick={() => {
                        setPrintingSale(record);
                        setReceiptVisible(true);
                    }}
                    title="Imprimir Recibo"
                />
            )
        }
    ];

    const inventoryColumns = [
        { title: 'Producto', dataIndex: 'name' },
        { title: 'SKU', dataIndex: 'sku' },
        { title: 'Costo', dataIndex: 'cost', render: (val: number) => `$${Number(val).toFixed(2)}` },
        { title: 'Precio', dataIndex: 'price', render: (val: number) => `$${Number(val).toFixed(2)}` },
        { title: 'Stock', dataIndex: 'qty', sorter: (a: any, b: any) => a.qty - b.qty },
        { title: 'Valor Total', dataIndex: 'totalValue', render: (val: number) => `$${Number(val).toFixed(2)}` },
    ];

    return (
        <div className={receiptVisible ? "p-4" : "p-4 print-section"}>
            {/* Print Header - Only visible when printing due to CSS */}
            <div className="hidden print-only mb-8 text-center pb-4 border-b">
                <h1 className="text-3xl font-bold">{settings?.name}</h1>
                <p>{settings?.address}</p>
                <p>{settings?.phone}</p>
                <p>RNC/ID: {settings?.taxId}</p>
                <p className="mt-2 text-sm text-gray-500">Reporte Generado: {new Date().toLocaleString()}</p>
            </div>

            <div className="flex justify-between items-center mb-4">
                <h2 className="text-2xl font-bold">Inteligencia de Negocios</h2>
                <div className="flex gap-2">
                    <RangePicker
                        value={dateRange}
                        onChange={(val) => setDateRange(val)}
                        allowClear={false}
                    />
                    <Button icon={<PrinterOutlined />} onClick={() => window.print()}>Imprimir</Button>
                </div>
            </div>

            {/* Top Cards */}
            <Row gutter={16} className="mb-6">
                <Col xs={24} sm={12} md={6}>
                    <Card>
                        <Statistic
                            title="Ventas de Hoy"
                            value={dashboardStats?.salesToday}
                            precision={2}
                            prefix={<DollarOutlined />}
                            valueStyle={{ color: '#3f8600' }}
                        />
                    </Card>
                </Col>
                <Col xs={24} sm={12} md={6}>
                    <Card>
                        <Statistic
                            title="Transacciones de Hoy"
                            value={dashboardStats?.transactionsToday}
                            prefix={<FileTextOutlined />}
                        />
                    </Card>
                </Col>
                <Col xs={24} sm={12} md={6}>
                    <Card>
                        <Statistic
                            title="Alertas de Stock Bajo"
                            value={dashboardStats?.lowStockCount}
                            prefix={<WarningOutlined />}
                            valueStyle={{ color: '#cf1322' }}
                        />
                    </Card>
                </Col>
                <Col xs={24} sm={12} md={6}>
                    <Card>
                        <Statistic
                            title="Valor del Inventario"
                            value={inventoryData?.totalValue}
                            precision={2}
                            prefix="$"
                            valueStyle={{ color: '#1890ff' }}
                        />
                    </Card>
                </Col>
            </Row>

            {/* Charts Section */}
            <Row gutter={16} className="mb-6">
                <Col xs={24} md={16}>
                    <Card title={`Evolución de Ventas (${salesChartData.length} registros)`} loading={chartsLoading}>
                        <div style={{ height: 300, width: '100%' }}>
                            {salesChartData.length > 0 ? (
                                <ResponsiveContainer width="100%" height="100%">
                                    <LineChart data={salesChartData}>
                                        <CartesianGrid strokeDasharray="3 3" />
                                        <XAxis dataKey="date" />
                                        <YAxis tickFormatter={(val) => `RD$${val}`} />
                                        <Tooltip formatter={(value: number) => `RD$${value.toFixed(2)}`} />
                                        <Legend />
                                        <Line type="monotone" dataKey="total" stroke="#1890ff" name="Ventas (RD$)" strokeWidth={2} />
                                    </LineChart>
                                </ResponsiveContainer>
                            ) : (
                                <div className="flex justify-center items-center h-full text-gray-500">
                                    No hay datos para mostrar en este rango de fechas.
                                </div>
                            )}
                        </div>
                    </Card>
                </Col>
                <Col xs={24} md={8}>
                    <Card title={`Top 5 Productos (${topProductsData.length})`} loading={chartsLoading}>
                        <div style={{ height: 300, width: '100%' }}>
                            {topProductsData.length > 0 ? (
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={topProductsData} layout="vertical">
                                        <CartesianGrid strokeDasharray="3 3" />
                                        <XAxis type="number" hide />
                                        <YAxis dataKey="name" type="category" width={100} style={{ fontSize: '10px' }} />
                                        <Tooltip formatter={(value: number) => `RD$${value.toFixed(2)}`} />
                                        <Bar dataKey="total" fill="#82ca9d" name="Ventas (RD$)" label />
                                    </BarChart>
                                </ResponsiveContainer>
                            ) : (
                                <div className="flex justify-center items-center h-full text-gray-500">
                                    No hay datos
                                </div>
                            )}
                        </div>
                    </Card>
                </Col>
            </Row>

            {/* Tabs */}
            <Card>
                <Tabs defaultActiveKey="1" items={[
                    {
                        key: '1',
                        label: 'Detalle de Ventas',
                        children: (
                            <div>
                                <Table
                                    dataSource={salesData}
                                    columns={salesColumns}
                                    rowKey="id"
                                    loading={loading}
                                    summary={(pageData) => {
                                        let total = 0;
                                        pageData.forEach((record: any) => { total += Number(record.total); });
                                        return (
                                            <Table.Summary.Row>
                                                <Table.Summary.Cell index={0} colSpan={3}>Total</Table.Summary.Cell>
                                                <Table.Summary.Cell index={1}>
                                                    <span className="font-bold">${total.toFixed(2)}</span>
                                                </Table.Summary.Cell>
                                                <Table.Summary.Cell index={2} />
                                            </Table.Summary.Row>
                                        );
                                    }}
                                />
                            </div>
                        )
                    },
                    {
                        key: '2',
                        label: 'Inventario Actual',
                        children: (
                            <div>
                                <div className="mb-4 flex justify-between items-center">
                                    <Statistic title="Total de Items en Stock" value={inventoryData?.totalItems} />
                                </div>
                                <Table
                                    dataSource={inventoryData?.details}
                                    columns={inventoryColumns}
                                    rowKey="id"
                                />
                            </div>
                        )
                    }
                ]} />
            </Card>

            <Modal
                title="Imprimir Recibo"
                open={receiptVisible}
                onCancel={() => setReceiptVisible(false)}
                footer={[
                    <Button key="close" onClick={() => setReceiptVisible(false)}>Cerrar</Button>,
                    <Button key="print" type="primary" icon={<PrinterOutlined />} onClick={() => window.print()}>
                        Imprimir
                    </Button>
                ]}
                width={400}
            >
                <div className="flex justify-center">
                    {printingSale && <Receipt sale={printingSale} />}
                </div>
            </Modal>
        </div>
    );
};

export default Reports;
