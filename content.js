// content.js - Optimized for Speed and Direct Navigation
console.log('QA Extension: Content script loaded');

// Inject the page-level script for Store access
const s = document.createElement('script');
s.src = chrome.runtime.getURL('inject.js');
s.onload = function() { this.remove(); };
(document.head || document.documentElement).appendChild(s);

let config = {
  webhookUrl: '',
  targetNumber: ''
};

chrome.storage.local.get(['webhookUrl', 'targetNumber'], (data) => {
  config.webhookUrl = data.webhookUrl || '';
  config.targetNumber = data.targetNumber || '';
});

// Faster element waiter
function waitForElement(selectors, timeout = 15000) {
  if (!Array.isArray(selectors)) selectors = [selectors];
  return new Promise((resolve, reject) => {
    const check = () => {
      for (const s of selectors) {
        const el = document.querySelector(s);
        if (el && (el.offsetWidth > 0 || el.offsetHeight > 0)) return el;
      }
      return null;
    };
    const el = check();
    if (el) return resolve(el);

    const observer = new MutationObserver(() => {
      const el = check();
      if (el) {
        observer.disconnect();
        resolve(el);
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
    setTimeout(() => { observer.disconnect(); reject(new Error('Timeout')); }, timeout);
  });
}

let isRunningFlow = false;

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'SEND_MESSAGE' || request.action === 'START_FLOW') {
    if (isRunningFlow) {
      sendResponse({ status: 'ERROR', error: 'Já existe um fluxo rodando.' });
      return true;
    }
    
    if (request.action === 'SEND_MESSAGE') {
      handleFlowStart(request.text).then(() => sendResponse({ status: 'SUCCESS' }))
      .catch(err => sendResponse({ status: 'ERROR', error: err.message }));
    } else {
      runMultiStepFlow(request.steps).then(() => sendResponse({ status: 'SUCCESS' }))
      .catch(err => sendResponse({ status: 'ERROR', error: err.message }));
    }
    return true;
  }
});

async function runMultiStepFlow(steps) {
  isRunningFlow = true;
  try {
    for (const step of steps) {
      console.log('QA Extension: Step ->', step.title);
      await handleFlowStart(step.text);
      if (step.condition === 'reply') {
        await waitForReply();
      } else {
        await new Promise(r => setTimeout(r, 1500));
      }
    }
  } finally {
    isRunningFlow = false;
  }
}

function waitForReply() {
  return new Promise((resolve) => {
    const listener = (msg) => {
      if (msg.action === 'NEW_LOG' && msg.data.type === 'received') {
        chrome.runtime.onMessage.removeListener(listener);
        resolve();
      }
    };
    chrome.runtime.onMessage.addListener(listener);
    setTimeout(() => { chrome.runtime.onMessage.removeListener(listener); resolve(); }, 30000);
  });
}

async function handleFlowStart(text) {
  const number = config.targetNumber.replace(/\D/g, '');
  if (!number) throw new Error('Número alvo não configurado.');

  // Check if correct chat is open
  const header = document.querySelector('#main header');
  const isCorrectChat = header?.innerText?.includes(number.slice(-4));

  if (!isCorrectChat) {
    console.log('QA Extension: Navigating to chat:', number);
    
    // Attempt 1: Direct link trigger (fastest)
    const link = document.createElement('a');
    link.href = `https://web.whatsapp.com/send/?phone=${number}&text&type=phone_number&app_absent=0`;
    link.click();
    
    // Wait for chat to load
    await new Promise(r => setTimeout(r, 2000));
    
    // Fallback: If still not in chat, use search
    const searchInput = document.querySelector('div[data-testid="chat-list-search-container"] [contenteditable="true"]');
    if (searchInput) {
      searchInput.focus();
      document.execCommand('selectAll', false, null);
      document.execCommand('delete', false, null);
      document.execCommand('insertText', false, number);
      searchInput.dispatchEvent(new Event('input', { bubbles: true }));
      await new Promise(r => setTimeout(r, 1500));
      const result = document.querySelector('div[role="gridcell"] [data-testid="cell-frame-container"]');
      if (result) result.click();
    }
  }

  await sendMessage(text);
}

async function sendMessage(text) {
  const input = await waitForElement([
    '#main div[contenteditable="true"][role="textbox"]',
    'div[data-testid="conversation-compose-box-input"]'
  ]);

  if (input) {
    input.focus();
    document.execCommand('insertText', false, text);
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await new Promise(r => setTimeout(r, 500));

    // Send click
    const btn = document.querySelector('[data-testid="compose-btn-send"]') || 
                document.querySelector('button span[data-icon="send"]')?.parentElement;
    if (btn) btn.click();
    else {
      const e = new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true });
      input.dispatchEvent(e);
    }
  }
}

// --- High Speed Observer ---
const INIT_TIME = Date.now();
const SEEN = new WeakSet();

const observer = new MutationObserver((mutations) => {
  if (Date.now() - INIT_TIME < 2000) return; // Skip initial burst

  for (const m of mutations) {
    for (const n of m.addedNodes) {
      if (n.nodeType !== 1) continue;
      
      const msgs = n.classList?.contains('message-in') || n.classList?.contains('message-out') ? [n] : n.querySelectorAll('.message-in, .message-out');
      
      msgs.forEach(el => {
        if (!SEEN.has(el)) {
          SEEN.add(el);
          processNewMessage(el);
        }
      });
    }
  }
});

function processNewMessage(el) {
  const type = el.classList.contains('message-out') ? 'sent' : 'received';
  const text = el.querySelector('.copyable-text span')?.innerText || el.querySelector('span[dir="ltr"]')?.innerText || '[Mídia]';
  
  const data = { type, text, timestamp: Date.now(), targetNumber: config.targetNumber };
  
  // Forward to Popup
  chrome.runtime.sendMessage({ action: 'NEW_LOG', data }).catch(() => {});

  // Webhook
  if (config.webhookUrl) {
    chrome.runtime.sendMessage({ action: 'FETCH_WEBHOOK', url: config.webhookUrl, data });
  }
}

function start() {
  const target = document.querySelector('#main') || document.body;
  observer.observe(target, { childList: true, subtree: true });
}

// Re-attach if #main changes
const appObs = new MutationObserver(() => {
  if (document.querySelector('#main')) start();
});
appObs.observe(document.body, { childList: true });

start();

chrome.storage.onChanged.addListener((changes) => {
  if (changes.webhookUrl) config.webhookUrl = changes.webhookUrl.newValue;
  if (changes.targetNumber) config.targetNumber = changes.targetNumber.newValue;
});
