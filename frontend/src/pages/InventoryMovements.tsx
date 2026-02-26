import { useState, useEffect } from 'react';
import { Table, Tag, message } from 'antd';
import api from '../services/api';

interface MovementDetail {
    id: string;
    product: {
        name: string;
        sku: string;
    };
    qty: number;
}

interface InventoryMovement {
    id: string;
    movementType: string;
    referenceType: string;
    createdAt: string;
    notes: string;
    userName: string;
    fromWarehouseName?: string;
    toWarehouseName?: string;
    details: MovementDetail[];
}

const InventoryMovements = () => {
    const [movements, setMovements] = useState<InventoryMovement[]>([]);
    const [loading, setLoading] = useState(false);

    // Filter State
    const [startDate, setStartDate] = useState<string | null>(null);
    const [endDate, setEndDate] = useState<string | null>(null);
    const [type, setType] = useState<string | undefined>(undefined);
    const [warehouseId, setWarehouseId] = useState<string | undefined>(undefined);
    const [productId, setProductId] = useState<string | undefined>(undefined);

    // Master Data
    const [warehouses, setWarehouses] = useState<any[]>([]);
    const [products, setProducts] = useState<any[]>([]);

    const fetchMasterData = async () => {
        try {
            const [wareRes, prodRes] = await Promise.all([
                api.get('/warehouses'),
                api.get('/products')
            ]);
            setWarehouses(wareRes.data);
            setProducts(prodRes.data);
        } catch (error) {
            console.error('Error loading master data');
        }
    };

    const fetchMovements = async () => {
        setLoading(true);
        try {
            const params: any = {};
            if (startDate) params.startDate = startDate;
            if (endDate) params.endDate = endDate;
            if (type) params.type = type;
            if (warehouseId) params.warehouseId = warehouseId;
            if (productId) params.productId = productId;

            const response = await api.get('/inventory', { params });
            setMovements(response.data);
        } catch (error) {
            message.error('Error al cargar movimientos');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchMasterData();
        fetchMovements();
    }, []);

    const handleSearch = () => {
        fetchMovements();
    };

    const handleClear = () => {
        setStartDate(null);
        setEndDate(null);
        setType(undefined);
        setWarehouseId(undefined);
        setProductId(undefined);
        // We need to trigger fetch after state update, but state update is async.
        // A simple way is to call fetch with empty params directly or use useEffect on dependent state (but we want manual search)
        // Let's just refetch with empty object for now to be immediate, though UI won't match perfectly if we don't wait.
        // Better: just reset state and let user click search, or use a separate effect. 
        // For simplicity in this step, I'll reset and immediately fetch with empty params.
        api.get('/inventory').then(res => setMovements(res.data));
    };

    const columns = [
        {
            title: 'Fecha',
            dataIndex: 'createdAt',
            key: 'createdAt',
            render: (date: string) => new Date(date).toLocaleString(),
        },
        {
            title: 'Tipo',
            dataIndex: 'movementType',
            key: 'movementType',
            render: (type: string) => {
                let color = 'blue';
                if (type === 'IN') color = 'green';
                if (type === 'OUT') color = 'red';
                return <Tag color={color}>{type}</Tag>;
            }
        },
        {
            title: 'Ref.',
            dataIndex: 'referenceType',
            key: 'referenceType',
        },
        {
            title: 'Usuario',
            dataIndex: 'userName',
            key: 'userName',
        },
        {
            title: 'Almacén',
            key: 'warehouse',
            render: (_: any, record: InventoryMovement) => {
                if (record.movementType === 'TRANSFER') {
                    return `${record.fromWarehouseName} -> ${record.toWarehouseName}`;
                }
                return record.fromWarehouseName || record.toWarehouseName || '-';
            }
        },
        {
            title: 'Notas',
            dataIndex: 'notes',
            key: 'notes',
        },
    ];

    const expandedRowRender = (record: InventoryMovement) => {
        const detailColumns = [
            { title: 'SKU', dataIndex: ['product', 'sku'], key: 'sku' },
            { title: 'Producto', dataIndex: ['product', 'name'], key: 'name' },
            { title: 'Cantidad', dataIndex: 'qty', key: 'qty', render: (val: number) => Number(val) },
        ];

        return <Table columns={detailColumns} dataSource={record.details} pagination={false} rowKey="id" size="small" />;
    };

    return (
        <div>
            <h1 className="text-2xl font-bold mb-4">Movimientos de Inventario</h1>

            <div className="bg-white p-4 rounded shadow mb-4">
                <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Fecha Inicio</label>
                        <input
                            type="date"
                            className="w-full border rounded p-2"
                            value={startDate || ''}
                            onChange={(e) => setStartDate(e.target.value)}
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Fecha Fin</label>
                        <input
                            type="date"
                            className="w-full border rounded p-2"
                            value={endDate || ''}
                            onChange={(e) => setEndDate(e.target.value)}
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Tipo</label>
                        <select
                            className="w-full border rounded p-2"
                            value={type || ''}
                            onChange={(e) => setType(e.target.value || undefined)}
                        >
                            <option value="">Todos</option>
                            <option value="IN">Entrada (IN)</option>
                            <option value="OUT">Salida (OUT)</option>
                            <option value="TRANSFER">Transferencia</option>
                            <option value="ADJUSTMENT">Ajuste</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Almacén</label>
                        <select
                            className="w-full border rounded p-2"
                            value={warehouseId || ''}
                            onChange={(e) => setWarehouseId(e.target.value || undefined)}
                        >
                            <option value="">Todos</option>
                            {warehouses.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                        </select>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Producto</label>
                        <select
                            className="w-full border rounded p-2"
                            value={productId || ''}
                            onChange={(e) => setProductId(e.target.value || undefined)}
                        >
                            <option value="">Todos</option>
                            {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                        </select>
                    </div>
                </div>
                <div className="flex justify-end space-x-2">
                    <button
                        onClick={handleClear}
                        className="px-4 py-2 border rounded text-gray-600 hover:bg-gray-100"
                    >
                        Limpiar
                    </button>
                    <button
                        onClick={handleSearch}
                        className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                    >
                        Buscar
                    </button>
                </div>
            </div>
            <Table
                columns={columns}
                dataSource={movements}
                rowKey="id"
                loading={loading}
                expandable={{ expandedRowRender }}
            />
        </div>
    );
};

export default InventoryMovements;
