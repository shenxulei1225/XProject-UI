// types.ts
export interface FieldOption {
    label: string
    value: string | number
  }
  
  export interface FormFieldConfig {
    id: string
    label: string
    fieldName: string
    type: 'input' | 'select' | 'radio' | 'checkbox' | 'textarea' | 'datepicker'
    options?: FieldOption[]
    placeholder?: string
    required: boolean
    span: number
    defaultValue?: any
    rules?: Array<{
      required?: boolean
      message: string
      trigger: string
    }>
  }
  
  export interface FormConfig {
    title: string
    fields: FormFieldConfig[]
    submitText?: string
    cancelText?: string
    width?: string
  }
  
  export interface FormData {
    [key: string]: any
  }