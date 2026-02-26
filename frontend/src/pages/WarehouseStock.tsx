import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Table, Button, Modal, Form, Input, message, InputNumber, Select, Tag } from 'antd';
import { ArrowLeftOutlined, SwapOutlined, SearchOutlined, PrinterOutlined } from '@ant-design/icons';
import api from '../services/api';

interface ProductStock {
    id: string;
    sku: string;
    name: string;
    category?: { name: string };
    stock: number;
    cost: number;
    price: number;
}

const WarehouseStock = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const [products, setProducts] = useState<ProductStock[]>([]);
    const [loading, setLoading] = useState(false);
    const [warehouseName, setWarehouseName] = useState('');
    const [isModalVisible, setIsModalVisible] = useState(false);
    const [selectedProduct, setSelectedProduct] = useState<ProductStock | null>(null);
    const [searchText, setSearchText] = useState('');
    const [form] = Form.useForm();

    const fetchData = async () => {
        setLoading(true);
        try {
            const [whRes, stockRes] = await Promise.all([
                api.get(`/warehouses/${id}`),
                api.get(`/warehouses/${id}/stock`)
            ]);
            setWarehouseName(whRes.data.name);
            setProducts(stockRes.data);
        } catch (error) {
            message.error('Error al cargar inventario');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (id) fetchData();
    }, [id]);

    const handleAdjust = (record: ProductStock) => {
        setSelectedProduct(record);
        form.resetFields();
        form.setFieldsValue({
            productId: record.id,
            warehouseId: id,
            type: 'IN'
        });
        setIsModalVisible(true);
    };

    const handleModalOk = async () => {
        try {
            const values = await form.validateFields();
            const payload = {
                type: values.type,
                warehouseId: id,
                notes: values.notes,
                details: [
                    {
                        productId: selectedProduct?.id,
                        quantity: values.quantity
                    }
                ]
            };

            await api.post('/inventory', payload);
            message.success('Inventario actualizado');
            setIsModalVisible(false);
            fetchData();
        } catch (error) {
            console.error(error);
            message.error('Error al actualizar inventario');
        }
    };

    const columns = [
        {
            title: 'SKU',
            dataIndex: 'sku',
            key: 'sku',
        },
        {
            title: 'Producto',
            dataIndex: 'name',
            key: 'name',
        },
        {
            title: 'Categoría',
            dataIndex: ['category', 'name'],
            key: 'category',
        },
        {
            title: 'Stock Actual',
            dataIndex: 'stock',
            key: 'stock',
            render: (val: number) => (
                <Tag color={val > 0 ? 'green' : 'red'}>{val}</Tag>
            )
        },
        {
            title: 'Acciones',
            key: 'actions',
            render: (_: any, record: ProductStock) => (
                <Button icon={<SwapOutlined />} onClick={() => handleAdjust(record)}>
                    Ajustar
                </Button>
            ),
        },
    ];

    const filteredProducts = products.filter(p =>
        p.name.toLowerCase().includes(searchText.toLowerCase()) ||
        p.sku.toLowerCase().includes(searchText.toLowerCase())
    );

    return (
        <div className="print-section bg-white p-4 rounded min-h-full">
            <div className="flex justify-between items-center mb-4 print:hidden">
                <div className="flex items-center">
                    <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/warehouses')} className="mr-4" />
                    <h1 className="text-2xl font-bold m-0">Inventario: {warehouseName}</h1>
                </div>
                <div className="flex items-center gap-4">
                    <Input
                        prefix={<SearchOutlined className="text-gray-400" />}
                        placeholder="Buscar por nombre o SKU..."
                        allowClear
                        onChange={(e) => setSearchText(e.target.value)}
                        style={{ width: 300 }}
                    />
                    <Button icon={<PrinterOutlined />} onClick={() => window.print()}>
                        Imprimir
                    </Button>
                </div>
            </div>

            <Table
                columns={columns}
                dataSource={filteredProducts}
                rowKey="id"
                loading={loading}
            />

            <Modal
                title={`Ajustar Stock: ${selectedProduct?.name}`}
                open={isModalVisible}
                onOk={handleModalOk}
                onCancel={() => setIsModalVisible(false)}
                okText="Guardar"
                cancelText="Cancelar"
            >
                <Form form={form} layout="vertical">
                    <Form.Item
                        name="type"
                        label="Tipo de Movimiento"
                        rules={[{ required: true }]}
                    >
                        <Select>
                            <Select.Option value="IN">Entrada (Compra/Devolución)</Select.Option>
                            <Select.Option value="OUT">Salida (Venta/Merma)</Select.Option>
                            <Select.Option value="ADJUSTMENT">Ajuste (Inventario Físico)</Select.Option>
                        </Select>
                    </Form.Item>
                    <Form.Item
                        name="quantity"
                        label="Cantidad"
                        rules={[{ required: true, message: 'Ingrese cantidad' }]}
                    >
                        <InputNumber min={0.01} style={{ width: '100%' }} />
                    </Form.Item>
                    <Form.Item
                        name="notes"
                        label="Notas"
                    >
                        <Input.TextArea rows={2} />
                    </Form.Item>
                </Form>
            </Modal>
        </div>
    );
};

export default WarehouseStock;
