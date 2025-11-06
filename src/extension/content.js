// Helper: Log debug info
function logAI(msg) {
    console.log('[AI Chat Extension]', msg);
}

// Get the latest message from WhatsApp chat
function getLatestMessage() {
    try {
        // Select all spans that contain message text
        const messageSpans = document.querySelectorAll('span.selectable-text.copyable-text');
        if (messageSpans.length > 0) {
            // The last one is the latest message
            const lastSpan = messageSpans[messageSpans.length - 1];
            // Sometimes the actual text is in an inner span, sometimes not
            const innerSpan = lastSpan.querySelector('span');
            const msg = innerSpan ? innerSpan.textContent : lastSpan.textContent;
            logAI('Latest message found: ' + msg);
            return msg;
        }
        logAI('No message found.');
        return '';
    } catch (error) {
        logAI('Error getting latest message: ' + error);
        return '';
    }
}

// Get all messages in the current WhatsApp chat as an array of strings
function getChatContext() {
    try {
        const messageSpans = document.querySelectorAll('span.selectable-text.copyable-text');
        const messages = Array.from(messageSpans).map(span => {
            const innerSpan = span.querySelector('span');
            return innerSpan ? innerSpan.textContent : span.textContent;
        });
        logAI('Collected chat context with ' + messages.length + ' messages.');
        return messages;
    } catch (error) {
        logAI('Error getting chat context: ' + error);
        return [];
    }
}

// Call the backend API to get AI suggestion
async function getAISuggestion(message, tone, context) {
    try {
        const response = await fetch('http://localhost:8000/suggest', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                message: message,
                tone: tone,
                context: context
            })
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        return data.suggestion;
    } catch (error) {
        logAI('Error calling AI API: ' + error);
        return 'Sorry, I could not generate a suggestion right now.';
    }
}

// Find the microphone button in the chat input area
function findMicButton() {
    const footer = document.querySelector('footer');
    if (!footer) return null;
    // Try to find the mic button by aria-label
    let micBtn = footer.querySelector('button[aria-label="Send voice message"]');
    if (!micBtn) {
        // Fallback: last button in the footer
        const buttons = footer.querySelectorAll('button');
        micBtn = buttons[buttons.length - 1];
    }
    return micBtn;
}

// Inject the AI button only if not already present
function injectAIBtn() {
    const footer = document.querySelector('footer');
    if (!footer) {
        logAI('Footer not found.');
        return;
    }
    // Only inject if not already present
    if (footer.querySelector('#ai-chat-btn')) {
        // Button is already present, do nothing
        return;
    }
    const micBtn = findMicButton();
    if (!micBtn) {
        logAI('Mic button not found.');
        return;
    }
    // Create the button
    const btn = document.createElement('button');
    btn.id = 'ai-chat-btn';
    btn.title = 'Get AI Suggestions';
    btn.style.marginRight = '8px';
    btn.style.background = 'transparent';
    btn.style.border = 'none';
    btn.style.cursor = 'pointer';
    btn.style.display = 'flex';
    btn.style.alignItems = 'center';

    // Add icon image
    const img = document.createElement('img');
    img.src = chrome.runtime.getURL('icon.png');
    img.alt = 'AI';
    img.style.width = '24px';
    img.style.height = '24px';
    img.onerror = function() {
        logAI('Failed to load icon.png: ' + img.src);
    };
    btn.appendChild(img);

    btn.addEventListener('click', () => {
        logAI('AI button clicked.');
        showAIModal();
    });

    // Inject the button just before the mic button
    micBtn.parentNode.insertBefore(btn, micBtn);
    logAI('AI button injected before mic button.');
}

// Show the in-page AI modal (draggable and resizable)
function showAIModal() {
    // Prevent multiple modals
    if (document.getElementById('ai-modal')) return;

    // Modal container
    const modal = document.createElement('div');
    modal.id = 'ai-modal';
    modal.style.position = 'fixed';
    modal.style.top = '50%';
    modal.style.left = '50%';
    modal.style.transform = 'translate(-50%, -50%)';
    modal.style.background = '#fff';
    modal.style.border = '1px solid #ccc';
    modal.style.borderRadius = '8px';
    modal.style.boxShadow = '0 2px 16px rgba(0,0,0,0.2)';
    modal.style.zIndex = '9999';
    modal.style.padding = '24px 20px 20px 20px';
    modal.style.minWidth = '300px';
    modal.style.maxWidth = '90vw';
    modal.style.fontFamily = 'Arial, sans-serif';
    modal.style.width = '350px';
    modal.style.height = 'auto';
    modal.style.resize = 'none'; // We'll handle resizing manually

    // --- Draggable logic ---
    let isDragging = false;
    let dragOffsetX = 0;
    let dragOffsetY = 0;

    // Header (for dragging)
    const header = document.createElement('div');
    header.style.cursor = 'move';
    header.style.userSelect = 'none';
    header.style.position = 'relative';
    header.style.height = '32px';
    header.style.margin = '-24px -20px 8px -20px';
    header.style.display = 'flex';
    header.style.alignItems = 'center';
    header.style.justifyContent = 'space-between';

    // Title
    const title = document.createElement('h3');
    title.textContent = 'AI Chat Suggestions';
    title.style.margin = '0 0 0 8px';
    title.style.fontSize = '18px';
    title.style.flex = '1';
    header.appendChild(title);

    // Close button
    const closeBtn = document.createElement('button');
    closeBtn.textContent = '×';
    closeBtn.style.background = 'transparent';
    closeBtn.style.border = 'none';
    closeBtn.style.fontSize = '24px';
    closeBtn.style.cursor = 'pointer';
    closeBtn.style.marginRight = '8px';
    closeBtn.addEventListener('click', () => {
        modal.remove(); // Only remove the modal, not the button
        logAI('AI modal closed.');
    });
    header.appendChild(closeBtn);
    modal.appendChild(header);

    // Drag events
    header.addEventListener('mousedown', (e) => {
        isDragging = true;
        dragOffsetX = e.clientX - modal.getBoundingClientRect().left;
        dragOffsetY = e.clientY - modal.getBoundingClientRect().top;
        document.body.style.userSelect = 'none';
    });
    document.addEventListener('mousemove', onDragMove);
    document.addEventListener('mouseup', onDragEnd);
    function onDragMove(e) {
        if (!isDragging) return;
        modal.style.left = e.clientX - dragOffsetX + 'px';
        modal.style.top = e.clientY - dragOffsetY + 'px';
        modal.style.transform = '';
    }
    function onDragEnd() {
        isDragging = false;
        document.body.style.userSelect = '';
    }

    // Message display
    const messageLabel = document.createElement('label');
    messageLabel.textContent = 'Latest Message:';
    messageLabel.style.display = 'block';
    messageLabel.style.marginTop = '8px';
    modal.appendChild(messageLabel);

    const messageDisplay = document.createElement('div');
    messageDisplay.id = 'ai-message-display';
    messageDisplay.style.padding = '8px';
    messageDisplay.style.background = '#f5f5f5';
    messageDisplay.style.borderRadius = '4px';
    messageDisplay.style.marginBottom = '12px';
    messageDisplay.style.fontSize = '14px';
    messageDisplay.style.minHeight = '20px';
    modal.appendChild(messageDisplay);

    // Tone selection
    const label = document.createElement('label');
    label.textContent = 'Tone:';
    label.setAttribute('for', 'ai-tone');
    modal.appendChild(label);

    const select = document.createElement('select');
    select.id = 'ai-tone';
    select.style.margin = '8px 0 12px 0';
    select.style.width = '100%';
    ['Friendly', 'Assertive', 'Apologetic', 'Supportive'].forEach(tone => {
        const option = document.createElement('option');
        option.value = tone.toLowerCase();
        option.textContent = tone;
        select.appendChild(option);
    });
    modal.appendChild(select);

    // Get Suggestion button
    const getBtn = document.createElement('button');
    getBtn.textContent = 'Get Suggestion';
    getBtn.style.width = '100%';
    getBtn.style.marginBottom = '12px';
    getBtn.style.padding = '8px';
    getBtn.style.background = '#4CAF50';
    getBtn.style.color = '#fff';
    getBtn.style.border = 'none';
    getBtn.style.borderRadius = '4px';
    getBtn.style.cursor = 'pointer';
    getBtn.style.fontSize = '16px';
    modal.appendChild(getBtn);

    // Suggestions placeholder
    const suggestionsDiv = document.createElement('div');
    suggestionsDiv.id = 'ai-suggestions';
    suggestionsDiv.textContent = 'No suggestion yet.';
    suggestionsDiv.style.marginTop = '8px';
    modal.appendChild(suggestionsDiv);

    // Get Suggestion logic
    getBtn.addEventListener('click', async () => {
        const tone = select.value;
        const message = getLatestMessage();
        const context = getChatContext();
        
        // Update message display
        messageDisplay.textContent = message || 'No message found';
        
        // Show loading state
        getBtn.textContent = 'Getting suggestion...';
        getBtn.disabled = true;
        suggestionsDiv.textContent = 'Generating suggestion...';
        
        try {
            const suggestion = await getAISuggestion(message, tone, context);
            suggestionsDiv.textContent = suggestion;
            logAI('Suggestion generated for tone: ' + tone);
        } catch (error) {
            suggestionsDiv.textContent = 'Error generating suggestion. Please try again.';
            logAI('Error: ' + error);
        } finally {
            getBtn.textContent = 'Get Suggestion';
            getBtn.disabled = false;
        }
    });

    // --- Resizable logic ---
    const resizeHandle = document.createElement('div');
    resizeHandle.style.width = '18px';
    resizeHandle.style.height = '18px';
    resizeHandle.style.position = 'absolute';
    resizeHandle.style.right = '2px';
    resizeHandle.style.bottom = '2px';
    resizeHandle.style.cursor = 'nwse-resize';
    resizeHandle.style.background = 'transparent';
    resizeHandle.style.zIndex = '10000';
    modal.appendChild(resizeHandle);

    let isResizing = false;
    let startWidth, startHeight, startX, startY;
    resizeHandle.addEventListener('mousedown', (e) => {
        e.preventDefault();
        isResizing = true;
        startWidth = modal.offsetWidth;
        startHeight = modal.offsetHeight;
        startX = e.clientX;
        startY = e.clientY;
        document.body.style.userSelect = 'none';
    });
    document.addEventListener('mousemove', onResizeMove);
    document.addEventListener('mouseup', onResizeEnd);
    function onResizeMove(e) {
        if (!isResizing) return;
        const newWidth = Math.max(250, startWidth + (e.clientX - startX));
        const newHeight = Math.max(120, startHeight + (e.clientY - startY));
        modal.style.width = newWidth + 'px';
        modal.style.height = newHeight + 'px';
        modal.style.maxWidth = '95vw';
        modal.style.maxHeight = '95vh';
        modal.style.transform = '';
    }
    function onResizeEnd() {
        isResizing = false;
        document.body.style.userSelect = '';
    }

    document.body.appendChild(modal);
    logAI('AI modal shown.');
}

// Robustly observe the chat input/footer area for changes and always re-inject the button if missing
function observeFooter() {
    function tryObserve() {
        const footer = document.querySelector('footer');
        if (!footer) {
            logAI('Footer not found for observer. Retrying in 1s...');
            setTimeout(tryObserve, 1000);
            return;
        }
        const observer = new MutationObserver(() => {
            injectAIBtn(); // Always check and re-inject if needed
        });
        observer.observe(footer, { childList: true, subtree: true });
        // Initial injection
        injectAIBtn();
        logAI('Footer observer set.');
    }
    tryObserve();
}

// Start observing the footer
observeFooter(); 