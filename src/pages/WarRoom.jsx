import { useState, useEffect, useRef, useCallback } from 'react';
import { useAppStore } from '../stores/appStore';
import { runAgent, initAgents } from '../services/ai';
import LoadingDots from '../components/common/LoadingDots';

const AGENTS = [
  { id: 'sourcer', name: 'Sourcer Agent', icon: '🔍', desc: 'Builds search queries, suggests companies, identifies talent signals' },
  { id: 'screener', name: 'Screener Agent', icon: '📋', desc: 'Analyzes profiles, scores candidates, flags strengths/concerns' },
  { id: 'outreach', name: 'Outreach Agent', icon: '✉️', desc: 'Drafts personalized outreach emails using candidate context' },
];

export default function WarRoom() {
  const user = useAppStore(s => s.user);
  const showToast = useAppStore(s => s.showToast);
  const [activeAgent, setActiveAgent] = useState('sourcer');
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [running, setRunning] = useState(false);
  const [toolInfo, setToolInfo] = useState('');
  const [roomUsers, setRoomUsers] = useState([]);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const messagesEndRef = useRef(null);
  const roomRef = useRef(null);

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  // Real-time room
  useEffect(() => {
    if (typeof quick === 'undefined' || !quick.socket) return;
    const room = quick.socket.room('warroom-main');
    roomRef.current = room;

    room.on('user:join', (u) => setRoomUsers(prev => [...prev.filter(x => x.socketId !== u.socketId), u]));
    room.on('user:leave', (u) => setRoomUsers(prev => prev.filter(x => x.socketId !== u.socketId)));
    room.on('chat', (data, u) => setChatMessages(prev => [...prev, { user: u.name, text: data.text, time: new Date() }]));

    room.join().then(() => {
      setRoomUsers(Array.from(room.users.values()));
    });

    return () => { room.leave(); };
  }, []);

  const sendChat = () => {
    if (!chatInput.trim() || !roomRef.current) return;
    roomRef.current.emit('chat', { text: chatInput });
    setChatMessages(prev => [...prev, { user: user?.name || 'You', text: chatInput, time: new Date(), self: true }]);
    setChatInput('');
  };

  const sendMessage = useCallback(async () => {
    if (!input.trim() || running) return;
    const userMsg = { role: 'user', content: input, agent: activeAgent };
    setMessages(m => [...m, userMsg]);
    setInput('');
    setRunning(true);
    setToolInfo('');

    try {
      let streamContent = '';
      const output = await runAgent(activeAgent, input, (event) => {
        if (event.type === 'content') {
          streamContent = event.content;
          setMessages(m => {
            const last = m[m.length - 1];
            if (last?.role === 'assistant' && last?.agent === activeAgent) {
              return [...m.slice(0, -1), { ...last, content: streamContent }];
            }
            return [...m, { role: 'assistant', content: streamContent, agent: activeAgent }];
          });
        }
        if (event.type === 'tool') setToolInfo(`Using: ${event.name}`);
      });
    } catch (e) {
      setMessages(m => [...m, { role: 'assistant', content: `Error: ${e.message}`, agent: activeAgent, error: true }]);
    }
    setRunning(false);
    setToolInfo('');
  }, [input, running, activeAgent]);

  const agentMeta = AGENTS.find(a => a.id === activeAgent);

  return (
    <div className="flex gap-6 h-[calc(100vh-8rem)]">
      {/* Main agent chat area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Agent selector */}
        <div className="flex gap-2 mb-4">
          {AGENTS.map(a => (
            <button key={a.id} onClick={() => setActiveAgent(a.id)} className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${activeAgent === a.id ? 'bg-primary-500 text-white shadow-md' : 'bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 hover:border-primary-400'}`}>
              <span className="text-lg">{a.icon}</span>
              <span>{a.name}</span>
            </button>
          ))}
        </div>

        {/* Agent description */}
        <div className="px-4 py-2 bg-gray-50 dark:bg-gray-800/50 rounded-lg mb-4 text-sm text-gray-600 dark:text-gray-400">
          {agentMeta?.icon} <strong>{agentMeta?.name}:</strong> {agentMeta?.desc}
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto space-y-4 mb-4">
          {messages.length === 0 && (
            <div className="text-center py-16 text-gray-400">
              <p className="text-4xl mb-4">{agentMeta?.icon}</p>
              <p className="text-lg font-medium">Ask the {agentMeta?.name}</p>
              <p className="text-sm mt-1">Try: "Find senior Ruby engineers in Toronto who worked at fintech companies"</p>
            </div>
          )}
          {messages.map((m, i) => (
            <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm ${m.role === 'user' ? 'bg-primary-500 text-white' : m.error ? 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300' : 'bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800'}`}>
                {m.role === 'assistant' && <p className="text-xs font-medium text-gray-400 mb-1">{AGENTS.find(a => a.id === m.agent)?.name}</p>}
                <pre className="whitespace-pre-wrap font-sans">{m.content}</pre>
              </div>
            </div>
          ))}
          {running && <div className="flex justify-start"><div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl px-4 py-3"><LoadingDots text={toolInfo || 'Thinking...'} /></div></div>}
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div className="flex gap-2">
          <input value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && sendMessage()} placeholder={`Ask ${agentMeta?.name}...`} className="flex-1 px-4 py-3 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl text-sm focus:ring-2 focus:ring-primary-500 outline-none" disabled={running} />
          <button onClick={sendMessage} disabled={running || !input.trim()} className="px-6 py-3 bg-primary-500 text-white rounded-xl font-medium hover:bg-primary-600 disabled:opacity-50 transition-colors">
            Send
          </button>
        </div>
      </div>

      {/* Sidebar: Presence + Chat */}
      <div className="w-72 shrink-0 flex flex-col gap-4">
        {/* Online users */}
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-4">
          <h3 className="font-semibold text-sm mb-3">Online ({roomUsers.length || 1})</h3>
          <div className="space-y-2">
            {user && (
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-green-500" />
                <span className="text-sm">{user.name} (you)</span>
              </div>
            )}
            {roomUsers.filter(u => u.email !== user?.email).map(u => (
              <div key={u.socketId} className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-green-500" />
                <span className="text-sm">{u.name}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Team chat */}
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 flex-1 flex flex-col">
          <div className="p-3 border-b border-gray-100 dark:border-gray-800">
            <h3 className="font-semibold text-sm">Team Chat</h3>
          </div>
          <div className="flex-1 overflow-y-auto p-3 space-y-2 min-h-0">
            {chatMessages.length === 0 && <p className="text-xs text-gray-400 text-center py-4">No messages yet</p>}
            {chatMessages.map((m, i) => (
              <div key={i} className={`text-xs ${m.self ? 'text-right' : ''}`}>
                <span className="font-medium">{m.self ? 'You' : m.user}</span>
                <p className={`mt-0.5 px-2 py-1 rounded-lg inline-block ${m.self ? 'bg-primary-100 dark:bg-primary-900/30' : 'bg-gray-100 dark:bg-gray-800'}`}>{m.text}</p>
              </div>
            ))}
          </div>
          <div className="p-2 border-t border-gray-100 dark:border-gray-800 flex gap-1">
            <input value={chatInput} onChange={e => setChatInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && sendChat()} placeholder="Message team..." className="flex-1 px-2 py-1.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded text-xs" />
            <button onClick={sendChat} className="px-2 py-1.5 bg-primary-500 text-white rounded text-xs font-medium">Send</button>
          </div>
        </div>
      </div>
    </div>
  );
}
