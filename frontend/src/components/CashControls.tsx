import React, { useState } from 'react';
import { Button, Modal, InputNumber, Form, Tag } from 'antd';
import { LockOutlined, UnlockOutlined } from '@ant-design/icons';
import { useCash } from '../context/CashContext';

const CashControls: React.FC = () => {
    const { session, openSession, closeSession, loading } = useCash();
    const [isModalVisible, setIsModalVisible] = useState(false);
    const [amount, setAmount] = useState<number | null>(null);
    const [actionType, setActionType] = useState<'OPEN' | 'CLOSE'>('OPEN');

    const showOpenModal = () => {
        setActionType('OPEN');
        setAmount(null);
        setIsModalVisible(true);
    };

    const showCloseModal = () => {
        setActionType('CLOSE');
        setAmount(null);
        setIsModalVisible(true);
    };

    const handleOk = async () => {
        if (amount === null) return;

        try {
            if (actionType === 'OPEN') {
                await openSession(amount);
            } else {
                await closeSession(amount);
            }
            setIsModalVisible(false);
        } catch (e) {
            // Error handled in context
        }
    };

    if (loading) return null;

    return (
        <div style={{ marginRight: 16 }}>
            {session ? (
                <>
                    <Tag color="green">CAJA ABIERTA</Tag>
                    <Button
                        type="primary"
                        danger
                        icon={<LockOutlined />}
                        onClick={showCloseModal}
                        size="small"
                    >
                        Cerrar Caja
                    </Button>
                </>
            ) : (
                <>
                    <Tag color="red">CAJA CERRADA</Tag>
                    <Button
                        type="primary"
                        style={{ backgroundColor: '#52c41a', borderColor: '#52c41a' }}
                        icon={<UnlockOutlined />}
                        onClick={showOpenModal}
                        size="small"
                    >
                        Abrir Caja
                    </Button>
                </>
            )}

            <Modal
                title={actionType === 'OPEN' ? "Abrir Caja" : "Cerrar Caja"}
                open={isModalVisible}
                onOk={handleOk}
                onCancel={() => setIsModalVisible(false)}
                okText={actionType === 'OPEN' ? "Abrir" : "Cerrar"}
                cancelText="Cancelar"
            >
                <Form layout="vertical">
                    <Form.Item label={actionType === 'OPEN' ? "Monto Inicial" : "Monto en Efectivo Contado"}>
                        <InputNumber
                            style={{ width: '100%' }}
                            prefix="$"
                            value={amount}
                            onChange={setAmount}
                            min={0}
                            precision={2}
                        />
                    </Form.Item>
                </Form>
            </Modal>
        </div>
    );
};

export default CashControls;
