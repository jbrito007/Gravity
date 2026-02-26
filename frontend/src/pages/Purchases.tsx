import { useState, useEffect } from 'react';
import { Table, Button, Form, Input, Select, InputNumber, message, Card, Typography, Row, Col, Divider, Modal, Space } from 'antd';
import { PlusOutlined, DeleteOutlined, ShoppingCartOutlined, SaveOutlined, FileTextOutlined, SwapOutlined } from '@ant-design/icons';
import api from '../services/api';

const { Option } = Select;
const { Title } = Typography;

interface Product {
    id: string;
    name: string;
    sku: string;
    price: number; // Selling price
    cost: number; // Last cost
}

interface Supplier {
    id: string;
    name: string;
}

export interface PurchaseItem {
    productId: string;
    name: string;
    quantity: number;
    unitCost: number;
    total: number;
}

const Purchases = () => {
    const [products, setProducts] = useState<Product[]>([]);
    const [suppliers, setSuppliers] = useState<Supplier[]>([]);
    const [warehouses, setWarehouses] = useState<any[]>([]); // Added warehouses state
    const [loading, setLoading] = useState(false);

    // Form State
    const [selectedSupplier, setSelectedSupplier] = useState<string | undefined>(undefined);
    const [selectedWarehouse, setSelectedWarehouse] = useState<string | undefined>(undefined);
    const [invoiceNumber, setInvoiceNumber] = useState('');
    const [cart, setCart] = useState<PurchaseItem[]>([]);

    // Item Entry State
    const [selectedProduct, setSelectedProduct] = useState<string | undefined>(undefined);
    const [quantity, setQuantity] = useState<number>(1);
    const [cost, setCost] = useState<number>(0);

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        setLoading(true);
        try {
            const [prodRes, suppRes, wareRes] = await Promise.all([
                api.get('/products'),
                api.get('/suppliers'),
                api.get('/warehouses')
            ]);
            setProducts(prodRes.data);
            setSuppliers(suppRes.data);
            setWarehouses(wareRes.data);
            if (wareRes.data.length > 0) {
                setSelectedWarehouse(wareRes.data[0].id);
            }
        } catch (error) {
            message.error('Failed to load data');
        } finally {
            setLoading(false);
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

        const newItem: PurchaseItem = {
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

    // PO Loading State
    const [isPOModalVisible, setIsPOModalVisible] = useState(false);
    const [pendingOrders, setPendingOrders] = useState<any[]>([]);
    const [selectedPOId, setSelectedPOId] = useState<string | null>(null);

    const fetchPendingOrders = async () => {
        try {
            const res = await api.get('/purchase-orders');
            // Filter only DRAFT orders
            setPendingOrders(res.data.filter((po: any) => po.status === 'DRAFT'));
            setIsPOModalVisible(true);
        } catch (error) {
            message.error('Error al cargar órdenes');
        }
    };

    const handleLoadPO = (po: any) => {
        setSelectedSupplier(po.supplierId);
        setSelectedWarehouse(po.warehouseId);
        // Map details
        const mappedItems = po.details.map((d: any) => ({
            productId: d.productId,
            name: d.product?.name || 'Producto',
            quantity: Number(d.qty),
            unitCost: Number(d.unitCost),
            total: Number(d.lineTotal)
        }));
        setCart(mappedItems);
        setSelectedPOId(po.id);
        setIsPOModalVisible(false);
        message.success('Orden cargada');
    };

    const handleSubmit = async () => {
        if (!selectedSupplier) {
            message.error('Seleccione un proveedor');
            return;
        }
        if (!selectedWarehouse) {
            message.error('Seleccione un almacén');
            return;
        }
        if (cart.length === 0) {
            message.error('El carrito está vacío');
            return;
        }

        const purchaseData = {
            supplierId: selectedSupplier,
            warehouseId: selectedWarehouse,
            invoiceNumber,
            purchaseOrderId: selectedPOId, // Send PO ID
            details: cart.map(item => ({
                productId: item.productId,
                quantity: item.quantity,
                unitCost: item.unitCost
            }))
        };

        setLoading(true);
        try {
            await api.post('/purchases', purchaseData);
            message.success('Compra registrada exitosamente!');
            // Reset Form
            setCart([]);
            setSelectedSupplier(undefined);
            setInvoiceNumber('');
            setSelectedPOId(null);
        } catch (error: any) {
            message.error(error.response?.data?.message || 'Error al registrar compra');
        } finally {
            setLoading(false);
        }
    };

    const columns = [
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

    const poColumns = [
        { title: 'Orden #', dataIndex: 'id', render: (val: string) => val.substring(0, 8).toUpperCase() },
        { title: 'Proveedor', dataIndex: ['supplier', 'name'] },
        { title: 'Fecha', dataIndex: 'createdAt', render: (val: string) => new Date(val).toLocaleDateString() },
        { title: 'Total', dataIndex: 'total', render: (val: number) => `$${Number(val).toFixed(2)}` },
        {
            title: 'Acción',
            key: 'action',
            render: (_: any, record: any) => (
                <Button type="primary" size="small" onClick={() => handleLoadPO(record)}>Cargar</Button>
            )
        }
    ];

    // History State
    const [view, setView] = useState<'form' | 'list'>('form');
    const [history, setHistory] = useState<any[]>([]);

    const fetchHistory = async () => {
        try {
            const res = await api.get('/purchases');
            setHistory(res.data);
        } catch (error) {
            message.error('Error al cargar historial');
        }
    };

    useEffect(() => {
        if (view === 'list') {
            fetchHistory();
        }
    }, [view]);

    const historyColumns = [
        { title: 'Fecha', dataIndex: 'createdAt', render: (val: string) => new Date(val).toLocaleDateString() },
        { title: 'Proveedor', dataIndex: ['supplier', 'name'] },
        { title: 'Factura', dataIndex: 'invoiceNumber' },
        { title: 'Almacén', dataIndex: ['warehouse', 'name'] },
        { title: 'Total', dataIndex: 'total', render: (val: number) => `$${Number(val).toFixed(2)}` },
        { title: 'Estado', dataIndex: 'status' },
    ];

    return (
        <div className="h-full flex flex-col p-4">
            <div className="flex justify-between items-center mb-4">
                <Title level={2}>
                    <ShoppingCartOutlined /> {view === 'form' ? 'Nueva Entrada de Compra' : 'Historial de Compras'}
                </Title>
                <Space>
                    <Button icon={<SwapOutlined />} onClick={() => setView(view === 'form' ? 'list' : 'form')}>
                        {view === 'form' ? 'Ver Historial' : 'Nueva Compra'}
                    </Button>
                    {view === 'form' && (
                        <Button icon={<FileTextOutlined />} onClick={fetchPendingOrders}>Cargar Orden de Compra</Button>
                    )}
                </Space>
            </div>

            {view === 'list' ? (
                <Card className="flex-1 overflow-auto">
                    <Table dataSource={history} columns={historyColumns} rowKey="id" />
                </Card>
            ) : (
                <Row gutter={16} className="flex-1">
                    {/* ... existing row content ... */}
                    <Col span={8}>
                        <Card title="Detalles de Compra" className="mb-4">
                            <Form layout="vertical">
                                <Form.Item label="Almacén de Destino" required>
                                    <Select
                                        placeholder="Seleccione Almacén"
                                        value={selectedWarehouse}
                                        onChange={setSelectedWarehouse}
                                    >
                                        {warehouses.map(w => <Option key={w.id} value={w.id}>{w.name}</Option>)}
                                    </Select>
                                </Form.Item>
                                <Form.Item label="Proveedor" required>
                                    <Select
                                        showSearch
                                        placeholder="Seleccione Proveedor"
                                        optionFilterProp="children"
                                        value={selectedSupplier}
                                        onChange={setSelectedSupplier}
                                    >
                                        {suppliers.map(s => <Option key={s.id} value={s.id}>{s.name}</Option>)}
                                    </Select>
                                </Form.Item>
                                <Form.Item label="Número de Factura">
                                    <Input value={invoiceNumber} onChange={e => setInvoiceNumber(e.target.value)} placeholder="Ej. FAC-12345" />
                                </Form.Item>
                            </Form>
                        </Card>

                        <Card title="Agregar Ítem">
                            <Form layout="vertical">
                                <Form.Item label="Producto">
                                    <Select
                                        showSearch
                                        placeholder="Seleccione Producto"
                                        optionFilterProp="children"
                                        value={selectedProduct}
                                        onChange={handleProductSelect}
                                    >
                                        {products.map(p => <Option key={p.id} value={p.id}>{p.name} ({p.sku})</Option>)}
                                    </Select>
                                </Form.Item>
                                <Row gutter={16}>
                                    <Col span={12}>
                                        <Form.Item label="Cantidad">
                                            <InputNumber min={0.1} value={quantity} onChange={v => setQuantity(v || 0)} style={{ width: '100%' }} />
                                        </Form.Item>
                                    </Col>
                                    <Col span={12}>
                                        <Form.Item label="Costo Unitario">
                                            <InputNumber min={0} value={cost} onChange={v => setCost(v || 0)} prefix="$" style={{ width: '100%' }} />
                                        </Form.Item>
                                    </Col>
                                </Row>
                                <Button type="dashed" block icon={<PlusOutlined />} onClick={addItem}>Agregar a la Lista</Button>
                            </Form>
                        </Card>
                    </Col>

                    {/* Right: Cart/List */}
                    <Col span={16} className="h-full flex flex-col">
                        <Card className="flex-1 flex flex-col" bodyStyle={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                            <div className="flex-1 overflow-auto">
                                <Table
                                    dataSource={cart}
                                    columns={columns}
                                    pagination={false}
                                    rowKey={(record) => record.productId}
                                    locale={{ emptyText: 'No hay ítems agregados' }}
                                />
                            </div>
                            <Divider />
                            <div className="flex justify-between items-center text-2xl font-bold mb-4">
                                <span>Monto Total:</span>
                                <span>${calculateTotal().toFixed(2)}</span>
                            </div>
                            <Button type="primary" size="large" icon={<SaveOutlined />} block onClick={handleSubmit} loading={loading}>
                                Confirmar Compra (Actualizar Stock)
                            </Button>
                        </Card>
                    </Col>
                </Row>
            )}

            <Modal
                title="Seleccionar Orden de Compra"
                open={isPOModalVisible}
                onCancel={() => setIsPOModalVisible(false)}
                footer={null}
                width={800}
            >
                <Table dataSource={pendingOrders} columns={poColumns} rowKey="id" />
            </Modal>
        </div>
    );
};

export default Purchases;
