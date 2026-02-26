import { useState, useEffect } from 'react';
import { Table, Button, Form, Input, Select, InputNumber, message, Card, Typography, Row, Col, Divider, Tag, Space, Popconfirm } from 'antd';
import { PlusOutlined, DeleteOutlined, FileTextOutlined, SaveOutlined, ArrowLeftOutlined, PrinterOutlined, EditOutlined, CloseCircleOutlined } from '@ant-design/icons';
import api from '../services/api';

const { Option } = Select;
const { Title, Text } = Typography;

interface Product {
    id: string;
    name: string;
    sku: string;
    cost: number;
}

interface Supplier {
    id: string;
    name: string;
}

interface PurchaseOrderItem {
    productId: string;
    name: string;
    quantity: number;
    unitCost: number;
    total: number;
}

const PurchaseOrders = () => {
    // View State: 'list' | 'form'
    const [view, setView] = useState<'list' | 'form'>('list');
    const [loading, setLoading] = useState(false);
    const [orders, setOrders] = useState<any[]>([]);

    // Data for Form
    const [products, setProducts] = useState<Product[]>([]);
    const [suppliers, setSuppliers] = useState<Supplier[]>([]);
    const [warehouses, setWarehouses] = useState<any[]>([]);

    // Form State
    const [editingId, setEditingId] = useState<string | null>(null);
    const [selectedSupplier, setSelectedSupplier] = useState<string | undefined>(undefined);
    const [selectedWarehouse, setSelectedWarehouse] = useState<string | undefined>(undefined);
    const [notes, setNotes] = useState('');
    const [expectedDate, setExpectedDate] = useState<string>('');
    const [cart, setCart] = useState<PurchaseOrderItem[]>([]);

    // Item Entry State
    const [selectedProduct, setSelectedProduct] = useState<string | undefined>(undefined);
    const [quantity, setQuantity] = useState<number>(1);
    const [cost, setCost] = useState<number>(0);

    useEffect(() => {
        fetchOrders();
        fetchMasterData();
    }, []);

    const fetchOrders = async () => {
        setLoading(true);
        try {
            const res = await api.get('/purchase-orders');
            setOrders(res.data);
        } catch (error) {
            message.error('Error al cargar órdenes');
        } finally {
            setLoading(false);
        }
    };

    const fetchMasterData = async () => {
        try {
            const [prodRes, suppRes, wareRes] = await Promise.all([
                api.get('/products'),
                api.get('/suppliers'),
                api.get('/warehouses')
            ]);
            setProducts(prodRes.data);
            setSuppliers(suppRes.data);
            setWarehouses(wareRes.data);
        } catch (error) {
            console.error('Failed to load master data');
        }
    };

    const handleProductSelect = (productId: string) => {
        const product = products.find(p => p.id === productId);
        if (product) {
            setSelectedProduct(productId);
            setCost(product.cost || 0);
        }
    };

    const addItem = () => {
        if (!selectedProduct || quantity <= 0) {
            message.warning('Seleccione producto y cantidad válida');
            return;
        }
        const product = products.find(p => p.id === selectedProduct);
        if (!product) return;

        const newItem: PurchaseOrderItem = {
            productId: product.id,
            name: product.name,
            quantity,
            unitCost: cost,
            total: quantity * cost
        };

        setCart([...cart, newItem]);
        setSelectedProduct(undefined);
        setQuantity(1);
        setCost(0);
    };

    const removeItem = (index: number) => {
        const newCart = [...cart];
        newCart.splice(index, 1);
        setCart(newCart);
    };

    const calculateTotal = () => {
        return cart.reduce((sum, item) => sum + item.total, 0);
    };

    const handleSubmit = async () => {
        if (!selectedSupplier) {
            message.error('Seleccione proveedor');
            return;
        }
        if (cart.length === 0) {
            message.error('El carrito está vacío');
            return;
        }

        const payload = {
            supplierId: selectedSupplier,
            warehouseId: selectedWarehouse,
            notes,
            expectedDate: expectedDate || null,
            details: cart.map(item => ({
                productId: item.productId,
                quantity: item.quantity,
                unitCost: item.unitCost
            }))
        };

        setLoading(true);
        try {
            if (editingId) {
                await api.patch(`/purchase-orders/${editingId}`, payload); // Assuming update endpoint exists and works
                message.success('Orden actualizada');
            } else {
                await api.post('/purchase-orders', payload);
                message.success('Orden creada');
            }
            setView('list');
            fetchOrders();
            resetForm();
        } catch (error: any) {
            message.error(error.response?.data?.message || 'Error al guardar');
        } finally {
            setLoading(false);
        }
    };

    const resetForm = () => {
        setEditingId(null);
        setSelectedSupplier(undefined);
        setSelectedWarehouse(undefined);
        setNotes('');
        setExpectedDate('');
        setCart([]);
    };

    const handleEdit = (record: any) => {
        if (record.status !== 'DRAFT') {
            message.warning('Solo se pueden editar órdenes en borrador');
            return;
        }
        setEditingId(record.id);
        setSelectedSupplier(record.supplierId);
        setSelectedWarehouse(record.warehouseId);
        setNotes(record.notes || '');
        setExpectedDate(record.expectedDate ? new Date(record.expectedDate).toISOString().split('T')[0] : '');
        setCart(record.details.map((d: any) => ({
            productId: d.productId,
            name: d.product?.name || 'Producto',
            quantity: Number(d.qty),
            unitCost: Number(d.unitCost),
            total: Number(d.lineTotal)
        })));
        setView('form');
    };

    const handleCancel = async (id: string) => {
        setLoading(true);
        try {
            await api.patch(`/purchase-orders/${id}`, { status: 'CANCELED' });
            message.success('Orden anulada correctamente');
            fetchOrders();
        } catch (error: any) {
            message.error(error.response?.data?.message || 'Error al anular orden');
        } finally {
            setLoading(false);
        }
    };

    const handlePrint = (record: any) => {
        const printWindow = window.open('', '_blank');
        if (!printWindow) return;

        const html = `
            <html>
                <head>
                    <title>Orden de Compra #${record.id.substring(0, 8).toUpperCase()}</title>
                    <style>
                        body { font-family: Arial, sans-serif; padding: 20px; }
                        h1 { text-align: center; }
                        .header { margin-bottom: 20px; }
                        .header div { margin-bottom: 5px; }
                        table { width: 100%; border-collapse: collapse; margin-top: 20px; }
                        th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
                        th { background-color: #f2f2f2; }
                        .totals { margin-top: 20px; text-align: right; }
                        .footer { margin-top: 50px; border-top: 1px solid #ccc; padding-top: 10px; text-align: center; color: #666; }
                    </style>
                </head>
                <body>
                    <h1>Orden de Compra</h1>
                    <div class="header">
                        <div><strong>Orden #:</strong> ${record.id.substring(0, 8).toUpperCase()}</div>
                        <div><strong>Fecha:</strong> ${new Date(record.createdAt).toLocaleDateString()}</div>
                        <div><strong>Proveedor:</strong> ${record.supplier?.name || 'N/A'}</div>
                        <div><strong>Almacén:</strong> ${record.warehouse?.name || 'N/A'}</div>
                        <div><strong>Estado:</strong> ${record.status}</div>
                    </div>

                    <table>
                        <thead>
                            <tr>
                                <th>Producto</th>
                                <th>Cantidad</th>
                                <th>Costo Unit.</th>
                                <th>Total</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${record.details.map((d: any) => `
                                <tr>
                                    <td>${d.product?.name || 'Producto'}</td>
                                    <td>${Number(d.qty)}</td>
                                    <td>$${Number(d.unitCost).toFixed(2)}</td>
                                    <td>$${Number(d.lineTotal).toFixed(2)}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>

                    <div class="totals">
                        <h3>Total: $${Number(record.total).toFixed(2)}</h3>
                    </div>

                    <div class="footer">
                        <p>Notas: ${record.notes || 'Sin notas adicionales'}</p>
                    </div>

                    <script>
                        window.onload = function() { window.print(); }
                    </script>
                </body>
            </html>
        `;

        printWindow.document.write(html);
        printWindow.document.close();
    };

    const columns = [
        { title: '# Orden', dataIndex: 'id', key: 'id', render: (val: string) => val.substring(0, 8).toUpperCase() },
        { title: 'Proveedor', dataIndex: ['supplier', 'name'], key: 'supplier' },
        { title: 'Fecha', dataIndex: 'createdAt', key: 'createdAt', render: (val: string) => new Date(val).toLocaleDateString() },
        {
            title: 'Estado', dataIndex: 'status', key: 'status', render: (status: string) => (
                <Tag color={status === 'COMPLETED' ? 'green' : status === 'DRAFT' ? 'orange' : 'red'}>{status}</Tag>
            )
        },
        { title: 'Total', dataIndex: 'total', key: 'total', render: (val: number) => `$${Number(val).toFixed(2)}` },
        {
            title: 'Acciones',
            key: 'actions',
            render: (_: any, record: any) => (
                <Space>
                    <Button icon={<EditOutlined />} onClick={() => handleEdit(record)} disabled={record.status !== 'DRAFT'} />
                    <Button icon={<PrinterOutlined />} onClick={() => handlePrint(record)} />
                    {record.status === 'DRAFT' && (
                        <Popconfirm
                            title="¿Estás seguro de anular esta orden?"
                            onConfirm={() => handleCancel(record.id)}
                            okText="Sí"
                            cancelText="No"
                        >
                            <Button danger icon={<CloseCircleOutlined />} title="Anular" />
                        </Popconfirm>
                    )}
                </Space>
            )
        }
    ];

    const cartColumns = [
        { title: 'Producto', dataIndex: 'name', key: 'name' },
        { title: 'Cant', dataIndex: 'quantity', key: 'quantity' },
        { title: 'Costo', dataIndex: 'unitCost', key: 'unitCost', render: (val: number) => `$${Number(val).toFixed(2)}` },
        { title: 'Total', dataIndex: 'total', key: 'total', render: (val: number) => `$${Number(val).toFixed(2)}` },
        {
            title: 'Acción',
            key: 'action',
            render: (_: any, __: any, index: number) => (
                <Button type="text" danger icon={<DeleteOutlined />} onClick={() => removeItem(index)} />
            )
        }
    ];

    if (view === 'list') {
        return (
            <div className="p-4">
                <div className="flex justify-between items-center mb-4">
                    <Title level={2}><FileTextOutlined /> Órdenes de Compra</Title>
                    <Button type="primary" icon={<PlusOutlined />} onClick={() => { resetForm(); setView('form'); }}>Nueva Orden</Button>
                </div>
                <Table dataSource={orders} columns={columns} rowKey="id" loading={loading} />
            </div>
        );
    }

    return (
        <div className="h-full flex flex-col p-4">
            <div className="flex items-center mb-4">
                <Button icon={<ArrowLeftOutlined />} onClick={() => setView('list')} className="mr-4" />
                <Title level={2} className="m-0">{editingId ? 'Editar Orden' : 'Nueva Orden de Compra'}</Title>
            </div>

            <Row gutter={16} className="flex-1">
                <Col span={8}>
                    <Card title="Datos Generales" className="mb-4">
                        <Form layout="vertical">
                            <Form.Item label="Proveedor" required>
                                <Select value={selectedSupplier} onChange={setSelectedSupplier} placeholder="Seleccionar..." showSearch optionFilterProp="children">
                                    {suppliers.map(s => <Option key={s.id} value={s.id}>{s.name}</Option>)}
                                </Select>
                            </Form.Item>
                            <Form.Item label="Almacén Sugerido">
                                <Select value={selectedWarehouse} onChange={setSelectedWarehouse} placeholder="Opcional" allowClear>
                                    {warehouses.map(w => <Option key={w.id} value={w.id}>{w.name}</Option>)}
                                </Select>
                            </Form.Item>
                            <Form.Item label="Fecha Esperada">
                                <Input type="date" value={expectedDate} onChange={e => setExpectedDate(e.target.value)} />
                            </Form.Item>
                            <Form.Item label="Notas">
                                <Input.TextArea value={notes} onChange={e => setNotes(e.target.value)} rows={2} />
                            </Form.Item>
                        </Form>
                    </Card>

                    <Card title="Agregar Ítem">
                        <Form layout="vertical">
                            <Form.Item label="Producto">
                                <Select value={selectedProduct} onChange={handleProductSelect} showSearch optionFilterProp="children" placeholder="Buscar...">
                                    {products.map(p => <Option key={p.id} value={p.id}>{p.name}</Option>)}
                                </Select>
                            </Form.Item>
                            <Row gutter={16}>
                                <Col span={12}><Form.Item label="Cantidad"><InputNumber min={0.1} value={quantity} onChange={v => setQuantity(v || 0)} style={{ width: '100%' }} /></Form.Item></Col>
                                <Col span={12}><Form.Item label="Costo"><InputNumber min={0} value={cost} onChange={v => setCost(v || 0)} prefix="$" style={{ width: '100%' }} /></Form.Item></Col>
                            </Row>
                            <Button type="dashed" block icon={<PlusOutlined />} onClick={addItem}>Agregar</Button>
                        </Form>
                    </Card>
                </Col>

                <Col span={16} className="h-full flex flex-col">
                    <Card className="flex-1 flex flex-col" bodyStyle={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                        <div className="flex-1 overflow-auto">
                            <Table dataSource={cart} columns={cartColumns} pagination={false} rowKey="productId" locale={{ emptyText: 'Sin ítems' }} />
                        </div>
                        <Divider />
                        <div className="flex justify-between items-center text-2xl font-bold mb-4">
                            <span>Total Estimado:</span>
                            <span>${calculateTotal().toFixed(2)}</span>
                        </div>
                        <Button type="primary" size="large" icon={<SaveOutlined />} block onClick={handleSubmit} loading={loading}>
                            {editingId ? 'Actualizar Orden' : 'Guardar Orden'}
                        </Button>
                    </Card>
                </Col>
            </Row>
        </div>
    );
};

export default PurchaseOrders;
