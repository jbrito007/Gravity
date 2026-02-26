import { useState, useEffect } from 'react';
import { Table, Button, Modal, Form, Input, message, Space, Popconfirm } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import api from '../services/api';

interface Customer {
    id: string;
    name: string;
    phone: string;
    email: string;
    taxId: string;
    address: string;
}

const Customers = () => {
    const [customers, setCustomers] = useState<Customer[]>([]);
    const [loading, setLoading] = useState(false);
    const [isModalVisible, setIsModalVisible] = useState(false);
    const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
    const [form] = Form.useForm();

    const fetchCustomers = async () => {
        setLoading(true);
        try {
            const response = await api.get('/customers');
            setCustomers(response.data);
        } catch (error) {
            message.error('Error al cargar clientes');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCustomers();
    }, []);

    const handleAdd = () => {
        setEditingCustomer(null);
        form.resetFields();
        setIsModalVisible(true);
    };

    const handleEdit = (record: Customer) => {
        setEditingCustomer(record);
        form.setFieldsValue(record);
        setIsModalVisible(true);
    };

    const handleDelete = async (id: string) => {
        try {
            await api.delete(`/customers/${id}`);
            message.success('Cliente eliminado');
            fetchCustomers();
        } catch (error) {
            message.error('Error al eliminar cliente');
        }
    };

    const handleModalOk = async () => {
        try {
            const values = await form.validateFields();
            if (editingCustomer) {
                await api.patch(`/customers/${editingCustomer.id}`, values);
                message.success('Cliente actualizado');
            } else {
                await api.post('/customers', values);
                message.success('Cliente creado');
            }
            setIsModalVisible(false);
            fetchCustomers();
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
            title: 'Teléfono',
            dataIndex: 'phone',
            key: 'phone',
        },
        {
            title: 'Email',
            dataIndex: 'email',
            key: 'email',
        },
        {
            title: 'RNC/Cedula',
            dataIndex: 'taxId',
            key: 'taxId',
        },
        {
            title: 'Acciones',
            key: 'actions',
            render: (_: any, record: Customer) => (
                <Space size="middle">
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
                <h1 className="text-2xl font-bold">Clientes</h1>
                <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
                    Agregar Cliente
                </Button>
            </div>
            <Table
                columns={columns}
                dataSource={customers}
                rowKey="id"
                loading={loading}
            />
            <Modal
                title={editingCustomer ? 'Editar Cliente' : 'Agregar Cliente'}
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
                    <div className="grid grid-cols-2 gap-4">
                        <Form.Item
                            name="phone"
                            label="Teléfono"
                        >
                            <Input />
                        </Form.Item>
                        <Form.Item
                            name="taxId"
                            label="RNC/Cedula"
                        >
                            <Input />
                        </Form.Item>
                    </div>
                    <Form.Item
                        name="email"
                        label="Email"
                        rules={[{ type: 'email', message: 'Email inválido' }]}
                    >
                        <Input />
                    </Form.Item>
                    <Form.Item
                        name="address"
                        label="Dirección"
                    >
                        <Input.TextArea />
                    </Form.Item>
                </Form>
            </Modal>
        </div>
    );
};

export default Customers;
