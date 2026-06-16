// inject.js
// This script runs in the actual page context to access WhatsApp's internal Store

(function() {
  function getStore() {
    const selectors = [
      {
        check: () => window.WWebJS,
        get: () => window.WWebJS
      },
      {
        check: () => window.mook,
        get: () => window.mook
      }
    ];

    // Try to find the Store via common internal keys
    if (window.require) {
      try {
        const modules = ['WAWebChat', 'WAWebChatModel', 'WAWebChatCollection', 'WAWebWindowModel'];
        // This is a simplified version of what tools like WWebJS do
      } catch (e) {}
    }
    return null;
  }

  window.addEventListener('message', async (event) => {
    if (event.source !== window || !event.data.type) return;

    if (event.data.type === 'OPEN_CHAT') {
      const number = event.data.number;
      // Format number for WA ID
      const jid = number.includes('@') ? number : `${number}@c.us`;
      
      try {
        // Attempting a direct URL-based navigation first as it's the most "native" non-hacky way
        // that often triggers the internal Store correctly.
        const link = document.createElement('a');
        link.setAttribute('href', `whatsapp://send?phone=${number.replace(/\D/g, '')}`);
        link.click();
        
        // Alternative: Use the internal window.Store if we can find it
        // Most reliable way for automation is often triggering the "new chat" UI
        const searchInput = document.querySelector('div[data-testid="chat-list-search-container"] [contenteditable="true"]');
        if (searchInput) {
          searchInput.focus();
          document.execCommand('selectAll', false, null);
          document.execCommand('delete', false, null);
          document.execCommand('insertText', false, number);
          searchInput.dispatchEvent(new Event('input', { bubbles: true }));
        }
      } catch (e) {
        console.error('Injection error:', e);
      }
    }
  });
})();
