import React, { useState, useEffect } from 'react';
import { Card, Col, Row, Statistic, Spin, message, Typography, List, Avatar } from 'antd';
import { DollarOutlined, ShoppingCartOutlined, AppstoreOutlined, AlertOutlined, TrophyOutlined } from '@ant-design/icons';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import api from '../services/api';

const { Title } = Typography;

interface DashboardStats {
    salesToday: number;
    transactionsToday: number;
    totalProducts: number;
    lowStockCount: number;
}

interface ChartData {
    date: string;
    total: number;
}

interface TopProduct {
    name: string;
    qty: number;
    total: number;
}

const Home: React.FC = () => {
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState<DashboardStats | null>(null);
    const [chartData, setChartData] = useState<ChartData[]>([]);
    const [topProducts, setTopProducts] = useState<TopProduct[]>([]);

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        setLoading(true);
        try {
            const end = new Date();
            const start = new Date();
            start.setDate(start.getDate() - 14); // Last 14 days for the chart

            const startDate = start.toISOString();
            const endDate = end.toISOString();

            const [statsRes, chartRes, topRes] = await Promise.all([
                api.get('/reports/dashboard'),
                api.get(`/reports/sales-chart?startDate=${startDate}&endDate=${endDate}`),
                api.get(`/reports/top-products?startDate=${startDate}&endDate=${endDate}`)
            ]);

            setStats(statsRes.data);
            setChartData(chartRes.data);
            setTopProducts(topRes.data);
        } catch (error) {
            console.error("Error fetching dashboard data:", error);
            message.error("Error al cargar las estadísticas del tablero");
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center h-full min-h-[400px]">
                <Spin size="large" tip="Cargando estadísticas..." />
            </div>
        );
    }

    // Format currency
    const formatCurrency = (value: number) => {
        return new Intl.NumberFormat('es-DO', { style: 'currency', currency: 'DOP' }).format(value);
    };

    // Format Date for chart
    const formatDateStr = (dateStr: string) => {
        const date = new Date(dateStr);
        // add offset to display correctly in local time
        const userTimezoneOffset = date.getTimezoneOffset() * 60000;
        const localDate = new Date(date.getTime() + userTimezoneOffset);
        return localDate.toLocaleDateString('es-DO', { month: 'short', day: 'numeric' });
    };

    const formattedChartData = chartData.map(d => ({
        ...d,
        displayDate: formatDateStr(d.date)
    }));

    return (
        <div className="p-4">
            <Title level={2} className="mb-6">Resumen de Hoy</Title>

            {/* Stats Row */}
            <Row gutter={[16, 16]} className="mb-8">
                <Col xs={24} sm={12} lg={6}>
                    <Card bordered={false} className="shadow-sm hover:shadow-md transition-shadow">
                        <Statistic
                            title={<span className="text-gray-500 font-medium">Ventas Hoy</span>}
                            value={stats?.salesToday || 0}
                            precision={2}
                            valueStyle={{ color: '#3f8600', fontWeight: 'bold' }}
                            prefix={<DollarOutlined />}
                            formatter={(val) => formatCurrency(Number(val))}
                        />
                    </Card>
                </Col>
                <Col xs={24} sm={12} lg={6}>
                    <Card bordered={false} className="shadow-sm hover:shadow-md transition-shadow">
                        <Statistic
                            title={<span className="text-gray-500 font-medium">Transacciones Hoy</span>}
                            value={stats?.transactionsToday || 0}
                            valueStyle={{ color: '#1890ff', fontWeight: 'bold' }}
                            prefix={<ShoppingCartOutlined />}
                        />
                    </Card>
                </Col>
                <Col xs={24} sm={12} lg={6}>
                    <Card bordered={false} className="shadow-sm hover:shadow-md transition-shadow">
                        <Statistic
                            title={<span className="text-gray-500 font-medium">Total Productos</span>}
                            value={stats?.totalProducts || 0}
                            valueStyle={{ color: '#722ed1', fontWeight: 'bold' }}
                            prefix={<AppstoreOutlined />}
                        />
                    </Card>
                </Col>
                <Col xs={24} sm={12} lg={6}>
                    <Card bordered={false} className="shadow-sm hover:shadow-md transition-shadow">
                        <Statistic
                            title={<span className="text-gray-500 font-medium">Bajo Stock</span>}
                            value={stats?.lowStockCount || 0}
                            valueStyle={{ color: (stats?.lowStockCount || 0) > 0 ? '#cf1322' : '#3f8600', fontWeight: 'bold' }}
                            prefix={<AlertOutlined />}
                        />
                    </Card>
                </Col>
            </Row>

            <Row gutter={[24, 24]}>
                {/* Chart Column */}
                <Col xs={24} lg={16}>
                    <Card
                        title="Tendencia de Ventas (Últimos 14 días)"
                        bordered={false}
                        className="shadow-sm h-full"
                    >
                        <div style={{ width: '100%', height: 350 }}>
                            <ResponsiveContainer>
                                <AreaChart
                                    data={formattedChartData}
                                    margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
                                >
                                    <defs>
                                        <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#1890ff" stopOpacity={0.8} />
                                            <stop offset="95%" stopColor="#1890ff" stopOpacity={0} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                                    <XAxis dataKey="displayDate" axisLine={false} tickLine={false} tick={{ fill: '#8c8c8c' }} />
                                    <YAxis
                                        axisLine={false}
                                        tickLine={false}
                                        tick={{ fill: '#8c8c8c' }}
                                        tickFormatter={(value) => `$${value >= 1000 ? (value / 1000).toFixed(1) + 'k' : value}`}
                                    />
                                    <Tooltip
                                        formatter={(value: any) => [formatCurrency(Number(value)), 'Ventas']}
                                        labelStyle={{ color: '#262626', fontWeight: 'bold' }}
                                        contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                                    />
                                    <Area
                                        type="monotone"
                                        dataKey="total"
                                        stroke="#1890ff"
                                        strokeWidth={3}
                                        fillOpacity={1}
                                        fill="url(#colorTotal)"
                                        activeDot={{ r: 6, strokeWidth: 0, fill: '#1890ff' }}
                                    />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </Card>
                </Col>

                {/* Top Products Column */}
                <Col xs={24} lg={8}>
                    <Card
                        title={
                            <div className="flex items-center gap-2">
                                <TrophyOutlined className="text-yellow-500" />
                                <span>Productos Más Vendidos</span>
                            </div>
                        }
                        bordered={false}
                        className="shadow-sm h-full"
                        extra={<span className="text-xs text-gray-400">Últimos 14 días</span>}
                    >
                        <List
                            itemLayout="horizontal"
                            dataSource={topProducts}
                            renderItem={(item, index) => (
                                <List.Item className="border-b-0 pb-3 pt-3 first:pt-0">
                                    <List.Item.Meta
                                        avatar={
                                            <Avatar
                                                style={{
                                                    backgroundColor: index === 0 ? '#faad14' : index === 1 ? '#d4b106' : index === 2 ? '#ad8b00' : '#e6f7ff',
                                                    color: index < 3 ? 'white' : '#1890ff'
                                                }}
                                            >
                                                {index + 1}
                                            </Avatar>
                                        }
                                        title={<span className="font-medium text-gray-800">{item.name}</span>}
                                        description={<span className="text-xs text-gray-500">{item.qty} unidades vendidas</span>}
                                    />
                                    <div className="text-right">
                                        <div className="font-bold text-gray-800">{formatCurrency(item.total)}</div>
                                    </div>
                                </List.Item>
                            )}
                            locale={{ emptyText: 'No hay ventas recientes' }}
                        />
                    </Card>
                </Col>
            </Row>
        </div>
    );
};

export default Home;
