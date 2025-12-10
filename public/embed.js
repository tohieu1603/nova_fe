/**
 * Nova AI Sales - Chat Widget Embed Script
 * Usage: <script src="https://your-domain.com/embed.js" data-shop-id="YOUR_SHOP_ID"></script>
 */
(function() {
  'use strict';

  // Get script element and config
  var script = document.currentScript || (function() {
    var scripts = document.getElementsByTagName('script');
    return scripts[scripts.length - 1];
  })();

  var config = {
    shopId: script.getAttribute('data-shop-id') || 'default',
    position: script.getAttribute('data-position') || 'bottom-right',
    primaryColor: script.getAttribute('data-primary-color') || '#4F46E5',
    greeting: script.getAttribute('data-greeting') || 'Xin chao! Minh co the giup gi cho ban?',
    buttonText: script.getAttribute('data-button-text') || '',
    buttonSize: script.getAttribute('data-button-size') || '60',
    zIndex: script.getAttribute('data-z-index') || '9999',
    host: script.getAttribute('data-host') || script.src.replace(/\/embed\.js.*$/, '')
  };

  // Styles
  var styles = document.createElement('style');
  styles.textContent = `
    #nova-chat-widget-container {
      position: fixed;
      z-index: ${config.zIndex};
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    }
    #nova-chat-widget-container.bottom-right {
      bottom: 20px;
      right: 20px;
    }
    #nova-chat-widget-container.bottom-left {
      bottom: 20px;
      left: 20px;
    }
    #nova-chat-widget-container.top-right {
      top: 20px;
      right: 20px;
    }
    #nova-chat-widget-container.top-left {
      top: 20px;
      left: 20px;
    }
    #nova-chat-button {
      width: ${config.buttonSize}px;
      height: ${config.buttonSize}px;
      border-radius: 50%;
      background: ${config.primaryColor};
      border: none;
      cursor: pointer;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
      display: flex;
      align-items: center;
      justify-content: center;
      transition: transform 0.2s, box-shadow 0.2s;
    }
    #nova-chat-button:hover {
      transform: scale(1.05);
      box-shadow: 0 6px 25px rgba(0, 0, 0, 0.2);
    }
    #nova-chat-button svg {
      width: 28px;
      height: 28px;
      fill: white;
    }
    #nova-chat-button.open svg.chat-icon {
      display: none;
    }
    #nova-chat-button.open svg.close-icon {
      display: block;
    }
    #nova-chat-button svg.close-icon {
      display: none;
    }
    #nova-chat-iframe-container {
      position: absolute;
      width: 380px;
      height: 580px;
      max-height: calc(100vh - 100px);
      border-radius: 16px;
      overflow: hidden;
      box-shadow: 0 10px 40px rgba(0, 0, 0, 0.2);
      display: none;
      background: white;
    }
    #nova-chat-widget-container.bottom-right #nova-chat-iframe-container {
      bottom: 70px;
      right: 0;
    }
    #nova-chat-widget-container.bottom-left #nova-chat-iframe-container {
      bottom: 70px;
      left: 0;
    }
    #nova-chat-widget-container.top-right #nova-chat-iframe-container {
      top: 70px;
      right: 0;
    }
    #nova-chat-widget-container.top-left #nova-chat-iframe-container {
      top: 70px;
      left: 0;
    }
    #nova-chat-iframe-container.open {
      display: block;
      animation: nova-slide-up 0.3s ease-out;
    }
    #nova-chat-iframe {
      width: 100%;
      height: 100%;
      border: none;
    }
    #nova-chat-greeting {
      position: absolute;
      bottom: 70px;
      right: 0;
      background: white;
      padding: 12px 16px;
      border-radius: 12px;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
      max-width: 250px;
      font-size: 14px;
      color: #333;
      display: none;
      animation: nova-fade-in 0.3s ease-out;
    }
    #nova-chat-widget-container.bottom-left #nova-chat-greeting {
      right: auto;
      left: 0;
    }
    #nova-chat-greeting.show {
      display: block;
    }
    #nova-chat-greeting-close {
      position: absolute;
      top: -8px;
      right: -8px;
      width: 20px;
      height: 20px;
      border-radius: 50%;
      background: #666;
      border: none;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    #nova-chat-greeting-close svg {
      width: 12px;
      height: 12px;
      fill: white;
    }
    @keyframes nova-slide-up {
      from {
        opacity: 0;
        transform: translateY(20px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }
    @keyframes nova-fade-in {
      from { opacity: 0; }
      to { opacity: 1; }
    }
    @media (max-width: 480px) {
      #nova-chat-iframe-container {
        width: calc(100vw - 20px);
        height: calc(100vh - 100px);
        right: 10px !important;
        left: 10px !important;
        bottom: 80px !important;
        top: auto !important;
      }
      #nova-chat-widget-container {
        right: 10px !important;
        left: auto !important;
        bottom: 10px !important;
      }
    }
  `;
  document.head.appendChild(styles);

  // Create container
  var container = document.createElement('div');
  container.id = 'nova-chat-widget-container';
  container.className = config.position;

  // Greeting bubble
  var greeting = document.createElement('div');
  greeting.id = 'nova-chat-greeting';
  greeting.innerHTML = `
    <button id="nova-chat-greeting-close">
      <svg viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
    </button>
    ${config.greeting}
  `;

  // Chat button
  var button = document.createElement('button');
  button.id = 'nova-chat-button';
  button.innerHTML = `
    <svg class="chat-icon" viewBox="0 0 24 24">
      <path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H6l-2 2V4h16v12z"/>
    </svg>
    <svg class="close-icon" viewBox="0 0 24 24">
      <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/>
    </svg>
  `;

  // Iframe container
  var iframeContainer = document.createElement('div');
  iframeContainer.id = 'nova-chat-iframe-container';

  // Iframe
  var iframe = document.createElement('iframe');
  iframe.id = 'nova-chat-iframe';
  iframe.title = 'Nova AI Chat';
  iframe.setAttribute('loading', 'lazy');

  // Build iframe URL with params
  var iframeUrl = config.host + '/widget?shop=' + encodeURIComponent(config.shopId) +
    '&color=' + encodeURIComponent(config.primaryColor) +
    '&ref=' + encodeURIComponent(window.location.href);

  iframeContainer.appendChild(iframe);
  container.appendChild(greeting);
  container.appendChild(iframeContainer);
  container.appendChild(button);
  document.body.appendChild(container);

  // State
  var isOpen = false;
  var iframeLoaded = false;
  var greetingShown = false;
  var greetingDismissed = localStorage.getItem('nova_greeting_dismissed') === 'true';

  // Toggle chat
  function toggleChat() {
    isOpen = !isOpen;

    if (isOpen) {
      // Load iframe on first open
      if (!iframeLoaded) {
        iframe.src = iframeUrl;
        iframeLoaded = true;
      }
      iframeContainer.classList.add('open');
      button.classList.add('open');
      greeting.classList.remove('show');
    } else {
      iframeContainer.classList.remove('open');
      button.classList.remove('open');
    }

    // Send message to iframe
    if (iframe.contentWindow) {
      iframe.contentWindow.postMessage({ type: 'nova-widget-toggle', isOpen: isOpen }, '*');
    }
  }

  // Show greeting after delay
  function showGreeting() {
    if (!greetingDismissed && !isOpen && !greetingShown) {
      setTimeout(function() {
        if (!isOpen) {
          greeting.classList.add('show');
          greetingShown = true;
        }
      }, 3000);
    }
  }

  // Event listeners
  button.addEventListener('click', toggleChat);

  greeting.addEventListener('click', function(e) {
    if (e.target.id !== 'nova-chat-greeting-close' && !e.target.closest('#nova-chat-greeting-close')) {
      toggleChat();
    }
  });

  document.getElementById('nova-chat-greeting-close').addEventListener('click', function(e) {
    e.stopPropagation();
    greeting.classList.remove('show');
    greetingDismissed = true;
    localStorage.setItem('nova_greeting_dismissed', 'true');
  });

  // Listen for messages from iframe
  window.addEventListener('message', function(event) {
    if (event.data && event.data.type === 'nova-close-widget') {
      if (isOpen) toggleChat();
    }
    if (event.data && event.data.type === 'nova-widget-ready') {
      // Widget loaded successfully
    }
  });

  // Show greeting on load
  showGreeting();

  // Expose API
  window.NovaChat = {
    open: function() { if (!isOpen) toggleChat(); },
    close: function() { if (isOpen) toggleChat(); },
    toggle: toggleChat,
    isOpen: function() { return isOpen; }
  };

})();
