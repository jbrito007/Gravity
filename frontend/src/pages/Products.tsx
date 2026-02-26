import { useState, useEffect } from 'react';
import { Table, Button, Modal, Form, Input, message, Space, Popconfirm, Select, InputNumber } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, PrinterOutlined, PercentageOutlined, SearchOutlined } from '@ant-design/icons';
import api from '../services/api';

interface Product {
    id: string;
    name: string;
    description: string;
    sku: string;
    price: number;
    cost: number;
    categoryId: string;
    category?: {
        name: string;
    };
}

interface Category {
    id: string;
    name: string;
}

const Products = () => {
    const [products, setProducts] = useState<Product[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);
    const [loading, setLoading] = useState(false);
    const [isModalVisible, setIsModalVisible] = useState(false);
    const [editingProduct, setEditingProduct] = useState<Product | null>(null);
    const [isMarkupModalVisible, setIsMarkupModalVisible] = useState(false);
    const [markupValue, setMarkupValue] = useState<number | null>(null);
    const [searchText, setSearchText] = useState('');
    const [form] = Form.useForm();

    const handleMarkupOk = async () => {
        if (!markupValue) return message.warning('Ingrese un porcentaje válido');
        try {
            await api.post('/products/apply-markup', { percentage: markupValue });
            message.success('Margen global aplicado correctamente a todos los productos');
            setIsMarkupModalVisible(false);
            setMarkupValue(null);
            fetchData();
        } catch (error) {
            message.error('Error al aplicar margen global');
        }
    };

    const fetchData = async () => {
        setLoading(true);
        try {
            const [productsRes, categoriesRes] = await Promise.all([
                api.get('/products'),
                api.get('/categories')
            ]);
            setProducts(productsRes.data);
            setCategories(categoriesRes.data);
        } catch (error) {
            message.error('Failed to load data');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleAdd = () => {
        setEditingProduct(null);
        form.resetFields();
        setIsModalVisible(true);
    };

    const handleEdit = (record: Product) => {
        setEditingProduct(record);
        form.setFieldsValue(record);
        setIsModalVisible(true);
    };

    const handleDelete = async (id: string) => {
        try {
            await api.delete(`/products/${id}`);
            message.success('Producto eliminado');
            fetchData();
        } catch (error) {
            message.error('Error al eliminar producto');
        }
    };

    const handleModalOk = async () => {
        try {
            const values = await form.validateFields();
            if (editingProduct) {
                await api.patch(`/products/${editingProduct.id}`, values);
                message.success('Producto actualizado');
            } else {
                await api.post('/products', values);
                message.success('Producto creado');
            }
            setIsModalVisible(false);
            fetchData();
        } catch (error) {
            console.error('Operation failed:', error);
            message.error('Operación fallida. Revise los datos.');
        }
    };

    const columns = [
        {
            title: 'SKU',
            dataIndex: 'sku',
            key: 'sku',
        },
        {
            title: 'Nombre',
            dataIndex: 'name',
            key: 'name',
        },
        {
            title: 'Categoría',
            dataIndex: ['category', 'name'],
            key: 'category',
        },
        {
            title: 'Precio',
            dataIndex: 'price',
            key: 'price',
            render: (val: number) => `$${Number(val).toFixed(2)}`
        },
        {
            title: 'Costo',
            dataIndex: 'cost',
            key: 'cost',
            render: (val: number) => `$${Number(val).toFixed(2)}`
        },
        {
            title: 'Acciones',
            key: 'actions',
            render: (_: any, record: Product) => (
                <Space size="middle">
                    <Button icon={<EditOutlined />} onClick={() => handleEdit(record)} />
                    <Popconfirm title="¿Está seguro?" onConfirm={() => handleDelete(record.id)} okText="Sí" cancelText="No">
                        <Button icon={<DeleteOutlined />} danger />
                    </Popconfirm>
                </Space>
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
                <h1 className="text-2xl font-bold">Productos</h1>
                <Space>
                    <Input
                        prefix={<SearchOutlined className="text-gray-400" />}
                        placeholder="Buscar por nombre o SKU..."
                        allowClear
                        onChange={(e) => setSearchText(e.target.value)}
                        style={{ width: 250 }}
                    />
                    <Button icon={<PrinterOutlined />} onClick={() => window.print()}>
                        Imprimir
                    </Button>
                    <Button icon={<PercentageOutlined />} onClick={() => setIsMarkupModalVisible(true)}>
                        Aplicar Margen General
                    </Button>
                    <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
                        Agregar Producto
                    </Button>
                </Space>
            </div>
            <Table
                columns={columns}
                dataSource={filteredProducts}
                rowKey="id"
                loading={loading}
            />
            <Modal
                title={editingProduct ? 'Editar Producto' : 'Agregar Producto'}
                open={isModalVisible}
                onOk={handleModalOk}
                onCancel={() => setIsModalVisible(false)}
                okText="Guardar"
                cancelText="Cancelar"
            >
                <Form form={form} layout="vertical">
                    <Form.Item
                        name="sku"
                        label="SKU"
                        rules={[{ required: true, message: 'Ingrese SKU' }]}
                    >
                        <Input />
                    </Form.Item>
                    <Form.Item
                        name="name"
                        label="Nombre"
                        rules={[{ required: true, message: 'Ingrese nombre del producto' }]}
                    >
                        <Input />
                    </Form.Item>
                    <Form.Item
                        name="description"
                        label="Descripción"
                    >
                        <Input.TextArea />
                    </Form.Item>
                    <Form.Item
                        name="categoryId"
                        label="Categoría"
                        rules={[{ required: true, message: 'Seleccione una categoría' }]}
                    >
                        <Select>
                            {categories.map(cat => (
                                <Select.Option key={cat.id} value={cat.id}>{cat.name}</Select.Option>
                            ))}
                        </Select>
                    </Form.Item>
                    <div className="grid grid-cols-2 gap-4">
                        <Form.Item
                            name="price"
                            label="Precio"
                            rules={[{ required: true, message: 'Ingrese precio' }]}
                        >
                            <InputNumber style={{ width: '100%' }} min={0} precision={2} prefix="$" />
                        </Form.Item>
                        <Form.Item
                            name="cost"
                            label="Costo"
                            rules={[{ required: true, message: 'Ingrese costo' }]}
                        >
                            <InputNumber style={{ width: '100%' }} min={0} precision={2} prefix="$" />
                        </Form.Item>
                    </div>
                </Form>
            </Modal>

            <Modal
                title="Aplicar Margen Global"
                open={isMarkupModalVisible}
                onOk={handleMarkupOk}
                onCancel={() => setIsMarkupModalVisible(false)}
                okText="Aplicar a Todos"
                cancelText="Cancelar"
            >
                <div className="p-4">
                    <p className="mb-4 text-gray-600">
                        Esta acción calculará un nuevo precio para <b>todos</b> los productos de su inventario, sumando el porcentaje indicado a su <b>costo</b> base.
                    </p>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span className="font-semibold">Margen a aplicar (%):</span>
                        <InputNumber
                            min={0}
                            max={1000}
                            value={markupValue}
                            onChange={(val) => setMarkupValue(val)}
                            style={{ width: '150px' }}
                            placeholder="Ej. 30"
                        />
                    </div>
                </div>
            </Modal>
        </div>
    );
};

export default Products;
