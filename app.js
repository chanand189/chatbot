/* ==========================================================================
   CHATBOT STATE MANAGEMENT
   ========================================================================== */
const state = {
  chats: JSON.parse(localStorage.getItem('chats')) || [],
  currentChatId: localStorage.getItem('currentChatId') || null,
  activeModel: localStorage.getItem('activeModel') || 'gpt-5.1',
  theme: localStorage.getItem('theme') || 'dark',
  settings: JSON.parse(localStorage.getItem('settings')) || {
    simulationMode: true,
    apiKey: '',
    apiModel: 'gpt-4o',
    apiBaseUrl: 'https://api.openai.com/v1'
  }
};

// DOM Cache Elements
const bodyEl = document.body;
const sidebarEl = document.getElementById('sidebar');
const sidebarToggleCloseBtn = document.getElementById('sidebar-toggle-close');
const sidebarToggleOpenBtn = document.getElementById('sidebar-toggle-open');
const newChatBtn = document.getElementById('new-chat-btn');
const historyTodayEl = document.getElementById('history-today');
const historyContainerEl = document.getElementById('history-container');
const apiStatusBadge = document.getElementById('api-status-badge');
const settingsBtn = document.getElementById('settings-btn');
const modelDropdownBtn = document.getElementById('model-dropdown-btn');
const modelDropdownMenu = document.getElementById('model-dropdown-menu');
const modelNameText = modelDropdownBtn.querySelector('.model-name-text');
const themeToggleBtn = document.getElementById('theme-toggle');
const welcomeContainer = document.getElementById('welcome-container');
const messagesContainer = document.getElementById('messages-container');
const chatViewport = document.getElementById('chat-viewport');
const chatInput = document.getElementById('chat-input');
const charCounter = document.getElementById('char-counter');
const sendBtn = document.getElementById('send-btn');
const suggestionCards = document.querySelectorAll('.suggestion-card');
const settingsModal = document.getElementById('settings-modal');
const closeModalBtn = document.getElementById('close-modal-btn');
const simulationToggle = document.getElementById('simulation-toggle');
const apiKeyGroup = document.getElementById('api-key-group');
const apiModelOverrideGroup = document.getElementById('api-model-override-group');
const apiBaseUrlGroup = document.getElementById('api-base-url-group');
const openaiApiKeyInput = document.getElementById('openai-api-key');
const openaiBaseUrlInput = document.getElementById('openai-base-url');
const apiModelSelect = document.getElementById('api-model-select');
const viewPasswordBtn = document.getElementById('view-password-btn');
const saveSettingsBtn = document.getElementById('save-settings-btn');
const resetSettingsBtn = document.getElementById('reset-settings-btn');

/* ==========================================================================
   INITIALIZATION & THEMES
   ========================================================================== */
function init() {
  // Apply initial theme
  applyTheme(state.theme);
  
  // Set up API status badge
  updateApiBadge();
  
  // Render Sidebar Chats
  renderSidebarHistory();
  
  // Load Active Chat or New Chat State
  if (state.currentChatId) {
    const activeChat = state.chats.find(c => c.id === state.currentChatId);
    if (activeChat) {
      loadChat(state.currentChatId);
    } else {
      startNewChat();
    }
  } else {
    startNewChat();
  }

  // Bind Model UI Selector
  updateModelSelectorUI();

  // Settings initial visibility
  toggleSettingsFields(state.settings.simulationMode);
  openaiApiKeyInput.value = state.settings.apiKey || '';
  openaiBaseUrlInput.value = state.settings.apiBaseUrl || 'https://api.openai.com/v1';
  apiModelSelect.value = state.settings.apiModel || 'gpt-4o';
  simulationToggle.checked = state.settings.simulationMode;
}

function applyTheme(theme) {
  if (theme === 'light') {
    bodyEl.classList.remove('dark-theme');
    bodyEl.classList.add('light-theme');
  } else {
    bodyEl.classList.remove('light-theme');
    bodyEl.classList.add('dark-theme');
  }
  localStorage.setItem('theme', theme);
  state.theme = theme;
}

function updateApiBadge() {
  const dot = apiStatusBadge.querySelector('.status-dot');
  const text = apiStatusBadge.querySelector('.status-text');
  if (state.settings.simulationMode) {
    dot.className = 'status-dot simulated';
    text.textContent = 'Simulated GPT-5.1';
  } else {
    dot.className = 'status-dot active';
    text.textContent = `API: ${state.settings.apiModel}`;
  }
}

/* ==========================================================================
   SIDEBAR & CHAT ACTIONS
   ========================================================================== */
function saveStateToStorage() {
  localStorage.setItem('chats', JSON.stringify(state.chats));
  localStorage.setItem('currentChatId', state.currentChatId);
}

function startNewChat() {
  state.currentChatId = null;
  localStorage.removeItem('currentChatId');
  
  // Show welcome page, clear chat stream
  welcomeContainer.style.display = 'flex';
  messagesContainer.innerHTML = '';
  chatInput.value = '';
  updateTextareaHeight();
  
  // Deactivate all sidebar items
  document.querySelectorAll('.history-item').forEach(item => item.classList.remove('active'));
}

function loadChat(chatId) {
  state.currentChatId = chatId;
  localStorage.setItem('currentChatId', chatId);
  
  const chat = state.chats.find(c => c.id === chatId);
  if (!chat) return;

  welcomeContainer.style.display = 'none';
  messagesContainer.innerHTML = '';

  // Render messages
  chat.messages.forEach(msg => {
    appendMessageHTML(msg.role, msg.content, false, msg.reasoning);
  });

  // Highlight active sidebar item
  document.querySelectorAll('.history-item').forEach(item => {
    item.classList.toggle('active', item.dataset.id === chatId);
  });

  // Scroll to bottom
  scrollToBottom();
}

function deleteChat(chatId, e) {
  if (e) e.stopPropagation();
  
  // Filter chat
  state.chats = state.chats.filter(c => c.id !== chatId);
  
  if (state.currentChatId === chatId) {
    startNewChat();
  }
  
  saveStateToStorage();
  renderSidebarHistory();
}

function renameChat(chatId, e) {
  if (e) e.stopPropagation();
  
  const chat = state.chats.find(c => c.id === chatId);
  if (!chat) return;

  const currentTitle = chat.title;
  const newTitle = prompt('Rename conversation:', currentTitle);
  if (newTitle && newTitle.trim()) {
    chat.title = newTitle.trim();
    saveStateToStorage();
    renderSidebarHistory();
  }
}

function renderSidebarHistory() {
  historyTodayEl.innerHTML = '';
  
  if (state.chats.length === 0) {
    historyTodayEl.innerHTML = `<div class="history-title" style="padding-left:12px; color:var(--text-muted); font-size:12px; text-transform:none; font-weight:400; margin-top:8px;">No recent chats</div>`;
    return;
  }

  // Sort chats by date (newest first)
  const sortedChats = [...state.chats].sort((a, b) => b.date - a.date);

  sortedChats.forEach(chat => {
    const item = document.createElement('div');
    item.className = `history-item ${chat.id === state.currentChatId ? 'active' : ''}`;
    item.dataset.id = chat.id;
    item.innerHTML = `
      <div class="history-item-title">${escapeHTML(chat.title)}</div>
      <div class="history-item-actions">
        <button class="action-mini-btn rename-btn" title="Rename chat">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
        </button>
        <button class="action-mini-btn delete-btn" title="Delete chat">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M10 11v6M14 11v6"/></svg>
        </button>
      </div>
    `;

    // Click triggers
    item.addEventListener('click', () => loadChat(chat.id));
    item.querySelector('.rename-btn').addEventListener('click', (e) => renameChat(chat.id, e));
    item.querySelector('.delete-btn').addEventListener('click', (e) => deleteChat(chat.id, e));

    historyTodayEl.appendChild(item);
  });
}

/* ==========================================================================
   MARKDOWN AND SYNTAX RENDERING
   ========================================================================== */
function escapeHTML(str) {
  return str.replace(/[&<>'"]/g, 
    tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
  );
}

function parseMarkdown(text) {
  let html = escapeHTML(text);

  // 1. Fenced Code Blocks: ```lang \n code \n ```
  const codeBlockRegex = /```(\w*)\n([\s\S]*?)```/g;
  html = html.replace(codeBlockRegex, (match, lang, code) => {
    const language = lang || 'javascript';
    const cleanCode = code.trim();
    return `
      <div class="code-block-container">
        <div class="code-header">
          <span class="code-lang-label">${escapeHTML(language)}</span>
          <button class="copy-code-btn" onclick="copyCodeBlock(this)">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
            </svg>
            <span>Copy code</span>
          </button>
        </div>
        <pre class="code-body"><code class="language-${escapeHTML(language)}">${cleanCode}</code></pre>
      </div>
    `;
  });

  // 2. Inline Code: `code`
  html = html.replace(/`([^`\n]+)`/g, '<code>$1</code>');

  // 3. Bold: **text**
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

  // 4. Bullet lists: lines starting with "- " or "* "
  const lines = html.split('\n');
  let insideList = false;
  let formattedLines = [];

  for (let i = 0; i < lines.length; i++) {
    let line = lines[i];
    if (line.startsWith('- ') || line.startsWith('* ')) {
      if (!insideList) {
        insideList = true;
        formattedLines.push('<ul>');
      }
      formattedLines.push(`<li>${line.substring(2)}</li>`);
    } else if (/^\d+\.\s/.test(line)) { // Numbered lists e.g. "1. "
      if (!insideList) {
        insideList = true;
        formattedLines.push('<ol>');
      }
      const itemText = line.replace(/^\d+\.\s/, '');
      formattedLines.push(`<li>${itemText}</li>`);
    } else {
      if (insideList) {
        insideList = false;
        formattedLines.push('</ul>'); // Simple fallback close tag
      }
      if (line.trim() !== '') {
        // If not in standard custom block elements
        if (!line.includes('<div class="code-block-container"') && !line.includes('<pre') && !line.includes('<li') && !line.includes('<ul') && !line.includes('</ul') && !line.includes('<ol')) {
          formattedLines.push(`<p>${line}</p>`);
        } else {
          formattedLines.push(line);
        }
      }
    }
  }
  
  if (insideList) {
    formattedLines.push('</ul>');
  }

  return formattedLines.join('\n');
}

// Global scope copy helper for inline clicks
window.copyCodeBlock = function(btn) {
  const container = btn.closest('.code-block-container');
  const codeEl = container.querySelector('.code-body code');
  
  navigator.clipboard.writeText(codeEl.innerText).then(() => {
    const textSpan = btn.querySelector('span');
    textSpan.textContent = 'Copied!';
    btn.style.color = '#10a37f';
    setTimeout(() => {
      textSpan.textContent = 'Copy code';
      btn.style.color = '';
    }, 2000);
  });
};

/* ==========================================================================
   CONVERSATION MESSAGE APPENDERS
   ========================================================================== */
function appendMessageHTML(role, content, isGenerating = false, reasoning = null) {
  const row = document.createElement('div');
  row.className = `message-row ${role === 'user' ? 'user-row' : 'assistant-row'} ${isGenerating ? 'generating' : ''}`;

  const avatar = document.createElement('div');
  avatar.className = 'message-avatar';
  if (role === 'user') {
    avatar.textContent = 'U';
  } else {
    avatar.textContent = '✦';
  }

  const contentWrapper = document.createElement('div');
  contentWrapper.className = 'message-content-wrapper';

  // If there's reasoning (thinking), render reasoning block
  let reasoningHTML = '';
  if (reasoning) {
    reasoningHTML = `
      <div class="reasoning-box">
        <div class="reasoning-header">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="9"/>
            <path d="M12 8v4l3 3"/>
          </svg>
          Deep Thought Synthesis
        </div>
        <div class="reasoning-content">${escapeHTML(reasoning)}</div>
      </div>
    `;
  }

  const bubble = document.createElement('div');
  bubble.className = 'message-bubble';
  bubble.innerHTML = reasoningHTML + (role === 'assistant' ? parseMarkdown(content) : escapeHTML(content));

  contentWrapper.appendChild(bubble);

  // If it's assistant and NOT generating, append minor actions
  if (role === 'assistant' && !isGenerating) {
    const actions = document.createElement('div');
    actions.className = 'message-actions';
    actions.innerHTML = `
      <button class="action-icon-btn copy-msg-btn" title="Copy reply">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
        </svg>
      </button>
      <button class="action-icon-btn rating-btn" title="Good response">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"/>
        </svg>
      </button>
    `;
    
    // Copy handler
    actions.querySelector('.copy-msg-btn').addEventListener('click', (e) => {
      navigator.clipboard.writeText(content).then(() => {
        actions.querySelector('.copy-msg-btn').innerHTML = `
          <svg viewBox="0 0 24 24" fill="none" stroke="#10a37f" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
        `;
        setTimeout(() => {
          actions.querySelector('.copy-msg-btn').innerHTML = `
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
          `;
        }, 1500);
      });
    });
    
    contentWrapper.appendChild(actions);
  }

  row.appendChild(avatar);
  row.appendChild(contentWrapper);
  messagesContainer.appendChild(row);
  return row;
}

function scrollToBottom() {
  chatViewport.scrollTop = chatViewport.scrollHeight;
}

/* ==========================================================================
   INTERACTIVE GPT-5.1 SIMULATOR DICTIONARY
   ========================================================================== */
function getSimulatedReasoningAndResponse(userText) {
  const text = userText.toLowerCase();
  
  // Prompt type: Code request
  if (text.includes('code') || text.includes('write a script') || text.includes('program') || text.includes('javascript') || text.includes('css') || text.includes('python')) {
    return {
      reasoning: "User is asking for software development or structural scripting. Applying advanced architectural layout rules. Need to supply beautiful code comments and optimized logic loops.",
      content: `Here is a custom, production-grade template designed with pure aesthetics, accessibility, and high efficiency:

\`\`\`javascript
// Advanced Streaming Controller Interface
class AgentCompletionEngine {
  constructor(endpoint, options = {}) {
    this.endpoint = endpoint;
    this.options = Object.assign({
      model: "gpt-5.1-preview",
      temperature: 0.28,
      stream: true
    }, options);
  }

  async *streamCompletion(prompt) {
    const payload = JSON.stringify({
      model: this.options.model,
      prompt: prompt,
      temperature: this.options.temperature
    });

    const response = await fetch(this.endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: payload
    });

    const reader = response.body.getReader();
    const decoder = new TextDecoder("utf-8");
    let isDone = false;

    while (!isDone) {
      const { value, done } = await reader.read();
      isDone = done;
      if (value) {
        yield decoder.decode(value);
      }
    }
  }
}
\`\`\`

- **Reasoning First**: Built using optimized JavaScript generators that yield values directly as standard events.
- **Zero-Dependency**: Plugs directly into any modern web framework or client interface.
- **High Performance**: Memory-efficient stream parsing buffer locks memory cycles correctly.`
    };
  }

  // Suggestion card prompts mapping
  if (text.includes('delay with grace') || text.includes('email explaining')) {
    return {
      reasoning: "Crafting a corporate-yet-human outreach communicating delay of a milestone. Balance professional credibility with authentic relationship management.",
      content: `Subject: Important Update: Adjusting our Launch Timeline & Commitment to Excellence

Dear Team,

I hope you are having an exceptional week.

I am writing to share a transparent update regarding our upcoming launch milestone. To guarantee that this release meets the extreme level of performance, aesthetic beauty, and feature completion we collectively stand for, we have decided to adjust our official release target by exactly 14 business days. 

This decision was not made lightly. However, our beta-stage regression checks showed minor micro-interaction inconsistencies on modern viewport scaling. By executing this adjustment, we allow ourselves the necessary room to perfect these flows without burning out the team or releasing a compromised experience.

We deeply appreciate your continued trust, feedback, and shared passion for delivering only the highest standard of products.

Warmest regards,
Antigravity Launch Lead`
    };
  }

  if (text.includes('quantum') || text.includes('spinning coin')) {
    return {
      reasoning: "Explaining highly complex physical concepts using intuitive physical analogies for a 5-year-old child. Visual elements first.",
      content: `Imagine I give you a normal metal coin. 

If we place the coin on the table, it is either **Heads** or **Tails**. That is how a regular computer works—everything must be a strict "yes" or a "no" (we call these bits).

But now, imagine you spin that coin on the table as fast as you can! 

While the coin is spinning round and round, is it Heads? Or is it Tails? 

It is actually **both at the same time**! It is a beautiful blur of heads-and-tails. 

In a quantum computer, our special tiny particles can spin just like that coin. We call this **Superposition**. It lets the computer think about thousands of options all at the exact same second, finding answers as fast as lightning!`
    };
  }

  if (text.includes('spaceship') || text.includes('names for')) {
    return {
      reasoning: "Generating creative, futuristic, highly advanced nautical/sci-fi spaceship naming matrices with logical classifications.",
      content: `Here are 10 distinct, highly resonant sci-fi names for an advanced AI space cruiser:

1. **The Singularity Horizon** - A title conveying boundless gravity and infinite intelligence.
2. **Eidolon Prime** - Greek for 'phantom' or 'perfect image', ideal for a vessel with state-of-the-art cloaking.
3. **Hyperion’s Reverie** - Elegant and poetic, denoting an AI that dreams between galaxies.
4. **Chronos Sentinel** - Suggests a ship that guards the timelines of deep space travel.
5. **The Astraea Spark** - Astraea was the goddess of justice; represents hope in dark nebula voids.
6. **Zenith Voyager** - Simple, clean, representing peak computational power and speed.
7. **Nebula Sovereign** - Powerful and dominating, for ships commanding vast sectors.
8. **Vector of Promise** - An optimistic mathematical designator.
9. **Solitude of Euclid** - For an AI spaceship that operates alone in highly geometric extra-dimensional paths.
10. **Aetherius Apex** - Utilizing the ancient classical element 'aether', symbolizing the highest point of achievement.`
    };
  }

  // Fallback default dynamic responder
  return {
    reasoning: `Synthesizing conceptual reply to prompt: "${userText.substring(0, 30)}...". Context matrix loaded. Executing structured GPT-5.1 preview response.`,
    content: `Thank you for sharing that prompt. As an advanced GPT-5.1 intelligence engine, here is a structured synthesis based on your query:

- **Futuristic Context Integration**: The model evaluates multiple logical steps concurrently rather than linear sentence formulation.
- **Enhanced Accuracy**: Reasoning paths ensure that all conceptual assertions are verified against real-time relational maps before formatting.

How would you like to build on this framework or expand this specific idea?`
  };
}

/* ==========================================================================
   CORE MESSAGE SENDING PROCESS (SIMULATION & OPENAI API STREAMS)
   ========================================================================== */
async function sendMessage() {
  const text = chatInput.value.trim();
  if (!text) return;

  // Clear Input, disable button, auto-resize textarea
  chatInput.value = '';
  updateTextareaHeight();
  sendBtn.classList.add('disabled');

  // Hide welcome page
  welcomeContainer.style.display = 'none';

  // 1. Create or Find Active Chat Session
  let chat;
  if (!state.currentChatId) {
    const id = 'chat_' + Date.now();
    chat = {
      id: id,
      title: text.substring(0, 30) + (text.length > 30 ? '...' : ''),
      messages: [],
      date: Date.now()
    };
    state.chats.push(chat);
    state.currentChatId = id;
    renderSidebarHistory();
  } else {
    chat = state.chats.find(c => c.id === state.currentChatId);
  }

  // 2. Append User Message
  const userMsg = { role: 'user', content: text };
  chat.messages.push(userMsg);
  appendMessageHTML('user', text);
  scrollToBottom();

  // 3. Setup Generating Bubble
  const loadingRow = appendMessageHTML('assistant', '', true);
  const bubble = loadingRow.querySelector('.message-bubble');
  
  // Render loading indicator inside bubble first
  bubble.innerHTML = `
    <div class="typing-indicator">
      <div class="typing-dot"></div>
      <div class="typing-dot"></div>
      <div class="typing-dot"></div>
    </div>
  `;
  scrollToBottom();

  // Save changes
  saveStateToStorage();

  // 4. Fire API or Simulation stream
  if (state.settings.simulationMode) {
    await runSimulatedGeneration(text, loadingRow, chat);
  } else {
    await runRealAPIGeneration(text, loadingRow, chat);
  }
}

// SIMULATION STREAM ENGINE
async function runSimulatedGeneration(promptText, loadingRow, chat) {
  const result = getSimulatedReasoningAndResponse(promptText);
  const bubble = loadingRow.querySelector('.message-bubble');

  // A. Simulate "Deep Thinking" Reasoning first if model is GPT-5.1
  if (state.activeModel === 'gpt-5.1') {
    let thoughtText = "";
    const thoughtLimit = result.reasoning.length;
    let index = 0;

    // Stream thoughts
    await new Promise((resolve) => {
      const interval = setInterval(() => {
        if (index < thoughtLimit) {
          thoughtText += result.reasoning[index];
          index += Math.floor(Math.random() * 3) + 1; // progressive speed
          if (index > thoughtLimit) index = thoughtLimit;

          bubble.innerHTML = `
            <div class="reasoning-box">
              <div class="reasoning-header">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <circle cx="12" cy="12" r="9"/><path d="M12 8v4l3 3"/>
                </svg>
                Deep Thought Synthesis
              </div>
              <div class="reasoning-content">${escapeHTML(thoughtText)}</div>
            </div>
            <div class="typing-indicator">
              <div class="typing-dot"></div>
              <div class="typing-dot"></div>
              <div class="typing-dot"></div>
            </div>
          `;
          scrollToBottom();
        } else {
          clearInterval(interval);
          resolve();
        }
      }, 20);
    });
  }

  // B. Stream Actual Final Response Markdown
  let finalContent = "";
  const finalLimit = result.content.length;
  let finalIndex = 0;

  await new Promise((resolve) => {
    const interval = setInterval(() => {
      if (finalIndex < finalLimit) {
        finalContent += result.content[finalIndex];
        finalIndex += Math.floor(Math.random() * 4) + 1;
        if (finalIndex > finalLimit) finalIndex = finalLimit;

        const reasoningPrefix = state.activeModel === 'gpt-5.1' ? `
          <div class="reasoning-box">
            <div class="reasoning-header">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="9"/><path d="M12 8v4l3 3"/>
              </svg>
              Deep Thought Synthesis
            </div>
            <div class="reasoning-content">${escapeHTML(result.reasoning)}</div>
          </div>
        ` : '';

        bubble.innerHTML = reasoningPrefix + parseMarkdown(finalContent);
        scrollToBottom();
      } else {
        clearInterval(interval);
        resolve();
      }
    }, 15);
  });

  // Finish generating style state
  loadingRow.classList.remove('generating');
  
  // Save assistant response to state
  const assistantMsg = { 
    role: 'assistant', 
    content: result.content,
    reasoning: state.activeModel === 'gpt-5.1' ? result.reasoning : null 
  };
  chat.messages.push(assistantMsg);
  
  saveStateToStorage();
  
  // Re-render chat row actions
  loadChat(chat.id);
}

// REAL OPENAI COMPLETIONS STREAM CLIENT
async function runRealAPIGeneration(promptText, loadingRow, chat) {
  const bubble = loadingRow.querySelector('.message-bubble');
  const apiKey = state.settings.apiKey;

  if (!apiKey) {
    bubble.innerHTML = `
      <div style="color: #ef4444; display: flex; align-items: center; gap: 8px;">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:20px;height:20px;"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
        <span>Error: Missing OpenAI API Key. Please click Settings to supply your sk-proj credentials.</span>
      </div>
    `;
    loadingRow.classList.remove('generating');
    return;
  }

  // System messages mapping based on active simulated model
  const systemPrompt = state.activeModel === 'gpt-5.1' 
    ? "You are OpenAI's GPT-5.1, the next generation reasoning AI model. You have deep logical paths. Start your reply with a brief conceptual step-by-step thinking process wrapped in <thinking>...</thinking> tags, followed by your final markdown answer."
    : "You are a helpful assistant.";

  // Format messages
  const apiMessages = [
    { role: "system", content: systemPrompt },
    ...chat.messages.map(m => ({ role: m.role, content: m.content }))
  ];

  try {
    const response = await fetch(`${state.settings.apiBaseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: state.settings.apiModel,
        messages: apiMessages,
        temperature: 0.7,
        stream: true
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`API Status ${response.status}: ${errText}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder("utf-8");
    let buffer = "";
    let finalAnswer = "";
    let reasoningBlock = "";
    let insideThinking = false;

    bubble.innerHTML = ''; // Clear loading dots

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop(); // Keep incomplete line in buffer

      for (const line of lines) {
        const cleanLine = line.trim();
        if (!cleanLine.startsWith("data: ")) continue;
        if (cleanLine === "data: [DONE]") break;

        try {
          const json = JSON.parse(cleanLine.substring(6));
          const content = json.choices[0].delta.content || "";
          
          // Parse thinking tokens or standard stream outputs
          for (let i = 0; i < content.length; i++) {
            const char = content[i];
            
            // Check for tags
            if (content.substring(i, i + 10) === "<thinking>") {
              insideThinking = true;
              i += 9;
              continue;
            }
            if (content.substring(i, i + 11) === "</thinking>") {
              insideThinking = false;
              i += 10;
              continue;
            }

            if (insideThinking) {
              reasoningBlock += char;
            } else {
              finalAnswer += char;
            }
          }

          // Dynamic render update
          let reasoningHTML = "";
          if (reasoningBlock) {
            reasoningHTML = `
              <div class="reasoning-box">
                <div class="reasoning-header">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="12" cy="12" r="9"/><path d="M12 8v4l3 3"/>
                  </svg>
                  Deep Thought Synthesis
                </div>
                <div class="reasoning-content">${escapeHTML(reasoningBlock)}</div>
              </div>
            `;
          }

          bubble.innerHTML = reasoningHTML + parseMarkdown(finalAnswer);
          scrollToBottom();

        } catch (e) {
          // Keep decoding silently
        }
      }
    }

    // Wrap-up and Save
    loadingRow.classList.remove('generating');
    const assistantMsg = { 
      role: 'assistant', 
      content: finalAnswer,
      reasoning: reasoningBlock || null
    };
    chat.messages.push(assistantMsg);
    saveStateToStorage();
    loadChat(chat.id);

  } catch (error) {
    bubble.innerHTML = `
      <div style="color: #ef4444; display: flex; align-items: center; gap: 8px;">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:20px;height:20px;"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
        <span>Connection Error: ${escapeHTML(error.message)}</span>
      </div>
    `;
    loadingRow.classList.remove('generating');
  }
}

/* ==========================================================================
   EVENT LISTENERS & BINDINGS
   ========================================================================== */

// Auto growing textarea calculations
function updateTextareaHeight() {
  chatInput.style.height = '24px';
  const newHeight = Math.min(chatInput.scrollHeight - 6, 200);
  chatInput.style.height = `${newHeight}px`;

  // Sync active states on buttons
  const length = chatInput.value.trim().length;
  charCounter.textContent = `${length} / 2000`;
  
  if (length > 0) {
    sendBtn.classList.remove('disabled');
  } else {
    sendBtn.classList.add('disabled');
  }
}

chatInput.addEventListener('input', updateTextareaHeight);

chatInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
});

sendBtn.addEventListener('click', sendMessage);

// Responsive Sidebar actions
sidebarToggleOpenBtn.addEventListener('click', () => {
  sidebarEl.classList.add('open');
});

sidebarToggleCloseBtn.addEventListener('click', () => {
  sidebarEl.classList.remove('open');
});

// Click outside sidebar to close on mobile
document.addEventListener('click', (e) => {
  if (window.innerWidth <= 768) {
    if (!sidebarEl.contains(e.target) && !sidebarToggleOpenBtn.contains(e.target) && sidebarEl.classList.contains('open')) {
      sidebarEl.classList.remove('open');
    }
  }
});

// Create Sidebar backdrops dynamically if on mobile
const sidebarBackdrop = document.createElement('div');
sidebarBackdrop.className = 'sidebar-backdrop';
sidebarEl.parentNode.insertBefore(sidebarBackdrop, sidebarEl.nextSibling);

newChatBtn.addEventListener('click', startNewChat);

// Suggestion cards clicking maps immediately to prompt inputs
suggestionCards.forEach(card => {
  card.addEventListener('click', () => {
    const promptText = card.getAttribute('data-prompt');
    chatInput.value = promptText;
    updateTextareaHeight();
    sendMessage();
  });
});

// Model Dropper controls
modelDropdownBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  modelDropdownBtn.parentElement.classList.toggle('open');
});

document.addEventListener('click', () => {
  modelDropdownBtn.parentElement.classList.remove('open');
});

function updateModelSelectorUI() {
  const items = modelDropdownMenu.querySelectorAll('.dropdown-item');
  items.forEach(item => {
    const modelVal = item.getAttribute('data-model');
    const isActive = modelVal === state.activeModel;
    item.classList.toggle('active', isActive);
    
    if (isActive) {
      if (modelVal === 'gpt-5.1') {
        modelNameText.textContent = 'ChatGPT 5.1';
        modelDropdownBtn.querySelector('.sparkle-spark').style.display = 'inline';
      } else if (modelVal === 'gpt-4o') {
        modelNameText.textContent = 'GPT-4o';
        modelDropdownBtn.querySelector('.sparkle-spark').style.display = 'none';
      } else {
        modelNameText.textContent = 'GPT-3.5';
        modelDropdownBtn.querySelector('.sparkle-spark').style.display = 'none';
      }
    }
  });
}

modelDropdownMenu.querySelectorAll('.dropdown-item').forEach(item => {
  item.addEventListener('click', (e) => {
    const modelVal = item.getAttribute('data-model');
    state.activeModel = modelVal;
    localStorage.setItem('activeModel', modelVal);
    updateModelSelectorUI();
    
    // Auto clear input state to customize new experience
    if (!state.currentChatId) {
      welcomeContainer.querySelector('.welcome-heading').textContent = `How can I help you with ${modelVal === 'gpt-5.1' ? 'GPT-5.1' : modelVal === 'gpt-4o' ? 'GPT-4o' : 'GPT-3.5'} today?`;
    }
  });
});

// Theme switcher event
themeToggleBtn.addEventListener('click', () => {
  const targetTheme = state.theme === 'dark' ? 'light' : 'dark';
  applyTheme(targetTheme);
});

// Settings Modal controls
settingsBtn.addEventListener('click', () => {
  settingsModal.classList.add('open');
});

closeModalBtn.addEventListener('click', () => {
  settingsModal.classList.remove('open');
});

settingsModal.addEventListener('click', (e) => {
  if (e.target === settingsModal) {
    settingsModal.classList.remove('open');
  }
});

// View password eye button toggle
viewPasswordBtn.addEventListener('click', () => {
  const type = openaiApiKeyInput.getAttribute('type') === 'password' ? 'text' : 'password';
  openaiApiKeyInput.setAttribute('type', type);
  viewPasswordBtn.querySelector('.eye-icon').style.color = type === 'text' ? 'var(--accent-primary)' : 'var(--text-muted)';
});

// Simulation slider mode toggle shows fields
function toggleSettingsFields(isSimulated) {
  if (isSimulated) {
    apiKeyGroup.classList.add('hidden');
    apiModelOverrideGroup.classList.add('hidden');
    apiBaseUrlGroup.classList.add('hidden');
  } else {
    apiKeyGroup.classList.remove('hidden');
    apiModelOverrideGroup.classList.remove('hidden');
    apiBaseUrlGroup.classList.remove('hidden');
  }
}

simulationToggle.addEventListener('change', () => {
  toggleSettingsFields(simulationToggle.checked);
});

// Save settings configuration
saveSettingsBtn.addEventListener('click', () => {
  state.settings.simulationMode = simulationToggle.checked;
  state.settings.apiKey = openaiApiKeyInput.value.trim();
  state.settings.apiModel = apiModelSelect.value;
  state.settings.apiBaseUrl = openaiBaseUrlInput.value.trim() || 'https://api.openai.com/v1';

  localStorage.setItem('settings', JSON.stringify(state.settings));
  updateApiBadge();
  settingsModal.classList.remove('open');
});

// Reset configurations to standard default
resetSettingsBtn.addEventListener('click', () => {
  if (confirm('Are you sure you want to restore default chatbot configurations?')) {
    simulationToggle.checked = true;
    openaiApiKeyInput.value = '';
    openaiBaseUrlInput.value = 'https://api.openai.com/v1';
    apiModelSelect.value = 'gpt-4o';
    toggleSettingsFields(true);
  }
});

// Kickoff
init();
