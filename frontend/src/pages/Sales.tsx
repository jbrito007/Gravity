import { useState, useEffect } from 'react';
import { Table, Button, Input, message, Row, Col, Card, List, InputNumber, Modal, Select, Statistic, Form, Typography, Avatar, Space } from 'antd';
import { SearchOutlined, ShoppingCartOutlined, DeleteOutlined, CreditCardOutlined, DollarOutlined, PlusOutlined, BankOutlined, FileTextOutlined, UserOutlined, ClockCircleOutlined, AppstoreOutlined, BarsOutlined } from '@ant-design/icons';
import api from '../services/api';
import { Receipt } from '../components/Receipt';
import { useCash } from '../context/CashContext';

const { Option } = Select;
const { Text } = Typography;

interface Product {
    id: string;
    name: string;
    price: number;
    sku: string;
    stock: number;
}

interface CartItem extends Product {
    quantity: number;
    subtotal: number;
}

interface PaymentEntry {
    method: 'CASH' | 'CARD' | 'TRANSFER' | 'CHECK' | 'CREDIT';
    amount: number;
    reference?: string;
}

interface Customer {
    id: string;
    name: string;
}

const Sales = () => {
    const [products, setProducts] = useState<Product[]>([]);
    const [cart, setCart] = useState<CartItem[]>([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [loading, setLoading] = useState(false);

    // Payment State
    const [paymentModalVisible, setPaymentModalVisible] = useState(false);
    const [payments, setPayments] = useState<PaymentEntry[]>([]);
    const [currentMethod, setCurrentMethod] = useState<'CASH' | 'CARD' | 'TRANSFER' | 'CHECK' | 'CREDIT'>('CASH');
    const [currentAmount, setCurrentAmount] = useState<number>(0);
    const [currentReference, setCurrentReference] = useState('');

    // Customer State
    const [customers, setCustomers] = useState<Customer[]>([]);
    const [selectedCustomer, setSelectedCustomer] = useState<string | null>(null);

    const [lastSale, setLastSale] = useState<any>(null);
    const { session } = useCash();

    useEffect(() => {
        fetchProducts();
        fetchCustomers();
    }, []);

    const fetchProducts = async () => {
        setLoading(true);
        try {
            const response = await api.get('/products');
            if (!Array.isArray(response.data)) throw new Error('Invalid products format');

            const productsWithStock = response.data.map((p: any) => ({
                ...p,
                price: Number(p.price),
                stock: Number(p.stock) || 0
            }));
            setProducts(productsWithStock);
        } catch (error) {
            console.error('Fetch error:', error);
            message.error('Failed to load products');
        } finally {
            setLoading(false);
        }
    };

    const fetchCustomers = async () => {
        try {
            const response = await api.get('/customers');
            setCustomers(response.data);
        } catch (error) {
            console.error('Error fetching customers', error);
        }
    };

    const addToCart = (product: Product) => {
        const price = Number(product.price);
        const existingItem = cart.find(item => item.id === product.id);
        if (existingItem) {
            const updatedCart = cart.map(item =>
                item.id === product.id
                    ? { ...item, quantity: item.quantity + 1, subtotal: (item.quantity + 1) * price }
                    : item
            );
            setCart(updatedCart);
        } else {
            setCart([...cart, { ...product, price, quantity: 1, subtotal: price }]);
        }
    };

    const removeFromCart = (productId: string) => {
        setCart(cart.filter(item => item.id !== productId));
    };

    const updateQuantity = (productId: string, quantity: number) => {
        if (quantity <= 0) return;
        setCart(cart.map(item =>
            item.id === productId
                ? { ...item, quantity, subtotal: quantity * Number(item.price) }
                : item
        ));
    };

    const calculateTotal = () => {
        return cart.reduce((sum, item) => sum + item.subtotal, 0);
    };

    const handleCheckout = () => {
        if (!session) {
            message.warning('¡Por favor abra la caja primero!');
            return;
        }
        if (cart.length === 0) {
            message.warning('El carrito está vacío');
            return;
        }

        const total = calculateTotal();
        setPayments([]);
        setCurrentMethod('CASH');
        setCurrentAmount(total);
        setCurrentReference('');
        setPaymentModalVisible(true);
    };

    const addPayment = () => {
        if (currentAmount <= 0) {
            message.warning('Ingrese un monto válido');
            return;
        }

        if (currentMethod === 'CREDIT' && !selectedCustomer) {
            message.error('Debe seleccionar un cliente para ventas a crédito');
            return;
        }

        setPayments([...payments, {
            method: currentMethod,
            amount: currentAmount,
            reference: currentReference
        }]);

        // Auto-calculate remaining
        const total = calculateTotal();
        const paidSoFar = payments.reduce((sum, p) => sum + p.amount, 0) + currentAmount;
        const remaining = Math.max(0, total - paidSoFar);

        setCurrentAmount(remaining);
        setCurrentReference('');
    };

    const removePayment = (index: number) => {
        const newPayments = [...payments];
        newPayments.splice(index, 1);
        setPayments(newPayments);

        const total = calculateTotal();
        const paidSoFar = newPayments.reduce((sum, p) => sum + p.amount, 0);
        setCurrentAmount(Math.max(0, total - paidSoFar));
    };

    const processSale = async () => {
        const total = calculateTotal();
        const totalPaid = payments.reduce((sum, p) => sum + p.amount, 0);

        if (totalPaid < total) {
            message.error(`Falta cubrir el monto total. Restante: $${(total - totalPaid).toFixed(2)}`);
            return;
        }

        setLoading(true);

        const saleData = {
            details: cart.map(item => ({
                productId: item.id,
                quantity: item.quantity,
                unitPrice: item.price
            })),
            payments: payments,
            customerId: selectedCustomer
        };

        try {
            const response = await api.post('/sales', saleData);
            message.success('¡Venta procesada con éxito!');
            setCart([]);
            setPayments([]);
            setSelectedCustomer(null);
            setPaymentModalVisible(false);
            setLastSale(response.data);

            setTimeout(() => {
                window.print();
            }, 500);

            fetchProducts();
        } catch (error: any) {
            console.error('Sale failed:', error);
            message.error(error.response?.data?.message || 'Fallo al procesar la venta');
        } finally {
            setLoading(false);
        }
    };

    const filteredProducts = products.filter(p =>
        p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.sku.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const columns = [
        { title: 'Producto', dataIndex: 'name', key: 'name' },
        { title: 'Precio', dataIndex: 'price', key: 'price', render: (val: number) => `$${Number(val).toFixed(2)}` },
        {
            title: 'Cant', key: 'quantity', render: (_: any, record: CartItem) => (
                <InputNumber min={1} value={record.quantity} onChange={(val) => updateQuantity(record.id, Number(val) || 1)} />
            )
        },
        { title: 'Subtotal', dataIndex: 'subtotal', key: 'subtotal', render: (val: number) => `$${Number(val).toFixed(2)}` },
        {
            title: 'Acción', key: 'action', render: (_: any, record: CartItem) => (
                <Button type="text" danger icon={<DeleteOutlined />} onClick={() => removeFromCart(record.id)} />
            )
        },
    ];

    const totalSale = calculateTotal();
    const totalPaid = payments.reduce((sum, p) => sum + p.amount, 0);
    const change = Math.max(0, totalPaid - totalSale);
    const missing = Math.max(0, totalSale - totalPaid);

    const getMethodIcon = (method: string) => {
        switch (method) {
            case 'CASH': return <DollarOutlined />;
            case 'CARD': return <CreditCardOutlined />;
            case 'TRANSFER': return <BankOutlined />;
            case 'CHECK': return <FileTextOutlined />;
            case 'CREDIT': return <ClockCircleOutlined style={{ color: 'orange' }} />;
            default: return <DollarOutlined />;
        }
    };

    const getMethodName = (method: string) => {
        const names: any = { 'CASH': 'Efectivo', 'CARD': 'Tarjeta', 'TRANSFER': 'Transferencia', 'CHECK': 'Cheque', 'CREDIT': 'Crédito' };
        return names[method] || method;
    };

    const [viewMode, setViewMode] = useState<'GRID' | 'LIST'>('GRID');

    const productColumns = [
        { title: 'Nombre', dataIndex: 'name', key: 'name' },
        { title: 'SKU', dataIndex: 'sku', key: 'sku' },
        {
            title: 'Stock',
            dataIndex: 'stock',
            key: 'stock',
            render: (val: number) => (
                <span className={val < 5 ? 'text-red-500 font-bold' : ''}>
                    {val}
                </span>
            )
        },
        { title: 'Precio', dataIndex: 'price', key: 'price', render: (val: number) => `$${Number(val).toFixed(2)}` },
        {
            title: 'Acción',
            key: 'action',
            render: (_: any, record: Product) => (
                <Button
                    type="primary"
                    size="small"
                    icon={<PlusOutlined />}
                    onClick={() => addToCart(record)}
                />
            )
        }
    ];

    return (
        <div className="h-full flex flex-col">
            <Row gutter={16} className="h-full">
                <Col span={14} className="h-full flex flex-col">
                    <Card
                        title={
                            <div className="flex justify-between items-center">
                                <span>Productos</span>
                                <Space>
                                    <Button
                                        type={viewMode === 'GRID' ? 'primary' : 'default'}
                                        icon={<AppstoreOutlined />}
                                        onClick={() => setViewMode('GRID')}
                                    />
                                    <Button
                                        type={viewMode === 'LIST' ? 'primary' : 'default'}
                                        icon={<BarsOutlined />}
                                        onClick={() => setViewMode('LIST')}
                                    />
                                </Space>
                            </div>
                        }
                        className="h-full flex flex-col"
                        bodyStyle={{ flex: 1, overflowY: 'auto' }}
                    >
                        <div className="flex gap-4 mb-4">
                            <Input
                                placeholder="Buscar por nombre o SKU..."
                                prefix={<SearchOutlined />}
                                className="flex-1"
                                onChange={e => setSearchTerm(e.target.value)}
                            />
                            {!session && (
                                <div className="bg-red-100 text-red-700 px-4 py-2 rounded flex items-center font-bold">
                                    CAJA CERRADA
                                </div>
                            )}
                        </div>
                        {viewMode === 'GRID' ? (
                            <List
                                grid={{ gutter: 16, column: 3 }}
                                dataSource={filteredProducts}
                                loading={loading}
                                rowKey="id"
                                renderItem={item => (
                                    <List.Item>
                                        <Card
                                            hoverable
                                            size="small"
                                            onClick={() => addToCart(item)}
                                            className="cursor-pointer transition-all hover:border-blue-500"
                                        >
                                            <Card.Meta
                                                title={<span className="text-sm font-bold">{item.name}</span>}
                                                description={
                                                    <div>
                                                        <div className="text-xs text-gray-500">{item.sku}</div>
                                                        <div className="flex justify-between items-center mt-1">
                                                            <div className="text-green-600 font-bold">${Number(item.price).toFixed(2)}</div>
                                                            <div className={`text-xs ${item.stock < 5 ? 'text-red-500 font-bold' : 'text-gray-500'}`}>
                                                                {item.stock === 0 ? 'Agotado' : `${item.stock} disp.`}
                                                            </div>
                                                        </div>
                                                        {item.stock < 5 && item.stock > 0 && (
                                                            <div className="text-xs text-red-500 font-bold mt-1">¡Pocos en stock!</div>
                                                        )}
                                                    </div>
                                                }
                                            />
                                        </Card>
                                    </List.Item>
                                )}
                            />
                        ) : (
                            <Table
                                dataSource={filteredProducts}
                                columns={productColumns}
                                rowKey="id"
                                size="small"
                                pagination={{ pageSize: 10 }}
                                onRow={(record) => ({
                                    onClick: () => addToCart(record),
                                    style: { cursor: 'pointer' }
                                })}
                            />
                        )}
                    </Card>
                </Col>

                <Col span={10} className="h-full flex flex-col">
                    <Card
                        title={<><ShoppingCartOutlined /> Venta Actual</>}
                        className="h-full flex flex-col"
                        bodyStyle={{ display: 'flex', flexDirection: 'column', height: '100%' }}
                    >
                        <div className="mb-4">
                            <Select
                                style={{ width: '100%' }}
                                placeholder="Seleccionar Cliente (Opcional)"
                                value={selectedCustomer}
                                onChange={setSelectedCustomer}
                                allowClear
                                showSearch
                                optionFilterProp="children"
                                size="large"
                                prefix={<UserOutlined />}
                            >
                                {customers.map(c => (
                                    <Option key={c.id} value={c.id}>{c.name}</Option>
                                ))}
                            </Select>
                        </div>
                        <div className="flex-1 overflow-auto mb-4">
                            <Table
                                columns={columns}
                                dataSource={cart}
                                pagination={false}
                                rowKey="id"
                                size="small"
                            />
                        </div>

                        <div className="border-t pt-4 mt-auto">
                            <div className="flex justify-between items-center mb-4 text-xl font-bold">
                                <span>Total:</span>
                                <span>${totalSale.toFixed(2)}</span>
                            </div>
                            <Button
                                type="primary"
                                size="large"
                                block
                                icon={<DollarOutlined />}
                                onClick={handleCheckout}
                                disabled={cart.length === 0 || !session}
                                danger={!session}
                            >
                                {session ? 'Procesar Pago' : 'Caja Cerrada'}
                            </Button>
                        </div>
                    </Card>
                </Col>
            </Row>

            <Modal
                title="Procesar Pago"
                open={paymentModalVisible}
                onOk={processSale}
                onCancel={() => setPaymentModalVisible(false)}
                okText="Completar Venta"
                cancelText="Cancelar"
                confirmLoading={loading}
                width={600}
                okButtonProps={{ disabled: missing > 0 }}
            >
                <Row gutter={16}>
                    <Col span={12}>
                        <div className="mb-4 text-center p-4 bg-gray-50 rounded">
                            <Statistic title="Total a Pagar" value={totalSale} precision={2} prefix="$" />
                            {missing > 0 ? (
                                <Text type="danger" strong>Faltante: ${missing.toFixed(2)}</Text>
                            ) : (
                                <Text type="success" strong>Cambio: ${change.toFixed(2)}</Text>
                            )}
                        </div>

                        <List
                            size="small"
                            header={<div>Pagos Agregados</div>}
                            bordered
                            dataSource={payments}
                            renderItem={(item, index) => (
                                <List.Item
                                    actions={[<Button type="text" danger size="small" icon={<DeleteOutlined />} onClick={() => removePayment(index)} />]}
                                >
                                    <List.Item.Meta
                                        avatar={
                                            <Avatar icon={getMethodIcon(item.method)} style={{ backgroundColor: item.method === 'CREDIT' ? '#faad14' : '#1890ff' }} />
                                        }
                                        title={getMethodName(item.method)}
                                        description={item.reference ? `Ref: ${item.reference}` : undefined}
                                    />
                                    <div className="font-bold">${item.amount.toFixed(2)}</div>
                                </List.Item>
                            )}
                        />
                    </Col>
                    <Col span={12}>
                        <Card title="Agregar Pago" size="small">
                            <Form layout="vertical">
                                <Form.Item label="Método">
                                    <Select value={currentMethod} onChange={setCurrentMethod}>
                                        <Option value="CASH"><DollarOutlined /> Efectivo</Option>
                                        <Option value="CARD"><CreditCardOutlined /> Tarjeta</Option>
                                        <Option value="TRANSFER"><BankOutlined /> Transferencia</Option>
                                        <Option value="CHECK"><FileTextOutlined /> Cheque</Option>
                                        <Option value="CREDIT"><ClockCircleOutlined /> Crédito</Option>
                                    </Select>
                                </Form.Item>

                                <Form.Item label="Referencia (Opcional)">
                                    <Input
                                        value={currentReference}
                                        onChange={e => setCurrentReference(e.target.value)}
                                        placeholder="Núm. cheque / operación"
                                        disabled={currentMethod === 'CASH' || currentMethod === 'CREDIT'}
                                    />
                                </Form.Item>

                                <Form.Item label="Monto">
                                    <InputNumber
                                        style={{ width: '100%' }}
                                        value={currentAmount}
                                        onChange={(val) => setCurrentAmount(val || 0)}
                                        min={0}
                                        prefix="$"
                                    />
                                </Form.Item>

                                <Button type="dashed" block icon={<PlusOutlined />} onClick={addPayment}>
                                    Agregar Pago
                                </Button>

                                {currentMethod === 'CREDIT' && !selectedCustomer && (
                                    <div className="text-orange-500 text-xs mt-2">
                                        * Requiere seleccionar cliente
                                    </div>
                                )}
                            </Form>
                        </Card>
                    </Col>
                </Row>
            </Modal>

            <Receipt sale={lastSale} />
        </div>
    );
};

export default Sales;
