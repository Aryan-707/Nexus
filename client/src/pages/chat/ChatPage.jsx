import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { messageReceived, typingStarted, typingStopped, roomMessagesLoaded } from '../../redux/messagesSlice';
import { presenceUpdated } from '../../redux/presenceSlice';
import socket from '../../socket';
import './ChatPage.css';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

// Simple predefined chat rooms — avoids needing a full contact list UI
const ROOMS = [
  { id: 'general', label: '# general' },
  { id: 'tech', label: '# tech' },
  { id: 'random', label: '# random' },
];

const ChatPage = () => {
  const dispatch = useDispatch();
  const messages = useSelector((state) => state.messages.byRoom);
  const typing = useSelector((state) => state.messages.typing);
  const onlineUsers = useSelector((state) => state.presence.onlineUsers);

  const [activeRoom, setActiveRoom] = useState('general');
  const [input, setInput] = useState('');
  const typingTimeoutRef = useRef(null);
  const bottomRef = useRef(null);

  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const token = localStorage.getItem('token');

  // Load persisted messages for a room from API
  const loadMessages = useCallback(async (chatId) => {
    if (!token) return;
    try {
      const res = await fetch(`${API_URL}/api/messages/${chatId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        dispatch(roomMessagesLoaded({ roomId: chatId, messages: data.messages }));
      }
    } catch (_) { /* API unavailable — use socket-only */ }
  }, [dispatch, token]);

  useEffect(() => {
    if (!socket.connected) socket.connect();

    socket.emit('presence_update', user._id);
    socket.on('presence_update', (users) => dispatch(presenceUpdated(users)));

    socket.on('receive_message', (msg) => dispatch(messageReceived(msg)));

    socket.on('typing', (data) => dispatch(typingStarted({ roomId: data.roomId, username: data.username })));
    socket.on('stop_typing', (data) => dispatch(typingStopped({ roomId: data.roomId, username: data.username })));

    return () => {
      socket.off('presence_update');
      socket.off('receive_message');
      socket.off('typing');
      socket.off('stop_typing');
    };
  }, [dispatch, user._id]);

  useEffect(() => {
    socket.emit('join_room', activeRoom);
    loadMessages(activeRoom);
  }, [activeRoom, loadMessages]);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages[activeRoom]]);

  const sendMessage = () => {
    if (!input.trim()) return;
    const msg = {
      roomId: activeRoom,
      senderId: user._id,
      username: user.username,
      text: input.trim(),
      timestamp: new Date().toISOString(),
    };
    socket.emit('send_message', msg);
    // Optimistically add to own Redux store
    dispatch(messageReceived(msg));
    socket.emit('stop_typing', { roomId: activeRoom, username: user.username });
    setInput('');
  };

  const handleInputChange = (e) => {
    setInput(e.target.value);
    socket.emit('typing', { roomId: activeRoom, username: user.username });
    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      socket.emit('stop_typing', { roomId: activeRoom, username: user.username });
    }, 2000);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const roomMessages = messages[activeRoom] || [];
  const roomTyping = (typing[activeRoom] || []).filter((u) => u !== user.username);

  return (
    <div className="chat-layout">
      {/* Sidebar: rooms + presence */}
      <aside className="chat-sidebar">
        <div className="chat-sidebar-header">
          <span className="online-indicator" />
          <span>{onlineUsers.length} online</span>
        </div>
        <nav className="rooms-list">
          <p className="rooms-label">Channels</p>
          {ROOMS.map((room) => (
            <button
              key={room.id}
              id={`room-${room.id}`}
              className={`room-btn ${activeRoom === room.id ? 'active' : ''}`}
              onClick={() => setActiveRoom(room.id)}
            >
              {room.label}
            </button>
          ))}
        </nav>
      </aside>

      {/* Main chat area */}
      <div className="chat-main">
        <header className="chat-header">
          <h2># {activeRoom}</h2>
          <span className="chat-user-badge">@{user.username}</span>
        </header>

        <div className="messages-container" id="messages-container">
          {roomMessages.length === 0 && (
            <div className="messages-empty">
              <p>No messages yet. Start the conversation!</p>
            </div>
          )}
          {roomMessages.map((msg, i) => (
            <div
              key={i}
              className={`message ${msg.senderId === user._id ? 'own' : ''}`}
              id={`msg-${i}`}
            >
              <span className="msg-author">{msg.username || msg.sender?.username || 'Unknown'}</span>
              <div className="msg-bubble">{msg.text}</div>
              <span className="msg-time">{new Date(msg.timestamp || msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
            </div>
          ))}
          <div ref={bottomRef} />
        </div>

        {/* Typing indicator */}
        {roomTyping.length > 0 && (
          <div className="typing-indicator" id="typing-indicator">
            <span className="typing-dots"><span /><span /><span /></span>
            {roomTyping.join(', ')} {roomTyping.length === 1 ? 'is' : 'are'} typing…
          </div>
        )}

        <div className="chat-input-bar">
          <input
            id="message-input"
            type="text"
            placeholder={`Message #${activeRoom}`}
            value={input}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            autoComplete="off"
          />
          <button id="send-btn" onClick={sendMessage} disabled={!input.trim()}>Send</button>
        </div>
      </div>
    </div>
  );
};

export default ChatPage;
