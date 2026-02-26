import { useState, useEffect } from 'react';
import { Table, Card, Button, Input, Space, Tag } from 'antd';
import { SearchOutlined, EyeOutlined, DollarOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { receivablesService } from '../services/receivables';
import type { Debtor } from '../services/receivables';

const Receivables = () => {
    const [debtors, setDebtors] = useState<Debtor[]>([]);
    const [loading, setLoading] = useState(false);
    const [searchText, setSearchText] = useState('');
    const navigate = useNavigate();

    useEffect(() => {
        fetchDebtors();
    }, []);

    const fetchDebtors = async () => {
        setLoading(true);
        try {
            const data = await receivablesService.getDebtors();
            setDebtors(data);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const filteredDebtors = debtors.filter(d =>
        d.customerName.toLowerCase().includes(searchText.toLowerCase())
    );

    const columns = [
        {
            title: 'Cliente',
            dataIndex: 'customerName',
            key: 'customerName',
            render: (text: string) => <span className="font-medium text-blue-600">{text}</span>
        },
        {
            title: 'Teléfono',
            dataIndex: 'customerPhone',
            key: 'customerPhone',
        },
        {
            title: 'Facturas Pendientes',
            dataIndex: 'pendingInvoicesCount',
            key: 'pendingInvoicesCount',
            render: (val: number) => <Tag color="orange">{val} Pendientes</Tag>
        },
        {
            title: 'Deuda Total',
            dataIndex: 'totalDebt',
            key: 'totalDebt',
            render: (val: number) => <span className="font-bold text-red-600">${Number(val).toFixed(2)}</span>
        },
        {
            title: 'Acciones',
            key: 'actions',
            render: (_: any, record: Debtor) => (
                <Button
                    type="primary"
                    icon={<EyeOutlined />}
                    onClick={() => navigate(`/receivables/${record.customerId}`)}
                >
                    Ver Detalle / Cobrar
                </Button>
            )
        }
    ];

    return (
        <div className="p-4 fade-in">
            <div className="mb-6 flex justify-between items-center">
                <div>
                    <h1 className="text-2xl font-bold flex items-center gap-2">
                        <DollarOutlined /> Cuentas por Cobrar
                    </h1>
                    <p className="text-gray-500">Gestione las deudas y pagos de clientes a crédito.</p>
                </div>
                <div className="text-right">
                    <div className="text-sm text-gray-500">Deuda Total Agregada</div>
                    <div className="text-2xl font-bold text-red-600">
                        ${debtors.reduce((sum, d) => sum + d.totalDebt, 0).toFixed(2)}
                    </div>
                </div>
            </div>

            <Card className="shadow-md">
                <div className="mb-4">
                    <Input
                        prefix={<SearchOutlined />}
                        placeholder="Buscar cliente..."
                        onChange={e => setSearchText(e.target.value)}
                        style={{ maxWidth: 300 }}
                    />
                </div>
                <Table
                    columns={columns}
                    dataSource={filteredDebtors}
                    rowKey="customerId"
                    loading={loading}
                    pagination={{ pageSize: 10 }}
                />
            </Card>
        </div>
    );
};

export default Receivables;
