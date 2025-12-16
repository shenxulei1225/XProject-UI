<template>
  <div class="modal-overlay" @click.self="handleCancel">
    <div class="modal-content">
      <div class="modal-header">
        <h2>编辑节点</h2>
        <button @click="handleCancel" class="close-btn">
          <span>×</span>
        </button>
      </div>
      
      <div class="modal-body">
        <div class="form-group">
          <label for="node-title">节点标题</label>
          <input
            type="text"
            id="node-title"
            v-model="editingData.title"
            placeholder="请输入节点标题"
            class="form-input"
            @keyup.enter="handleSave"
          />
        </div>
        
        <div class="form-group">
          <label for="node-content">
            节点内容 
            <span class="hint">（支持HTML格式）</span>
          </label>
          
          <div class="rich-text-toolbar">
            <button @click="insertFormat('bold')" type="button" title="加粗">
              <strong>B</strong>
            </button>
            <button @click="insertFormat('italic')" type="button" title="斜体">
              <em>I</em>
            </button>
            <button @click="insertFormat('underline')" type="button" title="下划线">
              <u>U</u>
            </button>
            <button @click="insertFormat('link')" type="button" title="链接">
              🔗
            </button>
            <button @click="insertFormat('list')" type="button" title="列表">
              • List
            </button>
            <button @click="insertFormat('code')" type="button" title="代码">
              { }
            </button>
          </div>
          
          <textarea
            id="node-content"
            v-model="editingData.content"
            placeholder="请输入节点内容..."
            class="form-textarea"
            rows="8"
            ref="textareaRef"
          ></textarea>
          
          <div class="preview-area" v-if="editingData.content">
            <div class="preview-title">预览：</div>
            <div class="preview-content" v-html="editingData.content"></div>
          </div>
        </div>
      </div>
      
      <div class="modal-footer">
        <button @click="handleCancel" class="btn btn-cancel">
          取消
        </button>
        <button @click="handleSave" class="btn btn-save">
          保存更改
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, defineProps, defineEmits } from 'vue'

const props = defineProps({
  node: {
    type: Object,
    required: true
  }
})

const emit = defineEmits(['save', 'cancel'])

const textareaRef = ref(null)

// 编辑数据
const editingData = reactive({
  id: props.node.id,
  title: props.node.title,
  content: props.node.content
})

// 插入格式化文本
const insertFormat = (type) => {
  if (!textareaRef.value) return
  
  const textarea = textareaRef.value
  const start = textarea.selectionStart
  const end = textarea.selectionEnd
  const selectedText = editingData.content.substring(start, end)
  let insertText = ''
  
  switch (type) {
    case 'bold':
      insertText = `<strong>${selectedText || '加粗文本'}</strong>`
      break
    case 'italic':
      insertText = `<em>${selectedText || '斜体文本'}</em>`
      break
    case 'underline':
      insertText = `<u>${selectedText || '下划线文本'}</u>`
      break
    case 'link':
      const url = prompt('请输入链接地址：', 'https://')
      if (url) {
        insertText = `<a href="${url}" target="_blank">${selectedText || '链接文本'}</a>`
      } else {
        return
      }
      break
    case 'list':
      insertText = '<ul>\n  <li>列表项1</li>\n  <li>列表项2</li>\n</ul>'
      break
    case 'code':
      insertText = `<pre><code>${selectedText || '代码内容'}</code></pre>`
      break
  }
  
  editingData.content = 
    editingData.content.substring(0, start) + 
    insertText + 
    editingData.content.substring(end)
  
  // 重新聚焦并设置光标位置
  textarea.focus()
  setTimeout(() => {
    textarea.selectionStart = start + insertText.length
    textarea.selectionEnd = start + insertText.length
  }, 0)
}

// 保存
const handleSave = () => {
  if (!editingData.title.trim()) {
    alert('请输入节点标题')
    return
  }
  emit('save', { ...editingData })
}

// 取消
const handleCancel = () => {
  emit('cancel')
}

onMounted(() => {
  if (textareaRef.value) {
    textareaRef.value.focus()
  }
})
</script>

<style scoped>
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  animation: fadeIn 0.3s ease;
}

@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

.modal-content {
  background: white;
  border-radius: 16px;
  width: 600px;
  max-width: 90vw;
  max-height: 90vh;
  display: flex;
  flex-direction: column;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
  animation: slideUp 0.4s ease;
}

@keyframes slideUp {
  from {
    opacity: 0;
    transform: translateY(40px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 24px;
  border-bottom: 1px solid #e2e8f0;
}

.modal-header h2 {
  margin: 0;
  color: #1e293b;
  font-size: 24px;
  font-weight: 600;
}

.close-btn {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: none;
  background: #f1f5f9;
  color: #64748b;
  font-size: 24px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
}

.close-btn:hover {
  background: #e2e8f0;
  color: #475569;
  transform: rotate(90deg);
}

.modal-body {
  padding: 24px;
  flex: 1;
  overflow-y: auto;
}

.form-group {
  margin-bottom: 24px;
}

.form-group label {
  display: block;
  margin-bottom: 8px;
  font-weight: 500;
  color: #334155;
  font-size: 15px;
}

.hint {
  font-size: 13px;
  color: #64748b;
  font-weight: normal;
}

.form-input {
  width: 100%;
  padding: 12px 16px;
  border: 2px solid #e2e8f0;
  border-radius: 8px;
  font-size: 15px;
  transition: all 0.3s;
}

.form-input:focus {
  outline: none;
  border-color: #667eea;
  box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
}

.rich-text-toolbar {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
  flex-wrap: wrap;
}

.rich-text-toolbar button {
  padding: 8px 16px;
  border: 2px solid #e2e8f0;
  background: white;
  border-radius: 6px;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.2s;
  color: #475569;
}

.rich-text-toolbar button:hover {
  border-color: #667eea;
  background: #f8fafc;
  color: #667eea;
}

.form-textarea {
  width: 100%;
  padding: 16px;
  border: 2px solid #e2e8f0;
  border-radius: 8px;
  font-size: 14px;
  font-family: 'Segoe UI', 'Microsoft YaHei', monospace;
  resize: vertical;
  min-height: 200px;
  line-height: 1.6;
  transition: all 0.3s;
}

.form-textarea:focus {
  outline: none;
  border-color: #667eea;
  box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
}

.preview-area {
  margin-top: 20px;
  padding: 20px;
  background: #f8fafc;
  border-radius: 8px;
  border: 1px solid #e2e8f0;
}

.preview-title {
  font-weight: 500;
  color: #475569;
  margin-bottom: 12px;
  font-size: 14px;
}

.preview-content {
  color: #334155;
  line-height: 1.7;
  font-size: 14px;
}

.preview-content :deep(a) {
  color: #667eea;
  text-decoration: none;
}

.preview-content :deep(a:hover) {
  text-decoration: underline;
}

.preview-content :deep(strong) {
  font-weight: 600;
}

.preview-content :deep(em) {
  font-style: italic;
}

.preview-content :deep(u) {
  text-decoration: underline;
}

.preview-content :deep(pre) {
  background: #1e293b;
  color: #e2e8f0;
  padding: 12px;
  border-radius: 6px;
  overflow-x: auto;
  font-family: 'Courier New', monospace;
}

.preview-content :deep(ul) {
  padding-left: 20px;
  margin: 8px 0;
}

.preview-content :deep(li) {
  margin: 4px 0;
}

.modal-footer {
  padding: 20px 24px;
  border-top: 1px solid #e2e8f0;
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}

.btn {
  padding: 12px 24px;
  border: none;
  border-radius: 8px;
  font-size: 15px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s ease;
}

.btn-cancel {
  background: #f1f5f9;
  color: #64748b;
}

.btn-cancel:hover {
  background: #e2e8f0;
  color: #475569;
}

.btn-save {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3);
}

.btn-save:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(102, 126, 234, 0.4);
}

/* 响应式设计 */
@media (max-width: 640px) {
  .modal-content {
    width: 95vw;
  }
  
  .modal-header,
  .modal-body,
  .modal-footer {
    padding: 16px;
  }
  
  .modal-header h2 {
    font-size: 20px;
  }
  
  .rich-text-toolbar {
    justify-content: center;
  }
  
  .rich-text-toolbar button {
    flex: 1;
    min-width: 60px;
    text-align: center;
  }
  
  .btn {
    padding: 10px 20px;
    font-size: 14px;
  }
}
</style>