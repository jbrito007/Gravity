import { useState, useEffect } from 'react';
import { Table, Button, Modal, Form, Input, message, Popconfirm, Card } from 'antd'; // Removed Row, Col
import { PlusOutlined, EditOutlined, DeleteOutlined, UsergroupAddOutlined } from '@ant-design/icons';
import api from '../services/api';

interface Supplier {
    id: string;
    name: string;
    phone?: string;
    email?: string;
    address?: string;
    isActive: boolean;
}

const Suppliers = () => {
    const [suppliers, setSuppliers] = useState<Supplier[]>([]);
    const [loading, setLoading] = useState(false);
    const [isModalVisible, setIsModalVisible] = useState(false);
    const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
    const [form] = Form.useForm();

    useEffect(() => {
        fetchSuppliers();
    }, []);

    const fetchSuppliers = async () => {
        setLoading(true);
        try {
            const response = await api.get('/suppliers');
            setSuppliers(response.data);
        } catch (error) {
            message.error('Failed to fetch suppliers');
        } finally {
            setLoading(false);
        }
    };

    const handleAdd = () => {
        setEditingSupplier(null);
        form.resetFields();
        setIsModalVisible(true);
    };

    const handleEdit = (record: Supplier) => {
        setEditingSupplier(record);
        form.setFieldsValue(record);
        setIsModalVisible(true);
    };

    const handleDelete = async (id: string) => {
        try {
            await api.delete(`/suppliers/${id}`);
            message.success('Proveedor eliminado');
            fetchSuppliers();
        } catch (error) {
            message.error('Error al eliminar proveedor');
        }
    };

    const handleOk = async () => {
        try {
            const values = await form.validateFields();
            if (editingSupplier) {
                await api.patch(`/suppliers/${editingSupplier.id}`, values);
                message.success('Proveedor actualizado');
            } else {
                await api.post('/suppliers', values);
                message.success('Proveedor creado');
            }
            setIsModalVisible(false);
            fetchSuppliers();
        } catch (error) {
            // Form validation error or API error
        }
    };

    const columns = [
        { title: 'Nombre', dataIndex: 'name', key: 'name' },
        { title: 'Teléfono', dataIndex: 'phone', key: 'phone' },
        { title: 'Email', dataIndex: 'email', key: 'email' },
        { title: 'Dirección', dataIndex: 'address', key: 'address' },
        {
            title: 'Acciones',
            key: 'actions',
            render: (_: any, record: Supplier) => (
                <>
                    <Button icon={<EditOutlined />} onClick={() => handleEdit(record)} style={{ marginRight: 8 }} />
                    <Popconfirm title="¿Está seguro?" onConfirm={() => handleDelete(record.id)} okText="Sí" cancelText="No">
                        <Button icon={<DeleteOutlined />} danger />
                    </Popconfirm>
                </>
            ),
        },
    ];

    return (
        <div className="h-full flex flex-col">
            <Card title={<><UsergroupAddOutlined /> Gestión de Proveedores</>} extra={<Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>Agregar Proveedor</Button>} className="h-full" bodyStyle={{ height: '100%', overflow: 'auto' }}>
                <Table
                    dataSource={suppliers}
                    columns={columns}
                    rowKey="id"
                    loading={loading}
                    pagination={{ pageSize: 10 }}
                />
            </Card>

            <Modal
                title={editingSupplier ? "Editar Proveedor" : "Agregar Proveedor"}
                open={isModalVisible}
                onOk={handleOk}
                onCancel={() => setIsModalVisible(false)}
                okText="Guardar"
                cancelText="Cancelar"
            >
                <Form form={form} layout="vertical">
                    <Form.Item name="name" label="Nombre" rules={[{ required: true, message: 'Nombre requerido' }]}>
                        <Input />
                    </Form.Item>
                    <Form.Item name="phone" label="Teléfono">
                        <Input />
                    </Form.Item>
                    <Form.Item name="email" label="Email" rules={[{ type: 'email' }]}>
                        <Input />
                    </Form.Item>
                    <Form.Item name="address" label="Dirección">
                        <Input.TextArea />
                    </Form.Item>
                </Form>
            </Modal>
        </div>
    );
};

export default Suppliers;
