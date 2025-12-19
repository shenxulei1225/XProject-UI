import Docxtemplater from 'docxtemplater'
import PizZip from 'pizzip'
import { saveAs } from 'file-saver'

/**
 * 使用 docxtemplater 根据静态 Word 模板导出文档
 *
 * 模板中请使用 {{key}} 形式的占位符，key 与 data 中的字段名一致
 *
 * @param data 数据对象，例如：{ name: '张三', age: 18 }
 * @param templatePath 静态 Word 模板地址（相对 / 绝对 URL，或打包后的 public 路径）
 * @param outputFileName 导出的文件名（可选，默认：导出文档.docx）
 */
export async function exportDocxByTemplate(
  data: Record<string, any>,
  templatePath: string,
  outputFileName = '导出文档.docx'
): Promise<void> {
  if (!templatePath) {
    throw new Error('templatePath 不能为空')
  }

  // 加载模板文件（二进制）
  const response = await fetch(templatePath)
  if (!response.ok) {
    throw new Error(`加载模板失败: ${response.status} ${response.statusText}`)
  }

  const arrayBuffer = await response.arrayBuffer()

  // 使用 PizZip + Docxtemplater 处理模板
  const zip = new PizZip(arrayBuffer)
  const doc = new Docxtemplater(zip, {
    paragraphLoop: true,
    linebreaks: true
  })

  // 注入数据
  doc.setData(data)

  try {
    doc.render()
  } catch (error: any) {
    // 如果渲染失败，打印一下错误，方便排查
    // eslint-disable-next-line no-console
    console.error('docxtemplater 渲染失败: ', error)
    throw error
  }

  // 生成 blob 并触发浏览器下载
  const out = doc.getZip().generate({
    type: 'blob',
    mimeType:
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  })

  saveAs(out, outputFileName)
}


