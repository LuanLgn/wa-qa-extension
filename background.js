// background.js
// Handles cross-origin requests to bypass WhatsApp Web's CSP

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'FETCH_WEBHOOK') {
    let { url, data } = message;
    
    if (!url) {
      console.warn('Background: No webhook URL provided');
      sendResponse({ success: false, error: 'URL do Webhook não configurada.' });
      return true;
    }

    // Basic sanitization
    url = url.trim();
    if (url.includes('#!')) {
      console.warn('Background: Webhook URL seems to be a dashboard URL, not an endpoint URL.');
    }

    console.log('Background: Sending webhook data to:', url);

    fetch(url, {
      method: 'POST',
      mode: 'cors',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(data)
    })
    .then(async response => {
      const isHtml = response.headers.get('content-type')?.includes('text/html');
      const resultText = await response.text();
      
      if (!response.ok) {
        console.error(`Background: Webhook error (${response.status}):`, resultText);
        sendResponse({ 
          success: false, 
          status: response.status, 
          error: `Erro no servidor (${response.status})`,
          data: resultText.slice(0, 200)
        });
      } else {
        console.log('Background: Webhook success:', response.status);
        sendResponse({ 
          success: true, 
          status: response.status, 
          data: resultText.slice(0, 100) 
        });
      }
    })
    .catch(error => {
      console.error('Background: Webhook fetch failure:', error);
      sendResponse({ success: false, error: error.message });
    });

    return true; // Keep channel open for async response
  }
});
