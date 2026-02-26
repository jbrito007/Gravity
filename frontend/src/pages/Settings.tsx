import { useEffect, useState } from 'react';
import { Form, Input, Button, Card, message, Skeleton, Upload, InputNumber } from 'antd';
import { SaveOutlined, BuildOutlined, UploadOutlined } from '@ant-design/icons';
import api from '../services/api';
import { useSettings } from '../context/SettingsContext';

const Settings = () => {
    const { settings, loading, refreshSettings } = useSettings();
    const [form] = Form.useForm();
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (settings) {
            form.setFieldsValue(settings);
        }
    }, [settings, form]);

    const onFinish = async (values: any) => {
        setSubmitting(true);
        try {
            await api.patch('/settings', values);
            message.success('Configuración actualizada exitosamente');
            refreshSettings();
        } catch (error) {
            message.error('Error al actualizar configuración');
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) return <Skeleton active />;

    return (
        <div className="p-4 max-w-3xl mx-auto">
            <div className="mb-4">
                <h2 className="text-2xl font-bold flex items-center gap-2">
                    <BuildOutlined /> Configuración de la Empresa
                </h2>
                <p className="text-gray-500">Administre su perfil de negocio para reportes y recibos.</p>
            </div>

            <Card>
                <Form
                    form={form}
                    layout="vertical"
                    onFinish={onFinish}
                >
                    <div className="text-center mb-6">
                        {settings?.logoUrl && (
                            <img
                                src={`${api.defaults.baseURL}${settings.logoUrl}`}
                                alt="Logo de la Empresa"
                                className="h-24 mx-auto object-contain mb-4"
                            />
                        )}
                    </div>

                    <Form.Item name="name" label="Nombre de la Empresa" rules={[{ required: true, message: 'Requerido' }]}>
                        <Input placeholder="Mi Tienda Increíble" size="large" />
                    </Form.Item>

                    <Form.Item
                        name="lowStockThreshold"
                        label="Umbral de Stock Bajo"
                        tooltip="Los productos con stock menor a este número mostrarán una alerta."
                        rules={[{ required: true, message: 'Requerido' }]}
                    >
                        <InputNumber min={0} max={100} style={{ width: '100%' }} />
                    </Form.Item>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <Form.Item name="phone" label="Teléfono">
                            <Input placeholder="(555) 123-4567" />
                        </Form.Item>
                        <Form.Item name="taxId" label="RNC / ID Fiscal">
                            <Input placeholder="101-23456-7" />
                        </Form.Item>
                    </div>

                    <Form.Item name="address" label="Dirección">
                        <Input.TextArea rows={2} placeholder="Calle Principal 123, Ciudad" />
                    </Form.Item>

                    <Form.Item name="email" label="Correo Electrónico">
                        <Input type="email" placeholder="contacto@tienda.com" />
                    </Form.Item>

                    <Form.Item name="website" label="Sitio Web">
                        <Input placeholder="www.mitienda.com" />
                    </Form.Item>

                    <Form.Item name="footerMessage" label="Mensaje al Pie del Recibo">
                        <Input placeholder="¡Gracias por su compra!" />
                    </Form.Item>

                    <div className="flex justify-end mt-4 gap-4">
                        <Upload
                            name="file"
                            showUploadList={false}
                            action={`${api.defaults.baseURL}/settings/logo`}
                            headers={{ Authorization: `Bearer ${localStorage.getItem('token')}` }}
                            onChange={(info) => {
                                if (info.file.status === 'done') {
                                    message.success(`${info.file.name} archivo subido exitosamente`);
                                    refreshSettings();
                                } else if (info.file.status === 'error') {
                                    message.error(`${info.file.name} error al subir archivo.`);
                                }
                            }}
                        >
                            <Button icon={<UploadOutlined />}>Subir Logo</Button>
                        </Upload>
                        <Button type="primary" htmlType="submit" icon={<SaveOutlined />} loading={submitting} size="large">
                            Guardar Cambios
                        </Button>
                    </div>
                </Form>
            </Card>
        </div>
    );
};

export default Settings;
