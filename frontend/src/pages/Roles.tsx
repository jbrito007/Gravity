
import { useEffect, useState } from 'react';
import { Table, Button, Modal, Form, Input, message, Space, Popconfirm, Checkbox, Row, Col, Card } from 'antd';
import { EditOutlined, PlusOutlined, DeleteOutlined } from '@ant-design/icons';
import api from '../services/api';

const Roles = () => {
    const [roles, setRoles] = useState([]);
    const [permissions, setPermissions] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [modalVisible, setModalVisible] = useState(false);
    const [editingRole, setEditingRole] = useState<any>(null);
    const [form] = Form.useForm();

    useEffect(() => {
        fetchRoles();
        fetchPermissions();
    }, []);

    const fetchRoles = async () => {
        setLoading(true);
        try {
            const res = await api.get('/roles');
            setRoles(res.data);
        } catch (error) {
            message.error('Failed to fetch roles');
        } finally {
            setLoading(false);
        }
    };

    const fetchPermissions = async () => {
        try {
            const res = await api.get('/roles/permissions');
            setPermissions(res.data);
        } catch (error) {
            console.error('Failed to fetch permissions');
        }
    };

    const handleEdit = (record: any) => {
        setEditingRole(record);
        form.setFieldsValue({
            ...record,
            permissionCodes: record.permissions.map((p: any) => p.permission.code),
        });
        setModalVisible(true);
    };

    const handleDelete = async (id: string) => {
        try {
            await api.delete(`/ roles / ${id} `);
            message.success('Rol eliminado');
            fetchRoles();
        } catch (error) {
            message.error('Error al eliminar rol');
        }
    };

    const handleSave = async (values: any) => {
        try {
            if (editingRole) {
                await api.patch(`/ roles / ${editingRole.id} `, values);
                message.success('Rol actualizado');
            } else {
                await api.post('/roles', values);
                message.success('Rol creado');
            }
            setModalVisible(false);
            fetchRoles();
            form.resetFields();
            setEditingRole(null);
        } catch (error) {
            message.error('Error al guardar rol');
        }
    };

    // Group permissions by module
    const groupedPermissions = permissions.reduce((acc: any, curr: any) => {
        const module = curr.module || 'Other';
        if (!acc[module]) acc[module] = [];
        acc[module].push(curr);
        return acc;
    }, {});

    const columns = [
        {
            title: 'Nombre del Rol',
            dataIndex: 'name',
            key: 'name',
        },
        {
            title: 'Descripción',
            dataIndex: 'description',
            key: 'description',
        },
        {
            title: 'Usuarios',
            dataIndex: '_count',
            key: 'users',
            render: (count: any) => count?.users || 0,
        },
        {
            title: 'Acciones',
            key: 'actions',
            render: (_: any, record: any) => (
                <Space>
                    <Button icon={<EditOutlined />} onClick={() => handleEdit(record)} />
                    <Popconfirm title="¿Eliminar rol?" onConfirm={() => handleDelete(record.id)} okText="Sí" cancelText="No">
                        <Button icon={<DeleteOutlined />} danger />
                    </Popconfirm>
                </Space>
            ),
        },
    ];

    return (
        <div>
            <div className="flex justify-between items-center mb-4">
                <h1 className="text-2xl font-bold">Gestión de Roles</h1>
                <Button type="primary" icon={<PlusOutlined />} onClick={() => {
                    setEditingRole(null);
                    form.resetFields();
                    setModalVisible(true);
                }}>
                    Crear Rol
                </Button>
            </div>

            <Table
                dataSource={roles}
                columns={columns}
                rowKey="id"
                loading={loading}
            />

            <Modal
                title={editingRole ? 'Editar Rol' : 'Crear Rol'}
                open={modalVisible}
                onCancel={() => setModalVisible(false)}
                onOk={() => form.submit()}
                width={800}
                destroyOnClose
                okText="Guardar"
                cancelText="Cancelar"
            >
                <Form
                    form={form}
                    layout="vertical"
                    onFinish={handleSave}
                >
                    <Form.Item name="name" label="Nombre del Rol" rules={[{ required: true, message: 'Requerido' }]}>
                        <Input />
                    </Form.Item>
                    <Form.Item name="description" label="Descripción">
                        <Input.TextArea />
                    </Form.Item>

                    <Form.Item name="permissionCodes" label="Permisos">
                        <Checkbox.Group style={{ width: '100%' }}>
                            <Row gutter={[16, 16]}>
                                {Object.keys(groupedPermissions).map((module) => (
                                    <Col span={12} key={module}>
                                        <Card title={module} size="small">
                                            <Space direction="vertical">
                                                {groupedPermissions[module].map((p: any) => (
                                                    <Checkbox value={p.code} key={p.code}>
                                                        {p.description}
                                                    </Checkbox>
                                                ))}
                                            </Space>
                                        </Card>
                                    </Col>
                                ))}
                            </Row>
                        </Checkbox.Group>
                    </Form.Item>
                </Form>
            </Modal>
        </div>
    );
};

export default Roles;
