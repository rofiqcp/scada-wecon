<template>
  <div class="templates-page">
    <!-- Page Header -->
    <div class="page-header">
      <div class="header-left">
        <h1>Device Templates</h1>
        <p class="subtitle">Manage device configuration templates</p>
      </div>
      <div class="header-right">
        <el-button type="primary" @click="showAddDialog = true">
          <el-icon><Plus /></el-icon>
          New Template
        </el-button>
      </div>
    </div>

    <!-- Template Cards -->
    <div class="template-cards">
      <div 
        v-for="template in templates" 
        :key="template.id" 
        class="template-card"
      >
        <div class="template-icon" :style="{ background: template.color }">
          <el-icon><component :is="getIconComponent(template.icon)" /></el-icon>
        </div>
        <div class="template-content">
          <div class="template-name">{{ template.name }}</div>
          <div class="template-description">{{ template.description }}</div>
          <div class="template-meta">
            <span class="meta-item">
              <el-icon><Collection /></el-icon>
              {{ template.tagCount }} tags
            </span>
            <span class="meta-item">
              <el-icon><Document /></el-icon>
              {{ template.deviceCount }} devices using
            </span>
          </div>
        </div>
        <div class="template-actions">
          <el-button text @click="editTemplate(template)">
            <el-icon><Edit /></el-icon>
          </el-button>
          <el-button text @click="duplicateTemplate(template)">
            <el-icon><CopyDocument /></el-icon>
          </el-button>
          <el-button text type="danger" @click="deleteTemplate(template)">
            <el-icon><Delete /></el-icon>
          </el-button>
        </div>
      </div>
    </div>

    <!-- Predefined Templates Section -->
    <div class="predefined-section">
      <h2>WECON V-Box Standard Templates</h2>
      <p class="section-desc">Pre-configured templates for common industrial equipment</p>
      
      <div class="predefined-cards">
        <div 
          v-for="preset in presetTemplates" 
          :key="preset.id" 
          class="preset-card"
          @click="usePreset(preset)"
        >
          <div class="preset-icon" :style="{ background: preset.color }">
            <el-icon><component :is="getIconComponent(preset.icon)" /></el-icon>
          </div>
          <div class="preset-info">
            <div class="preset-name">{{ preset.name }}</div>
            <div class="preset-tags">{{ preset.tagCount }} standard tags</div>
          </div>
          <el-button type="primary" size="small" plain>Use Template</el-button>
        </div>
      </div>
    </div>

    <!-- Add/Edit Dialog -->
    <el-dialog 
      v-model="showAddDialog" 
      :title="editingTemplate ? 'Edit Template' : 'New Template'"
      width="600px"
    >
      <el-form :model="form" label-width="120px">
        <el-form-item label="Name">
          <el-input v-model="form.name" placeholder="Template name" />
        </el-form-item>
        <el-form-item label="Description">
          <el-input 
            v-model="form.description" 
            type="textarea" 
            :rows="2"
            placeholder="Template description" 
          />
        </el-form-item>
        <el-form-item label="Color">
          <el-color-picker v-model="form.color" />
        </el-form-item>
        <el-form-item label="Icon">
          <el-select v-model="form.icon" placeholder="Select icon">
            <el-option label="Monitor" value="Monitor" />
            <el-option label="Setting" value="Setting" />
            <el-option label="CPU" value="Cpu" />
            <el-option label="Grid" value="Grid" />
          </el-select>
        </el-form-item>

        <el-divider>Tag Configuration</el-divider>

        <div class="tags-editor">
          <div v-for="(tag, index) in form.tags" :key="index" class="tag-row">
            <el-input v-model="tag.name" placeholder="Tag name" class="tag-name" />
            <el-select v-model="tag.type" placeholder="Type" class="tag-type">
              <el-option label="Float" value="float" />
              <el-option label="Integer" value="integer" />
              <el-option label="Boolean" value="boolean" />
              <el-option label="String" value="string" />
            </el-select>
            <el-input v-model="tag.unit" placeholder="Unit" class="tag-unit" />
            <el-button @click="removeTag(index)" type="danger" text>
              <el-icon><Delete /></el-icon>
            </el-button>
          </div>
          <el-button @click="addTag" type="primary" text>
            <el-icon><Plus /></el-icon>
            Add Tag
          </el-button>
        </div>
      </el-form>

      <template #footer>
        <el-button @click="showAddDialog = false">Cancel</el-button>
        <el-button type="primary" @click="saveTemplate">Save Template</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Plus, Edit, Delete, CopyDocument, Collection, Document, Monitor, Setting, Cpu, Grid } from '@element-plus/icons-vue';

interface Tag {
  name: string;
  type: string;
  unit: string;
}

interface Template {
  id: number;
  name: string;
  description: string;
  color: string;
  icon: string;
  tagCount: number;
  deviceCount: number;
  tags: Tag[];
}

const showAddDialog = ref(false);
const editingTemplate = ref<Template | null>(null);

const form = reactive({
  name: '',
  description: '',
  color: '#10C5BD',
  icon: 'Monitor',
  tags: [] as Tag[]
});

const templates = ref<Template[]>([
  {
    id: 1,
    name: 'Standard Pump Station',
    description: 'Template for water pump stations with flow and pressure monitoring',
    color: '#3b82f6',
    icon: 'Setting',
    tagCount: 8,
    deviceCount: 3,
    tags: []
  },
  {
    id: 2,
    name: 'Tank Level Monitor',
    description: 'Template for storage tanks with level and temperature sensors',
    color: '#10b981',
    icon: 'Grid',
    tagCount: 6,
    deviceCount: 2,
    tags: []
  },
  {
    id: 3,
    name: 'Motor Control',
    description: 'Template for electric motor monitoring and control',
    color: '#f59e0b',
    icon: 'Cpu',
    tagCount: 10,
    deviceCount: 4,
    tags: []
  }
]);

const presetTemplates = ref([
  { id: 'pump', name: 'Centrifugal Pump', color: '#3b82f6', icon: 'Setting', tagCount: 8 },
  { id: 'tank', name: 'Storage Tank', color: '#10b981', icon: 'Grid', tagCount: 6 },
  { id: 'motor', name: 'AC Motor', color: '#f59e0b', icon: 'Cpu', tagCount: 10 },
  { id: 'compressor', name: 'Air Compressor', color: '#8b5cf6', icon: 'Monitor', tagCount: 7 },
  { id: 'conveyor', name: 'Belt Conveyor', color: '#ec4899', icon: 'Setting', tagCount: 5 },
  { id: 'boiler', name: 'Industrial Boiler', color: '#ef4444', icon: 'Grid', tagCount: 12 }
]);

const getIconComponent = (icon: string) => {
  const iconMap: Record<string, any> = {
    'Monitor': Monitor,
    'Setting': Setting,
    'Cpu': Cpu,
    'Grid': Grid
  };
  return iconMap[icon] || Monitor;
};

const addTag = () => {
  form.tags.push({ name: '', type: 'float', unit: '' });
};

const removeTag = (index: number) => {
  form.tags.splice(index, 1);
};

const editTemplate = (template: Template) => {
  editingTemplate.value = template;
  form.name = template.name;
  form.description = template.description;
  form.color = template.color;
  form.icon = template.icon;
  form.tags = [...template.tags];
  showAddDialog.value = true;
};

const duplicateTemplate = (template: Template) => {
  const newTemplate = {
    ...template,
    id: Date.now(),
    name: `${template.name} (Copy)`,
    deviceCount: 0
  };
  templates.value.push(newTemplate);
  ElMessage.success('Template duplicated');
};

const deleteTemplate = async (template: Template) => {
  try {
    await ElMessageBox.confirm(
      `Delete template "${template.name}"?`,
      'Confirm Delete',
      { type: 'warning' }
    );
    templates.value = templates.value.filter(t => t.id !== template.id);
    ElMessage.success('Template deleted');
  } catch {
    // Cancelled
  }
};

const saveTemplate = () => {
  if (!form.name) {
    ElMessage.error('Template name is required');
    return;
  }

  if (editingTemplate.value) {
    const index = templates.value.findIndex(t => t.id === editingTemplate.value!.id);
    if (index !== -1) {
      templates.value[index] = {
        ...templates.value[index],
        name: form.name,
        description: form.description,
        color: form.color,
        icon: form.icon,
        tagCount: form.tags.length,
        tags: [...form.tags]
      };
    }
    ElMessage.success('Template updated');
  } else {
    templates.value.push({
      id: Date.now(),
      name: form.name,
      description: form.description,
      color: form.color,
      icon: form.icon,
      tagCount: form.tags.length,
      deviceCount: 0,
      tags: [...form.tags]
    });
    ElMessage.success('Template created');
  }

  showAddDialog.value = false;
  editingTemplate.value = null;
  resetForm();
};

const usePreset = (preset: any) => {
  ElMessage.success(`Using "${preset.name}" template`);
};

const resetForm = () => {
  form.name = '';
  form.description = '';
  form.color = '#10C5BD';
  form.icon = 'Monitor';
  form.tags = [];
};
</script>

<style scoped lang="scss">
.templates-page {
  padding: 20px;
  background: #f5f7fa;
  min-height: 100%;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;

  h1 {
    font-size: 24px;
    font-weight: 600;
    color: #1f2937;
    margin: 0;
  }

  .subtitle {
    color: #6b7280;
    margin: 4px 0 0;
    font-size: 14px;
  }
}

.template-cards {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
  gap: 20px;
  margin-bottom: 40px;
}

.template-card {
  display: flex;
  align-items: flex-start;
  gap: 16px;
  background: white;
  border-radius: 12px;
  padding: 20px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.template-icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-size: 24px;
  flex-shrink: 0;
}

.template-content {
  flex: 1;

  .template-name {
    font-size: 16px;
    font-weight: 600;
    color: #1f2937;
    margin-bottom: 4px;
  }

  .template-description {
    font-size: 13px;
    color: #6b7280;
    margin-bottom: 12px;
  }

  .template-meta {
    display: flex;
    gap: 16px;

    .meta-item {
      display: flex;
      align-items: center;
      gap: 4px;
      font-size: 12px;
      color: #9ca3af;
    }
  }
}

.template-actions {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.predefined-section {
  background: white;
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);

  h2 {
    font-size: 18px;
    color: #1f2937;
    margin: 0 0 4px 0;
  }

  .section-desc {
    color: #6b7280;
    font-size: 14px;
    margin: 0 0 20px 0;
  }
}

.predefined-cards {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 16px;
}

.preset-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px;
  border: 1px solid #e5e7eb;
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    border-color: #10c5bd;
    background: rgba(16, 197, 189, 0.05);
  }

  .preset-icon {
    width: 40px;
    height: 40px;
    border-radius: 10px;
    display: flex;
    align-items: center;
    justify-content: center;
    color: white;
    font-size: 20px;
    flex-shrink: 0;
  }

  .preset-info {
    flex: 1;

    .preset-name {
      font-weight: 600;
      color: #1f2937;
    }

    .preset-tags {
      font-size: 12px;
      color: #9ca3af;
    }
  }
}

.tags-editor {
  background: #f9fafb;
  border-radius: 8px;
  padding: 16px;

  .tag-row {
    display: flex;
    gap: 8px;
    margin-bottom: 8px;

    .tag-name {
      flex: 2;
    }

    .tag-type {
      flex: 1;
    }

    .tag-unit {
      width: 80px;
    }
  }
}
</style>
