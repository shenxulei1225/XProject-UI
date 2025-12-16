import React, { useEffect, useMemo, useState } from 'react'
import {
    Button,
    Card,
    Checkbox,
    Col,
    DatePicker,
    Form,
    Input,
    InputNumber,
    message,
    Modal,
    Radio,
    Row,
    Select,
    Space,
    Tag,
    Typography
} from 'antd'

const { Title, Paragraph } = Typography
const { TextArea } = Input

type FieldOption = {
    label: string
    value: string
}

type FormFieldConfig = {
    id: string
    label: string
    fieldName: string
    type: 'input' | 'select' | 'radio' | 'checkbox' | 'textarea' | 'datepicker'
    span: number
    required: boolean
    placeholder?: string
    defaultValue?: any
    options?: FieldOption[]
}

export type FormConfig = {
    title: string
    fields: FormFieldConfig[]
    submitText: string
    cancelText: string
    width?: string
}

type Props = {
    initialConfig?: FormConfig
    onSave?: (config: FormConfig) => void
}

const componentTypes = [
    { label: '输入框', value: 'input' },
    { label: '下拉选择', value: 'select' },
    { label: '单选框', value: 'radio' },
    { label: '多选框', value: 'checkbox' },
    { label: '文本域', value: 'textarea' },
    { label: '日期选择器', value: 'datepicker' }
]

const defaultConfig: FormConfig = {
    title: '信息收集表单',
    fields: [],
    submitText: '提交',
    cancelText: '取消',
    width: '500px'
}

const emptyField: Omit<FormFieldConfig, 'id'> = {
    label: '',
    fieldName: '',
    type: 'input',
    options: [],
    span: 12,
    required: false,
    placeholder: '',
    defaultValue: ''
}

const uuid = () => `field_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`

const ConfigComponentReact: React.FC<Props> = ({ initialConfig, onSave }) => {
    const [formConfig, setFormConfig] = useState<FormConfig>(initialConfig || defaultConfig)
    const [currentField, setCurrentField] = useState<Omit<FormFieldConfig, 'id'>>(emptyField)
    const [activeFieldId, setActiveFieldId] = useState<string>('')
    const [previewFormData, setPreviewFormData] = useState<Record<string, any>>({})
    const [form] = Form.useForm()

    // 初始化外部配置
    useEffect(() => {
        if (initialConfig) {
            setFormConfig({ ...initialConfig })
            const data: Record<string, any> = {}
            initialConfig.fields?.forEach(field => {
                if (field.type === 'checkbox') {
                    data[field.fieldName] = Array.isArray(field.defaultValue)
                        ? field.defaultValue
                        : field.defaultValue
                        ? [field.defaultValue]
                        : []
                } else {
                    data[field.fieldName] = field.defaultValue ?? ''
                }
            })
            setPreviewFormData(data)
        }
    }, [initialConfig])

    // 根据字段变化补齐预览数据
    useEffect(() => {
        setPreviewFormData(prev => {
            const next = { ...prev }
            formConfig.fields.forEach(field => {
                if (!(field.fieldName in next)) {
                    next[field.fieldName] = field.type === 'checkbox' ? [] : field.defaultValue ?? ''
                }
            })
            return next
        })
    }, [formConfig.fields])

    const handleTypeChange = (type: FormFieldConfig['type']) => {
        if (['select', 'radio', 'checkbox'].includes(type)) {
            setCurrentField(prev => ({
                ...prev,
                type,
                options:
                    prev.options && prev.options.length > 0
                        ? prev.options
                        : [
                              { label: '选项1', value: 'option1' },
                              { label: '选项2', value: 'option2' }
                          ]
            }))
        } else {
            setCurrentField(prev => ({ ...prev, type, options: [] }))
        }
    }

    const addOption = () => {
        setCurrentField(prev => {
            const options = prev.options ? [...prev.options] : []
            const index = options.length + 1
            options.push({ label: `选项${index}`, value: `option${index}` })
            return { ...prev, options }
        })
    }

    const removeOption = (index: number) => {
        setCurrentField(prev => {
            const options = prev.options ? [...prev.options] : []
            if (options.length <= 1) {
                options[index] = { label: '', value: '' }
            } else {
                options.splice(index, 1)
            }
            return { ...prev, options }
        })
    }

    const getDefaultValuePlaceholder = (type: FormFieldConfig['type']) => {
        switch (type) {
            case 'select':
            case 'radio':
                return '选项值'
            case 'checkbox':
                return '多个用逗号分隔'
            case 'datepicker':
                return '2024-01-01'
            default:
                return '默认值'
        }
    }

    const validateCurrentField = () => {
        if (!currentField.label?.trim()) {
            message.warning('请输入字段名称')
            return false
        }
        if (!currentField.fieldName?.trim()) {
            message.warning('请输入数据字段')
            return false
        }
        if (!/^[a-zA-Z][a-zA-Z0-9_]*$/.test(currentField.fieldName.trim())) {
            message.warning('字段名需以字母开头，只包含字母数字下划线')
            return false
        }
        if (!currentField.type) {
            message.warning('请选择组件类型')
            return false
        }
        if (!currentField.span) {
            message.warning('请设置占宽比例')
            return false
        }
        return true
    }

    const addField = () => {
        if (!validateCurrentField()) return
        const newField: FormFieldConfig = {
            id: uuid(),
            label: currentField.label.trim(),
            fieldName: currentField.fieldName.trim(),
            type: currentField.type,
            span: currentField.span,
            required: currentField.required,
            placeholder: currentField.placeholder,
            defaultValue: currentField.defaultValue,
            options: currentField.options?.length ? [...currentField.options] : undefined
        }

        setFormConfig(prev => ({
            ...prev,
            fields: [...prev.fields, newField]
        }))
        setActiveFieldId(newField.id)

        setPreviewFormData(prev => {
            const next = { ...prev }
            if (newField.type === 'checkbox') {
                next[newField.fieldName] = Array.isArray(newField.defaultValue)
                    ? newField.defaultValue
                    : newField.defaultValue
                    ? [newField.defaultValue]
                    : []
            } else {
                next[newField.fieldName] = newField.defaultValue ?? ''
            }
            return next
        })

        setCurrentField(emptyField)
        form.resetFields()
        message.success('字段添加成功')
    }

    const removeField = (index: number) => {
        const field = formConfig.fields[index]
        Modal.confirm({
            title: '确认删除该字段？',
            onOk: () => {
                setFormConfig(prev => {
                    const next = [...prev.fields]
                    next.splice(index, 1)
                    return { ...prev, fields: next }
                })
                setPreviewFormData(prev => {
                    const next = { ...prev }
                    delete next[field.fieldName]
                    return next
                })
                if (activeFieldId === field.id) setActiveFieldId('')
                message.success('字段删除成功')
            }
        })
    }

    const moveFieldUp = (index: number) => {
        if (index <= 0) return
        setFormConfig(prev => {
            const next = [...prev.fields]
            const temp = next[index]
            next.splice(index, 1)
            next.splice(index - 1, 0, temp)
            return { ...prev, fields: next }
        })
    }

    const moveFieldDown = (index: number) => {
        if (index >= formConfig.fields.length - 1) return
        setFormConfig(prev => {
            const next = [...prev.fields]
            const temp = next[index]
            next.splice(index, 1)
            next.splice(index + 1, 0, temp)
            return { ...prev, fields: next }
        })
    }

    const clearConfig = () => {
        Modal.confirm({
            title: '确认清空所有字段？',
            onOk: () => {
                setFormConfig(prev => ({ ...prev, fields: [] }))
                setPreviewFormData({})
                setActiveFieldId('')
                message.success('配置已清空')
            }
        })
    }

    const saveConfig = () => {
        if (!formConfig.fields.length) {
            message.warning('请至少添加一个字段')
            return
        }
        const payload: FormConfig = { ...formConfig }
        onSave?.(payload)
        message.success('配置保存成功')
    }

    const copyConfig = async () => {
        try {
            await navigator.clipboard.writeText(JSON.stringify(formConfig, null, 2))
            message.success('配置已复制到剪贴板')
        } catch {
            message.error('复制失败')
        }
    }

    const getFieldTypeLabel = (type: string) => {
        const map: Record<string, string> = {
            input: '输入框',
            select: '下拉框',
            radio: '单选',
            checkbox: '多选',
            textarea: '文本域',
            datepicker: '日期'
        }
        return map[type] || type
    }

    const previewFields = useMemo(() => formConfig.fields, [formConfig.fields])

    return (
        <div style={styles.container}>
            <div style={styles.drawer}>
                <div style={styles.left}>
                    <Card size="small" style={styles.card} title="添加字段">
                        <Form
                            form={form}
                            layout="vertical"
                            size="middle"
                            initialValues={currentField}
                            onValuesChange={(_, allValues) =>
                                setCurrentField(prev => ({ ...prev, ...allValues }))
                            }
                        >
                            <Form.Item label="字段名称" name="label" required>
                                <Input placeholder="如：性别" />
                            </Form.Item>
                            <Form.Item label="数据字段" name="fieldName" required>
                                <Input placeholder="如：gender" />
                            </Form.Item>
                            <Form.Item label="组件类型" name="type" required>
                                <Select
                                    options={componentTypes}
                                    onChange={handleTypeChange}
                                    placeholder="选择组件"
                                />
                            </Form.Item>

                            {['select', 'radio', 'checkbox'].includes(currentField.type) && (
                                <Form.Item label="选项配置" name="options" required>
                                    <Space direction="vertical" style={{ width: '100%' }}>
                                        {(currentField.options || []).map((option, index) => (
                                            <Space key={index} style={{ width: '100%' }} align="center">
                                                <Input
                                                    style={{ flex: 1 }}
                                                    placeholder="标签"
                                                    value={option.label}
                                                    onChange={e => {
                                                        const val = e.target.value
                                                        setCurrentField(prev => {
                                                            const options = prev.options
                                                                ? [...prev.options]
                                                                : []
                                                            options[index] = { ...options[index], label: val }
                                                            return { ...prev, options }
                                                        })
                                                    }}
                                                />
                                                <Input
                                                    style={{ flex: 1 }}
                                                    placeholder="值"
                                                    value={option.value}
                                                    onChange={e => {
                                                        const val = e.target.value
                                                        setCurrentField(prev => {
                                                            const options = prev.options
                                                                ? [...prev.options]
                                                                : []
                                                            options[index] = { ...options[index], value: val }
                                                            return { ...prev, options }
                                                        })
                                                    }}
                                                />
                                                <Button danger onClick={() => removeOption(index)}>
                                                    删除
                                                </Button>
                                            </Space>
                                        ))}
                                        <Button type="primary" block onClick={addOption}>
                                            添加选项
                                        </Button>
                                    </Space>
                                </Form.Item>
                            )}

                            <Form.Item label="占宽比例" name="span" required>
                                <Space>
                                    <InputNumber
                                        min={1}
                                        max={24}
                                        value={currentField.span}
                                        onChange={val =>
                                            setCurrentField(prev => ({
                                                ...prev,
                                                span: val || 12
                                            }))
                                        }
                                    />
                                    <span>{currentField.span}/24</span>
                                </Space>
                            </Form.Item>

                            <Form.Item label="是否必填" name="required" valuePropName="checked">
                                <Checkbox
                                    checked={currentField.required}
                                    onChange={e =>
                                        setCurrentField(prev => ({
                                            ...prev,
                                            required: e.target.checked
                                        }))
                                    }
                                >
                                    必填
                                </Checkbox>
                            </Form.Item>

                            <Form.Item label="默认值" name="defaultValue">
                                <Input placeholder={getDefaultValuePlaceholder(currentField.type)} />
                            </Form.Item>

                            <Form.Item label="占位提示" name="placeholder">
                                <Input placeholder="输入提示" />
                            </Form.Item>

                            <Form.Item>
                                <Button type="primary" block onClick={addField}>
                                    添加字段
                                </Button>
                            </Form.Item>
                        </Form>
                    </Card>

                    {!!formConfig.fields.length && (
                        <Card
                            size="small"
                            style={{ ...styles.card, marginTop: 12 }}
                            title={`已添加字段 (${formConfig.fields.length})`}
                        >
                            <Space direction="vertical" style={{ width: '100%' }}>
                                {formConfig.fields.map((field, index) => (
                                    <div
                                        key={field.id}
                                        style={{
                                            ...styles.fieldItem,
                                            borderColor:
                                                activeFieldId === field.id ? '#1677ff' : '#e8e8e8',
                                            background:
                                                activeFieldId === field.id ? '#f0f7ff' : '#fff'
                                        }}
                                        onClick={() => setActiveFieldId(field.id)}
                                    >
                                        <div style={styles.fieldInfo}>
                                            <Space align="center">
                                                <span style={styles.fieldIndex}>{index + 1}</span>
                                                <span style={styles.fieldLabel}>{field.label}</span>
                                                <Tag color="blue" bordered={false}>
                                                    {getFieldTypeLabel(field.type)}
                                                </Tag>
                                                {field.required && (
                                                    <Tag color="red" bordered={false}>
                                                        必填
                                                    </Tag>
                                                )}
                                            </Space>
                                            <Space>
                                                {index > 0 && (
                                                    <Button
                                                        size="small"
                                                        onClick={e => {
                                                            e.stopPropagation()
                                                            moveFieldUp(index)
                                                        }}
                                                    >
                                                        上移
                                                    </Button>
                                                )}
                                                {index < formConfig.fields.length - 1 && (
                                                    <Button
                                                        size="small"
                                                        onClick={e => {
                                                            e.stopPropagation()
                                                            moveFieldDown(index)
                                                        }}
                                                    >
                                                        下移
                                                    </Button>
                                                )}
                                                <Button
                                                    danger
                                                    size="small"
                                                    onClick={e => {
                                                        e.stopPropagation()
                                                        removeField(index)
                                                    }}
                                                >
                                                    删除
                                                </Button>
                                            </Space>
                                        </div>
                                    </div>
                                ))}
                            </Space>
                        </Card>
                    )}

                    <Card size="small" style={{ ...styles.card, marginTop: 12 }} title="表单设置">
                        <Form layout="vertical" size="middle">
                            <Form.Item label="表单标题">
                                <Input
                                    value={formConfig.title}
                                    onChange={e =>
                                        setFormConfig(prev => ({ ...prev, title: e.target.value }))
                                    }
                                    placeholder="表单标题"
                                />
                            </Form.Item>
                            <Row gutter={12}>
                                <Col span={12}>
                                    <Form.Item label="提交按钮">
                                        <Input value={formConfig.submitText} disabled />
                                    </Form.Item>
                                </Col>
                                <Col span={12}>
                                    <Form.Item label="取消按钮">
                                        <Input value={formConfig.cancelText} disabled />
                                    </Form.Item>
                                </Col>
                            </Row>
                        </Form>
                    </Card>
                </div>

                <div style={styles.right}>
                    <Card
                        size="small"
                        style={styles.previewCard}
                        title={
                            <div style={styles.cardHeader}>
                                <span>实时预览</span>
                                <Space>
                                    <Button type="primary" onClick={saveConfig}>
                                        保存配置
                                    </Button>
                                    {!!formConfig.fields.length && (
                                        <Button danger onClick={clearConfig}>
                                            清空
                                        </Button>
                                    )}
                                    <Button onClick={copyConfig}>复制配置</Button>
                                </Space>
                            </div>
                        }
                    >
                        <div style={styles.previewContainer}>
                            <Card bordered={false} style={styles.formPreview}>
                                <div style={styles.previewHeader}>
                                    <Title level={4} style={{ marginBottom: 4 }}>
                                        {formConfig.title || '表单预览'}
                                    </Title>
                                    <Paragraph type="secondary" style={{ marginBottom: 0 }}>
                                        根据左侧配置生成的预览效果
                                    </Paragraph>
                                </div>

                                <Form layout="vertical" style={{ width: '100%' }}>
                                    <Row gutter={16}>
                                        {previewFields.map(field => (
                                            <Col key={field.id} span={field.span}>
                                                <Form.Item
                                                    label={field.label}
                                                    required={field.required}
                                                >
                                                    {field.type === 'input' && (
                                                        <Input
                                                            value={previewFormData[field.fieldName]}
                                                            placeholder={
                                                                field.placeholder ||
                                                                `请输入${field.label}`
                                                            }
                                                            onChange={e =>
                                                                setPreviewFormData(prev => ({
                                                                    ...prev,
                                                                    [field.fieldName]: e.target.value
                                                                }))
                                                            }
                                                        />
                                                    )}
                                                    {field.type === 'select' && (
                                                        <Select
                                                            value={previewFormData[field.fieldName]}
                                                            placeholder={
                                                                field.placeholder ||
                                                                `请选择${field.label}`
                                                            }
                                                            style={{ width: '100%' }}
                                                            onChange={val =>
                                                                setPreviewFormData(prev => ({
                                                                    ...prev,
                                                                    [field.fieldName]: val
                                                                }))
                                                            }
                                                            options={(field.options || []).map(opt => ({
                                                                label: opt.label,
                                                                value: opt.value
                                                            }))}
                                                        />
                                                    )}
                                                    {field.type === 'radio' && (
                                                        <Radio.Group
                                                            value={previewFormData[field.fieldName]}
                                                            onChange={e =>
                                                                setPreviewFormData(prev => ({
                                                                    ...prev,
                                                                    [field.fieldName]: e.target.value
                                                                }))
                                                            }
                                                        >
                                                            {(field.options || []).map(opt => (
                                                                <Radio value={opt.value} key={opt.value}>
                                                                    {opt.label}
                                                                </Radio>
                                                            ))}
                                                        </Radio.Group>
                                                    )}
                                                    {field.type === 'checkbox' && (
                                                        <Checkbox.Group
                                                            value={previewFormData[field.fieldName]}
                                                            options={(field.options || []).map(opt => ({
                                                                label: opt.label,
                                                                value: opt.value
                                                            }))}
                                                            onChange={val =>
                                                                setPreviewFormData(prev => ({
                                                                    ...prev,
                                                                    [field.fieldName]: val
                                                                }))
                                                            }
                                                        />
                                                    )}
                                                    {field.type === 'textarea' && (
                                                        <TextArea
                                                            value={previewFormData[field.fieldName]}
                                                            rows={3}
                                                            placeholder={
                                                                field.placeholder ||
                                                                `请输入${field.label}`
                                                            }
                                                            onChange={e =>
                                                                setPreviewFormData(prev => ({
                                                                    ...prev,
                                                                    [field.fieldName]: e.target.value
                                                                }))
                                                            }
                                                        />
                                                    )}
                                                    {field.type === 'datepicker' && (
                                                        <DatePicker
                                                            style={{ width: '100%' }}
                                                            placeholder={
                                                                field.placeholder ||
                                                                `请选择${field.label}`
                                                            }
                                                            value={
                                                                previewFormData[field.fieldName]
                                                                    ? previewFormData[field.fieldName]
                                                                    : undefined
                                                            }
                                                            onChange={(_, dateString) =>
                                                                setPreviewFormData(prev => ({
                                                                    ...prev,
                                                                    [field.fieldName]: dateString
                                                                }))
                                                            }
                                                        />
                                                    )}
                                                </Form.Item>
                                            </Col>
                                        ))}
                                    </Row>

                                    {!formConfig.fields.length && (
                                        <div style={styles.emptyPreview}>暂无字段，请在左侧添加字段</div>
                                    )}

                                    {!!formConfig.fields.length && (
                                        <div style={styles.previewActions}>
                                            <Button type="primary">
                                                {formConfig.submitText || '提交'}
                                            </Button>
                                            <Button style={{ marginLeft: 8 }}>
                                                {formConfig.cancelText || '取消'}
                                            </Button>
                                        </div>
                                    )}
                                </Form>
                            </Card>

                            <Card bordered={false} size="small" style={{ marginTop: 12 }}>
                                <pre style={styles.configJson}>
                                    {JSON.stringify(formConfig, null, 2)}
                                </pre>
                            </Card>
                        </div>
                    </Card>
                </div>
            </div>
        </div>
    )
}

const styles: Record<string, React.CSSProperties> = {
    container: {
        display: 'inline-block',
        width: '100%'
    },
    drawer: {
        display: 'flex',
        height: '100%',
        width: '100%'
    },
    left: {
        width: 320,
        padding: 16,
        borderRight: '1px solid #e8e8e8',
        overflowY: 'auto',
        background: '#fafafa'
    },
    right: {
        flex: 1,
        padding: 16,
        overflowY: 'auto'
    },
    card: {
        width: '100%'
    },
    previewCard: {
        width: '100%'
    },
    cardHeader: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
    },
    previewContainer: {
        height: '100%'
    },
    formPreview: {
        border: '1px solid #e8e8e8',
        borderRadius: 6
    },
    previewHeader: {
        marginBottom: 16,
        paddingBottom: 12,
        borderBottom: '1px solid #f0f0f0'
    },
    previewActions: {
        display: 'flex',
        justifyContent: 'flex-end',
        gap: 8,
        marginTop: 12,
        paddingTop: 16,
        borderTop: '1px solid #f0f0f0'
    },
    emptyPreview: {
        padding: '32px 0',
        textAlign: 'center',
        color: '#999'
    },
    configJson: {
        margin: 0,
        padding: 12,
        background: '#f5f7fa',
        borderRadius: 4,
        maxHeight: 250,
        overflowY: 'auto',
        fontSize: 11,
        lineHeight: 1.4,
        fontFamily: 'Monaco, Menlo, Ubuntu Mono, monospace'
    },
    fieldItem: {
        padding: '8px 10px',
        border: '1px solid #e8e8e8',
        borderRadius: 4,
        cursor: 'pointer'
    },
    fieldInfo: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between'
    },
    fieldIndex: {
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: 20,
        height: 20,
        background: '#1677ff',
        color: '#fff',
        borderRadius: '50%',
        fontSize: 12,
        marginRight: 6
    },
    fieldLabel: {
        fontSize: 12,
        fontWeight: 500,
        maxWidth: 80,
        whiteSpace: 'nowrap',
        overflow: 'hidden',
        textOverflow: 'ellipsis'
    }
}

export default ConfigComponentReact
