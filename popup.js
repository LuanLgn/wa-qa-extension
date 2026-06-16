// popup.js - Multi-Flow & Multi-Step logic

// Lucide Icons initialization
document.addEventListener('DOMContentLoaded', () => {
  if (typeof lucide !== 'undefined') lucide.createIcons();
});

// Fake data generator
const fakeGenerator = {
  person: { fullName: () => "João Silva " + Math.floor(Math.random() * 1000) },
  internet: { email: () => `teste${Math.floor(Math.random() * 1000)}@exemplo.com` },
  phone: { number: () => "55119" + Math.floor(10000000 + Math.random() * 90000000) },
  location: { streetAddress: () => "Rua Exemplo, " + Math.floor(Math.random() * 1000) }
};

function generateData(type) {
  switch(type) {
    case 'name': return fakeGenerator.person.fullName();
    case 'email': return fakeGenerator.internet.email();
    case 'phone': return fakeGenerator.phone.number();
    case 'address': return fakeGenerator.location.streetAddress();
    default: return '';
  }
}

// Toast System
function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  let icon = type === 'success' ? 'check-circle' : (type === 'error' ? 'alert-circle' : 'info');
  toast.innerHTML = `<i data-lucide="${icon}" style="width: 16px; height: 16px;"></i><span>${message}</span>`;
  container.appendChild(toast);
  if (typeof lucide !== 'undefined') lucide.createIcons();
  setTimeout(() => { toast.style.opacity = '0'; setTimeout(() => toast.remove(), 300); }, 3000);
}

// Tab Switching
document.querySelectorAll('.tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab, .content').forEach(el => el.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById(tab.dataset.tab).classList.add('active');
  });
});

// --- State & DOM Elements ---
let flows = [];
let editingFlowIndex = -1;
let currentSteps = [];
let editingStepIndex = -1;

const flowListView = document.getElementById('flowListView');
const flowEditorView = document.getElementById('flowEditorView');
const flowList = document.getElementById('flowList');
const stepList = document.getElementById('stepList');
const editFlowNameInput = document.getElementById('editFlowName');

// --- Initialization ---
chrome.storage.local.get(['webhookUrl', 'targetNumber', 'flows', 'logs'], (data) => {
  if (data.webhookUrl) document.getElementById('webhookUrl').value = data.webhookUrl;
  if (data.targetNumber) document.getElementById('targetNumber').value = data.targetNumber;
  flows = data.flows || [];
  renderFlowList();
  if (data.logs) data.logs.forEach(log => appendToLogUI(log));
});

document.getElementById('saveConfig').addEventListener('click', () => {
  const webhookUrl = document.getElementById('webhookUrl').value;
  const targetNumber = document.getElementById('targetNumber').value;
  chrome.storage.local.set({ webhookUrl, targetNumber }, () => showToast('Configurações salvas!', 'success'));
});

// --- Flow Management ---
function renderFlowList() {
  flowList.innerHTML = flows.length === 0 ? '<div class="empty-msg">Nenhum fluxo criado.</div>' : '';
  flows.forEach((flow, index) => {
    const div = document.createElement('div');
    div.className = 'item-card flow-item-row';
    div.innerHTML = `
      <div class="info">
        <strong>${flow.name}</strong>
        <small>${flow.steps.length} passos</small>
      </div>
      <div class="actions">
        <button class="btn-play" title="Executar"><i data-lucide="play"></i></button>
        <button class="btn-edit" title="Editar"><i data-lucide="edit-3"></i></button>
        <button class="btn-delete" title="Excluir"><i data-lucide="trash-2"></i></button>
      </div>
    `;
    div.querySelector('.btn-play').onclick = () => runFlow(index);
    div.querySelector('.btn-edit').onclick = () => openFlowEditor(index);
    div.querySelector('.btn-delete').onclick = () => deleteFlow(index);
    flowList.appendChild(div);
  });
  if (typeof lucide !== 'undefined') lucide.createIcons();
}

document.getElementById('btnCreateFlow').onclick = () => openFlowEditor(-1);
document.getElementById('btnBackToList').onclick = () => {
  flowListView.style.display = 'block';
  flowEditorView.style.display = 'none';
};

function openFlowEditor(index) {
  editingFlowIndex = index;
  if (index === -1) {
    editFlowNameInput.value = '';
    currentSteps = [];
    document.getElementById('editingFlowTitle').innerText = 'Novo Fluxo';
  } else {
    const flow = flows[index];
    editFlowNameInput.value = flow.name;
    currentSteps = JSON.parse(JSON.stringify(flow.steps));
    document.getElementById('editingFlowTitle').innerText = 'Editar Fluxo';
  }
  renderStepList();
  flowListView.style.display = 'none';
  flowEditorView.style.display = 'block';
}

function deleteFlow(index) {
  if (confirm('Deseja excluir este fluxo?')) {
    flows.splice(index, 1);
    chrome.storage.local.set({ flows }, renderFlowList);
    showToast('Fluxo removido.');
  }
}

// --- Step Management ---
function renderStepList() {
  stepList.innerHTML = currentSteps.length === 0 ? '<div class="empty-msg">Adicione passos ao seu fluxo.</div>' : '';
  currentSteps.forEach((step, index) => {
    const div = document.createElement('div');
    div.className = 'item-card step-item-row';
    div.innerHTML = `
      <div class="step-num">${index + 1}</div>
      <div class="info">
        <strong>${step.title}</strong>
        <small>${step.condition === 'reply' ? 'Espera resposta' : 'Apenas envia'}</small>
      </div>
      <div class="actions">
        <button class="btn-edit-step"><i data-lucide="edit-2"></i></button>
        <button class="btn-del-step"><i data-lucide="x"></i></button>
      </div>
    `;
    div.querySelector('.btn-edit-step').onclick = () => openStepModal(index);
    div.querySelector('.btn-del-step').onclick = () => { currentSteps.splice(index, 1); renderStepList(); };
    stepList.appendChild(div);
  });
  if (typeof lucide !== 'undefined') lucide.createIcons();
}

const stepModal = document.getElementById('stepModal');
document.getElementById('btnAddStep').onclick = () => openStepModal(-1);
document.getElementById('btnCancelStep').onclick = () => stepModal.style.display = 'none';

function openStepModal(index) {
  editingStepIndex = index;
  if (index === -1) {
    document.getElementById('stepTitle').value = '';
    document.getElementById('stepText').value = '';
    document.getElementById('stepDataType').value = 'none';
    document.getElementById('stepCondition').value = 'none';
  } else {
    const step = currentSteps[index];
    document.getElementById('stepTitle').value = step.title;
    document.getElementById('stepText').value = step.text;
    document.getElementById('stepDataType').value = step.dataType;
    document.getElementById('stepCondition').value = step.condition;
  }
  stepModal.style.display = 'flex';
}

document.getElementById('btnConfirmStep').onclick = () => {
  const title = document.getElementById('stepTitle').value;
  const text = document.getElementById('stepText').value;
  const dataType = document.getElementById('stepDataType').value;
  const condition = document.getElementById('stepCondition').value;

  if (!title || !text) return showToast('Preencha o título e a mensagem.', 'error');

  const step = { title, text, dataType, condition };
  if (editingStepIndex === -1) currentSteps.push(step);
  else currentSteps[editingStepIndex] = step;

  stepModal.style.display = 'none';
  renderStepList();
};

document.getElementById('btnSaveFlow').onclick = () => {
  const name = editFlowNameInput.value;
  if (!name) return showToast('Dê um nome ao fluxo.', 'error');
  if (currentSteps.length === 0) return showToast('Adicione pelo menos um passo.', 'error');

  const flow = { name, steps: currentSteps };
  if (editingFlowIndex === -1) flows.push(flow);
  else flows[editingFlowIndex] = flow;

  chrome.storage.local.set({ flows }, () => {
    renderFlowList();
    document.getElementById('btnBackToList').click();
    showToast('Fluxo salvo!', 'success');
  });
};

// --- Execution ---
async function runFlow(index) {
  const flow = flows[index];
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  
  if (!tab?.url?.includes('web.whatsapp.com')) return showToast('Abra o WhatsApp Web.', 'error');

  showToast(`Iniciando fluxo: ${flow.name}`, 'info');

  const processedSteps = flow.steps.map(s => {
    let text = s.text;
    if (s.dataType !== 'none') text = text.replace('{data}', generateData(s.dataType));
    return { ...s, text };
  });

  chrome.tabs.sendMessage(tab.id, { action: 'START_FLOW', steps: processedSteps }, (response) => {
    if (chrome.runtime.lastError) showToast('Recarregue o WhatsApp Web.', 'error');
    else if (response?.status === 'SUCCESS') showToast('Fluxo finalizado!', 'success');
    else showToast(response?.error || 'Erro no fluxo.', 'error');
  });
}

// --- Logs ---
chrome.runtime.onMessage.addListener((message) => {
  if (message.action === 'NEW_LOG') {
    appendToLogUI(message.data);
    chrome.storage.local.get(['logs'], (data) => {
      const logs = data.logs || [];
      logs.push(message.data);
      if (logs.length > 50) logs.shift();
      chrome.storage.local.set({ logs });
    });
  }
});

function appendToLogUI(log) {
  const logArea = document.getElementById('logArea');
  const entry = document.createElement('div');
  entry.className = 'log-entry';
  const time = new Date(log.timestamp).toLocaleTimeString();
  entry.innerHTML = `
    <div class="log-header">
      <span class="log-type ${log.type}">${log.type}</span>
      <span class="log-time">${time}</span>
    </div>
    <div class="log-content">${log.text}</div>
  `;
  logArea.prepend(entry);
}

document.getElementById('clearLogs').onclick = () => {
  document.getElementById('logArea').innerHTML = '';
  chrome.storage.local.set({ logs: [] });
};
