import { useState, useEffect } from 'react';
import { Table, Button, Modal, Form, Input, message, Space, Popconfirm, Switch } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import api from '../services/api';

interface Warehouse {
    id: string;
    name: string;
    address: string;
    isActive: boolean;
}

const Warehouses = () => {
    const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
    const [loading, setLoading] = useState(false);
    const [isModalVisible, setIsModalVisible] = useState(false);
    const [editingWarehouse, setEditingWarehouse] = useState<Warehouse | null>(null);
    const [form] = Form.useForm();

    const fetchWarehouses = async () => {
        setLoading(true);
        try {
            const response = await api.get('/warehouses');
            setWarehouses(response.data);
        } catch (error) {
            message.error('Error al cargar almacenes');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchWarehouses();
    }, []);

    const handleAdd = () => {
        setEditingWarehouse(null);
        form.resetFields();
        form.setFieldsValue({ isActive: true });
        setIsModalVisible(true);
    };

    const handleEdit = (record: Warehouse) => {
        setEditingWarehouse(record);
        form.setFieldsValue(record);
        setIsModalVisible(true);
    };

    const handleDelete = async (id: string) => {
        try {
            await api.delete(`/warehouses/${id}`);
            message.success('Almacén eliminado');
            fetchWarehouses();
        } catch (error) {
            message.error('Error al eliminar almacén');
        }
    };

    const handleModalOk = async () => {
        try {
            const values = await form.validateFields();
            if (editingWarehouse) {
                await api.patch(`/warehouses/${editingWarehouse.id}`, values);
                message.success('Almacén actualizado');
            } else {
                await api.post('/warehouses', values);
                message.success('Almacén creado');
            }
            setIsModalVisible(false);
            fetchWarehouses();
        } catch (error) {
            console.error('Operation failed:', error);
            message.error('Operación fallida. Revise los datos.');
        }
    };

    const columns = [
        {
            title: 'Nombre',
            dataIndex: 'name',
            key: 'name',
        },
        {
            title: 'Dirección',
            dataIndex: 'address',
            key: 'address',
        },
        {
            title: 'Estado',
            dataIndex: 'isActive',
            key: 'isActive',
            render: (isActive: boolean) => (
                <span className={isActive ? 'text-green-600' : 'text-red-600'}>
                    {isActive ? 'Activo' : 'Inactivo'}
                </span>
            ),
        },
        {
            title: 'Acciones',
            key: 'actions',
            render: (_: any, record: Warehouse) => (
                <Space size="middle">
                    <Button onClick={() => window.location.href = `/warehouses/${record.id}/stock`}>
                        Inventario
                    </Button>
                    <Button icon={<EditOutlined />} onClick={() => handleEdit(record)} />
                    <Popconfirm title="¿Está seguro?" onConfirm={() => handleDelete(record.id)} okText="Sí" cancelText="No">
                        <Button icon={<DeleteOutlined />} danger />
                    </Popconfirm>
                </Space>
            ),
        },
    ];

    return (
        <div>
            <div className="flex justify-between items-center mb-4">
                <h1 className="text-2xl font-bold">Almacenes</h1>
                <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
                    Agregar Almacén
                </Button>
            </div>
            <Table
                columns={columns}
                dataSource={warehouses}
                rowKey="id"
                loading={loading}
            />
            <Modal
                title={editingWarehouse ? 'Editar Almacén' : 'Agregar Almacén'}
                open={isModalVisible}
                onOk={handleModalOk}
                onCancel={() => setIsModalVisible(false)}
                okText="Guardar"
                cancelText="Cancelar"
            >
                <Form form={form} layout="vertical">
                    <Form.Item
                        name="name"
                        label="Nombre"
                        rules={[{ required: true, message: 'Por favor ingrese el nombre' }]}
                    >
                        <Input />
                    </Form.Item>
                    <Form.Item
                        name="address"
                        label="Dirección"
                    >
                        <Input.TextArea />
                    </Form.Item>
                    <Form.Item
                        name="isActive"
                        label="Activo"
                        valuePropName="checked"
                    >
                        <Switch />
                    </Form.Item>
                </Form>
            </Modal>
        </div>
    );
};

export default Warehouses;
