
import { useEffect, useState } from 'react';
import { Table, Button, Modal, Form, Input, Select, message, Tag, Space, Popconfirm } from 'antd';
import { UserAddOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import api from '../services/api';

const { Option } = Select;

const Users = () => {
    const [users, setUsers] = useState([]);
    const [roles, setRoles] = useState([]);
    const [loading, setLoading] = useState(false);
    const [modalVisible, setModalVisible] = useState(false);
    const [editingUser, setEditingUser] = useState<any>(null);
    const [form] = Form.useForm();

    useEffect(() => {
        fetchUsers();
        fetchRoles();
    }, []);

    const fetchUsers = async () => {
        setLoading(true);
        try {
            const res = await api.get('/users');
            setUsers(res.data);
        } catch (error) {
            message.error('Failed to fetch users');
        } finally {
            setLoading(false);
        }
    };

    const fetchRoles = async () => {
        try {
            const res = await api.get('/roles');
            setRoles(res.data);
        } catch (error) {
            console.error('Failed to fetch roles', error);
        }
    };

    const handleEdit = (record: any) => {
        setEditingUser(record);
        form.setFieldsValue({
            ...record,
            roleIds: record.roles.map((r: any) => r.role.id),
            password: '', // Clear password field for edit
        });
        setModalVisible(true);
    };

    const handleDelete = async (id: string) => {
        try {
            await api.delete(`/ users / ${id} `);
            message.success('Usuario eliminado');
            fetchUsers();
        } catch (error) {
            message.error('Error al eliminar usuario');
        }
    };

    const handleSave = async (values: any) => {
        try {
            if (editingUser) {
                // If password is empty, don't send it
                if (!values.password) {
                    delete values.password;
                }
                await api.patch(`/ users / ${editingUser.id} `, values);
                message.success('Usuario actualizado');
            } else {
                await api.post('/users', values);
                message.success('Usuario creado');
            }
            setModalVisible(false);
            fetchUsers();
            form.resetFields();
            setEditingUser(null);
        } catch (error) {
            message.error('Error al guardar usuario');
        }
    };

    const columns = [
        {
            title: 'Usuario',
            dataIndex: 'username',
            key: 'username',
        },
        {
            title: 'Nombre Completo',
            dataIndex: 'fullName',
            key: 'fullName',
        },
        {
            title: 'Roles',
            key: 'roles',
            render: (_: any, record: any) => (
                <>
                    {record.roles.map((ur: any) => (
                        <Tag color="blue" key={ur.role.id}>
                            {ur.role.name}
                        </Tag>
                    ))}
                </>
            ),
        },
        {
            title: 'Acciones',
            key: 'actions',
            render: (_: any, record: any) => (
                <Space>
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
                <h1 className="text-2xl font-bold">Gestión de Usuarios</h1>
                <Button type="primary" icon={<UserAddOutlined />} onClick={() => {
                    setEditingUser(null);
                    form.resetFields();
                    setModalVisible(true);
                }}>
                    Agregar Usuario
                </Button>
            </div>

            <Table
                dataSource={users}
                columns={columns}
                rowKey="id"
                loading={loading}
            />

            <Modal
                title={editingUser ? 'Editar Usuario' : 'Nuevo Usuario'}
                open={modalVisible}
                onCancel={() => setModalVisible(false)}
                onOk={() => form.submit()}
                destroyOnClose
                okText="Guardar"
                cancelText="Cancelar"
            >
                <Form
                    form={form}
                    layout="vertical"
                    onFinish={handleSave}
                >
                    <Form.Item name="username" label="Usuario" rules={[{ required: true, message: 'Requerido' }]}>
                        <Input />
                    </Form.Item>
                    <Form.Item name="fullName" label="Nombre Completo" rules={[{ required: true, message: 'Requerido' }]}>
                        <Input />
                    </Form.Item>
                    <Form.Item name="email" label="Correo Electrónico">
                        <Input type="email" />
                    </Form.Item>
                    <Form.Item
                        name="password"
                        label={editingUser ? 'Contraseña (Dejar en blanco para mantener actual)' : 'Contraseña'}
                        rules={[{ required: !editingUser, message: 'Contraseña requerida' }]}
                    >
                        <Input.Password />
                    </Form.Item>
                    <Form.Item name="roleIds" label="Roles">
                        <Select mode="multiple" placeholder="Seleccionar roles">
                            {roles.map((role: any) => (
                                <Option key={role.id} value={role.id}>
                                    {role.name}
                                </Option>
                            ))}
                        </Select>
                    </Form.Item>
                </Form>
            </Modal>
        </div>
    );
};

export default Users;
