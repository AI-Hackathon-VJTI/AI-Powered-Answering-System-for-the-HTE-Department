import { createContext, useContext, useEffect, useState } from 'react';
import { ragService } from '../services/ragService';
const AppContext = createContext(null);
const makeId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
const starterChats = [
  { id: 'chat-ugc', title: 'UGC PhD Guidelines', updatedAt: Date.now() - 3600000, messages: [{ id: 'u-1', role: 'user', text: 'Latest UGC PhD admission guidelines' }, { id: 'a-1', role: 'ai' }] },
  { id: 'chat-aicte', title: 'AICTE Faculty Ratio 2026', updatedAt: Date.now() - 86400000, messages: [{ id: 'u-2', role: 'user', text: 'AICTE mandatory faculty-student ratio' }, { id: 'a-2', role: 'ai' }] },
];
const starterDocuments = [
  { id: 'ugc-source', name: 'UGC Gazette Notification — February 2026', body: 'UGC', page: 'Page 12 · Clause 5.2', status: 'Indexed' },
  { id: 'aicte-source', name: 'Approval Process Handbook 2026–27', body: 'AICTE', page: 'Page 96 · Table 7.4', status: 'Indexed' },
];
export function AppProvider({ children }) {
  const [theme, setTheme] = useState(() => localStorage.getItem('hte-theme') || 'light');
  const [user, setUser] = useState(() => { try { return JSON.parse(localStorage.getItem('hte-user')) || null; } catch { return null; } });
  const [chats, setChats] = useState(() => { try { return JSON.parse(localStorage.getItem('hte-chats')) || starterChats; } catch { return starterChats; } });
  const [documents, setDocuments] = useState(() => { try { return JSON.parse(localStorage.getItem('hte-documents')) || starterDocuments; } catch { return starterDocuments; } });
  const [activeChatId, setActiveChatId] = useState(null);
  useEffect(() => { document.documentElement.dataset.theme = theme; document.body.dataset.theme = theme; document.documentElement.style.colorScheme = theme; localStorage.setItem('hte-theme', theme); }, [theme]);
  useEffect(() => localStorage.setItem('hte-chats', JSON.stringify(chats)), [chats]);
  useEffect(() => localStorage.setItem('hte-documents', JSON.stringify(documents)), [documents]);
  useEffect(() => {
    let active = true;
    const fetchDocs = async () => {
      try {
        const docs = await ragService.getIndexedDocuments();
        if (active && docs && docs.length > 0) {
          setDocuments(docs);
        }
      } catch (err) {
        console.error("Error fetching indexed documents on mount:", err);
      }
    };
    fetchDocs();
    return () => { active = false; };
  }, []);
  const login = (name = 'Shreyansh Mojidra', email = 'shreyansh.mojidra@example.com') => { const next = { name, email, role: 'Institution Administrator' }; setUser(next); localStorage.setItem('hte-user', JSON.stringify(next)); };
  const logout = () => { setUser(null); localStorage.removeItem('hte-user'); };
  const createChat = () => { const chat = { id: makeId(), title: 'New HTE chat', updatedAt: Date.now(), messages: [] }; setChats(current => [chat, ...current]); setActiveChatId(chat.id); return chat.id; };
  const deleteChat = id => {
    setChats(current => current.filter(chat => chat.id !== id));
    if (activeChatId === id) {
      setActiveChatId(null);
    }
  };
  const selectChat = id => setActiveChatId(id);
  const addMessage = (chatId, message) => setChats(current => current.map(chat => chat.id === chatId ? { ...chat, title: message.role === 'user' && chat.messages.length === 0 ? message.text.slice(0, 34) : chat.title, updatedAt: Date.now(), messages: [...chat.messages, { ...message, id: makeId() }] } : chat).sort((a, b) => b.updatedAt - a.updatedAt));
  const addDocument = file => { const document = { id: makeId(), name: file.name, body: 'Uploaded PDF', page: 'Available in this chat context', size: file.size, status: 'Indexed' }; setDocuments(current => [document, ...current]); return document; };
  return <AppContext.Provider value={{ theme, setTheme, user, login, logout, chats, activeChatId, selectChat, createChat, deleteChat, addMessage, documents, addDocument }}>{children}</AppContext.Provider>;
}
export const useApp = () => useContext(AppContext);
