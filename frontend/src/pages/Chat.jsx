import React, { useState, useEffect, useRef } from 'react';
import Layout from '../components/Layout';
import EmojiPicker from '../components/EmojiPicker';
import { ChatService, AuthService, UserService } from '../services/api';
import { io } from 'socket.io-client';
import { Send, User, Search, MessageSquare, MoreVertical, Paperclip, Smile, Plus, Users, X, Check, CornerUpLeft } from 'lucide-react';



const Chat = () => {
    const [users, setUsers] = useState([]);
    const [groups, setGroups] = useState([]);
    const [activeTab, setActiveTab] = useState('direct'); // 'direct' or 'group'
    const [selectedChat, setSelectedChat] = useState(null); // Either a user or a group
    const canView = AuthService.hasPerm('chat_view');
    const [messages, setMessages] = useState([]);
    const [newMessage, setNewMessage] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const [socket, setSocket] = useState(null);
    const currentUser = AuthService.getCurrentUser() || {};
    const messagesEndRef = useRef(null);

    // Group Creation State
    const [showCreateGroup, setShowCreateGroup] = useState(false);
    const [newGroupName, setNewGroupName] = useState('');
    const [newGroupDesc, setNewGroupDesc] = useState('');
    const [selectedMembers, setSelectedMembers] = useState([]);
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);
    const [selectedFile, setSelectedFile] = useState(null);
    const [replyingTo, setReplyingTo] = useState(null);
    const fileInputRef = useRef(null);




    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        if (!currentUser.id) return;

        const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
        const socketUrl = isLocal 
            ? `${window.location.protocol}//${window.location.hostname}:5000`
            : window.location.origin;

        const newSocket = io(socketUrl, {
            transports: ['websocket', 'polling'],
            withCredentials: true
        });
        setSocket(newSocket);

        newSocket.emit('join', currentUser.id);

        newSocket.on('receive_message', (message) => {
            if (activeTab === 'direct' && selectedChat && (message.senderId === selectedChat.id || message.senderId === currentUser.id)) {
                setMessages((prev) => [...prev, message]);
                if (message.senderId === selectedChat.id) {
                    ChatService.markRead(selectedChat.id);
                }
            } else {
                setUsers(prevUsers => prevUsers.map(u => 
                    u.id === message.senderId ? { ...u, unread: (u.unread || 0) + 1 } : u
                ));
            }
        });

        newSocket.on('receive_group_message', (message) => {
            if (activeTab === 'group' && selectedChat && message.groupId === selectedChat.id) {
                setMessages((prev) => [...prev, message]);
            } else {
                setGroups(prevGroups => prevGroups.map(g => 
                    g.id === message.groupId ? { ...g, unread: (g.unread || 0) + 1 } : g
                ));
            }
        });

        return () => newSocket.disconnect();
    }, [selectedChat, activeTab]);

    useEffect(() => {
        if (canView) {
            fetchInitialData();
        }
    }, [canView]);

    const fetchInitialData = async () => {
        await Promise.all([fetchUsers(), fetchGroups()]);
    };

    useEffect(() => {
        if (selectedChat) {
            if (activeTab === 'direct') {
                fetchHistory(selectedChat.id);
                ChatService.markRead(selectedChat.id);
                setUsers(prevUsers => prevUsers.map(u => 
                    u.id === selectedChat.id ? { ...u, unread: 0 } : u
                ));
            } else {
                fetchGroupHistory(selectedChat.id);
                setGroups(prevGroups => prevGroups.map(g => 
                    g.id === selectedChat.id ? { ...g, unread: 0 } : g
                ));
                if (socket) {
                    socket.emit('join_group', selectedChat.id);
                }
            }
        }
    }, [selectedChat]);

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const fetchUsers = async () => {
        try {
            const res = await ChatService.getUsers();
            setUsers(res.data);
        } catch (err) {
            console.error("Error fetching users", err);
        }
    };

    const fetchGroups = async () => {
        try {
            const res = await ChatService.getGroups();
            setGroups(res.data);
            // Join group rooms for existing groups
            if (socket && res.data.length > 0) {
                res.data.forEach(g => socket.emit('join_group', g.id));
            }
        } catch (err) {
            console.error("Error fetching groups", err);
        }
    };

    const fetchHistory = async (userId) => {
        try {
            const res = await ChatService.getHistory(userId);
            setMessages(res.data);
        } catch (err) {
            console.error("Error fetching history", err);
        }
    };

    const fetchGroupHistory = async (groupId) => {
        try {
            const res = await ChatService.getGroupHistory(groupId);
            setMessages(res.data);
        } catch (err) {
            console.error("Error fetching group history", err);
        }
    };

    const handleSendMessage = async (e) => {
        e.preventDefault();
        if (!newMessage.trim() && !selectedFile) return;

        try {
            const formData = new FormData();
            formData.append('content', newMessage);
            if (selectedFile) {
                formData.append('attachment', selectedFile);
            }
            if (replyingTo) {
                formData.append('replyToId', replyingTo.id);
            }

            let res;

            if (activeTab === 'direct') {
                formData.append('receiverId', selectedChat.id);
                res = await ChatService.sendMessage(formData);
                setMessages((prev) => [...prev, res.data]);
            } else {
                formData.append('groupId', selectedChat.id);
                res = await ChatService.sendGroupMessage(formData);
                setMessages((prev) => [...prev, res.data]);
            }
            setNewMessage('');
            setSelectedFile(null);
            setReplyingTo(null);
        } catch (err) {

            console.error("Error sending message", err);
        }
    };

    const handleFileChange = (e) => {
        if (e.target.files && e.target.files[0]) {
            setSelectedFile(e.target.files[0]);
        }
    };

    const scrollToMessage = (msgId) => {
        const element = document.getElementById(`msg-${msgId}`);
        if (element) {
            element.scrollIntoView({ behavior: 'smooth', block: 'center' });
            element.classList.add('highlight-message');
            setTimeout(() => {
                element.classList.remove('highlight-message');
            }, 2000);
        }
    };



    const handleCreateGroup = async () => {
        if (!newGroupName.trim()) return;
        try {
            const res = await ChatService.createGroup({
                name: newGroupName,
                description: newGroupDesc,
                userIds: selectedMembers
            });
            setGroups([res.data, ...groups]);
            setShowCreateGroup(false);
            setNewGroupName('');
            setNewGroupDesc('');
            setSelectedMembers([]);
            if (socket) {
                socket.emit('join_group', res.data.id);
            }
        } catch (err) {
            console.error("Error creating group", err);
        }
    };

    const toggleMember = (userId) => {
        setSelectedMembers(prev => 
            prev.includes(userId) ? prev.filter(id => id !== userId) : [...prev, userId]
        );
    };

    const filteredItems = (activeTab === 'direct' ? users : groups).filter(item => 
        (item.name || '').toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <Layout>
            {!canView ? (
                <div style={{ padding: '40px', textAlign: 'center' }}>
                    <h2 style={{ color: '#ef4444' }}>Access Denied</h2>
                    <p>You do not have permission to access the Chat feature.</p>
                </div>
            ) : (
                <div className="chat-container">
                    <div className="chat-layout card">
                        {/* Sidebar */}
                        <div className="chat-sidebar">
                            <div className="chat-sidebar-header">
                                <div className="sidebar-title-row">
                                    <h2 className="card-title">Messages</h2>
                                    <button 
                                        className="btn-icon" 
                                        title="Create Group"
                                        onClick={() => setShowCreateGroup(true)}
                                    >
                                        <Plus size={20} />
                                    </button>
                                </div>
                                
                                <div className="tabs-row">
                                    <button 
                                        className={`tab-btn ${activeTab === 'direct' ? 'active' : ''}`}
                                        onClick={() => { setActiveTab('direct'); setSelectedChat(null); setMessages([]); }}
                                    >
                                        Direct
                                    </button>
                                    <button 
                                        className={`tab-btn ${activeTab === 'group' ? 'active' : ''}`}
                                        onClick={() => { setActiveTab('group'); setSelectedChat(null); setMessages([]); }}
                                    >
                                        Groups
                                    </button>
                                </div>

                                <div className="search-bar" style={{ width: '100%', marginTop: '15px' }}>
                                    <Search size={16} color="var(--text-muted)" />
                                    <input 
                                        type="text" 
                                        placeholder={`Search ${activeTab === 'direct' ? 'users' : 'groups'}...`} 
                                        className="search-input"
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                    />
                                </div>
                            </div>

                            <div className="user-list">
                                {filteredItems.map(item => (
                                    <div 
                                        key={item.id} 
                                        className={`user-item ${selectedChat?.id === item.id ? 'active' : ''}`}
                                        onClick={() => setSelectedChat(item)}
                                    >
                                        <div className="user-avatar-container">
                                            <div className="user-avatar">
                                                {activeTab === 'direct' ? item.name.charAt(0) : <Users size={16} />}
                                            </div>
                                        </div>
                                        <div className="user-info">
                                            <div className="user-name-row">
                                                <span className="user-name">{item.name}</span>
                                                {item.unread > 0 && <span className="unread-badge">{item.unread}</span>}
                                            </div>
                                            <span className="user-role">
                                                {activeTab === 'direct' ? (item.role?.toUpperCase() || 'STAFF') : `${item.description || 'Group'}`}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Chat Area */}
                        <div className="chat-main">
                            {selectedChat ? (
                                <>
                                    <div className="chat-header">
                                        <div className="selected-user-info">
                                            <div className="user-avatar">
                                                {activeTab === 'direct' ? selectedChat.name.charAt(0) : <Users size={16} />}
                                            </div>
                                            <div>
                                                <h3 className="user-name">{selectedChat.name}</h3>
                                                <span className="user-status">
                                                    {activeTab === 'direct' ? 'Online' : 'Group Chat'}
                                                </span>
                                            </div>
                                        </div>
                                        <div className="chat-actions">
                                            <MoreVertical size={20} color="var(--text-muted)" />
                                        </div>
                                    </div>
                                    
                                    <div className="messages-area">
                                        {messages.map((msg, index) => (
                                            <div 
                                                key={index} 
                                                id={`msg-${msg.id}`}
                                                className={`message-wrapper ${msg.senderId === currentUser.id ? 'sent' : 'received'}`}
                                            >
                                                <div className="message-bubble" style={{ position: 'relative' }}>
                                                    <button 
                                                        className="reply-btn-action"
                                                        onClick={() => setReplyingTo(msg)}
                                                        title="Reply"
                                                    >
                                                        <CornerUpLeft size={14} />
                                                    </button>

                                                    {activeTab === 'group' && msg.senderId !== currentUser.id && (
                                                        <div className="message-sender-name">{msg.sender?.name || 'Unknown'}</div>
                                                    )}

                                                    {msg.replyTo && (
                                                        <div 
                                                            className="replied-message-preview" 
                                                            style={{ cursor: 'pointer' }}
                                                            onClick={() => scrollToMessage(msg.replyToId)}
                                                        >
                                                            <div className="replied-content">
                                                                {msg.replyTo.content || (msg.replyTo.attachmentUrl ? 'Attachment' : 'Message deleted')}
                                                            </div>
                                                        </div>
                                                    )}


                                                    <p>{msg.content}</p>
                                                    {msg.attachmentUrl && (

                                                        <div className="message-attachment">
                                                            {msg.attachmentType?.startsWith('image/') ? (
                                                                <img 
                                                                    src={`/api${msg.attachmentUrl}`} 
                                                                    alt="Attachment" 
                                                                    style={{ maxWidth: '100%', borderRadius: '8px', marginTop: '8px', cursor: 'pointer' }}
                                                                    onClick={() => window.open(`/api${msg.attachmentUrl}`, '_blank')}
                                                                />
                                                            ) : (
                                                                <a 
                                                                    href={`/api${msg.attachmentUrl}`} 
                                                                    target="_blank" 
                                                                    rel="noopener noreferrer"
                                                                    className="attachment-link"
                                                                >
                                                                    <Paperclip size={14} /> View Attachment
                                                                </a>
                                                            )}
                                                        </div>
                                                    )}
                                                    <span className="message-time">
                                                        {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                    </span>

                                                </div>
                                            </div>
                                        ))}
                                        <div ref={messagesEndRef} />
                                    </div>

                                    <div className="chat-input-area">
                                        {replyingTo && (
                                            <div className="replying-to-preview">
                                                <div className="reply-info">
                                                    <CornerUpLeft size={12} />
                                                    <div className="reply-text">
                                                        <span className="reply-label">Replying to:</span>
                                                        <span className="reply-content-text">{replyingTo.content || (replyingTo.attachmentUrl ? 'Attachment' : '')}</span>
                                                    </div>
                                                </div>
                                                <button onClick={() => setReplyingTo(null)} className="remove-reply-btn"><X size={14} /></button>
                                            </div>
                                        )}
                                        {selectedFile && (

                                            <div className="selected-file-preview">
                                                <div className="file-info">
                                                    <Paperclip size={14} />
                                                    <span>{selectedFile.name}</span>
                                                </div>
                                                <button onClick={() => setSelectedFile(null)} className="remove-file-btn"><X size={14} /></button>
                                            </div>
                                        )}
                                        <form onSubmit={handleSendMessage} className="chat-input-wrapper">
                                            <input 
                                                type="file" 
                                                ref={fileInputRef} 
                                                style={{ display: 'none' }} 
                                                onChange={handleFileChange}
                                            />
                                            <button 
                                                type="button" 
                                                className="input-action-btn"
                                                onClick={() => fileInputRef.current.click()}
                                            >
                                                <Paperclip size={20} />
                                            </button>
                                            <input 
                                                type="text" 
                                                className="chat-input" 
                                                placeholder="Type a message..." 
                                                value={newMessage}
                                                onChange={(e) => setNewMessage(e.target.value)}
                                            />

                                            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                                                <button 
                                                    type="button" 
                                                    className="input-action-btn"
                                                    onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                                                >
                                                    <Smile size={20} />
                                                </button>
                                                {showEmojiPicker && (
                                                    <EmojiPicker 
                                                        onEmojiSelect={(emoji) => setNewMessage(prev => prev + emoji)}
                                                        onClose={() => setShowEmojiPicker(false)}
                                                    />
                                                )}
                                            </div>
                                            <button type="submit" className="send-btn" disabled={!newMessage.trim() && !selectedFile}>
                                                <Send size={20} />
                                            </button>
                                        </form>
                                    </div>

                                </>
                            ) : (
                                <div className="empty-chat">
                                    <div className="empty-chat-icon">
                                        <MessageSquare size={64} color="var(--primary-light)" />
                                    </div>
                                    <h2>Select a conversation</h2>
                                    <p>Choose a {activeTab === 'direct' ? 'user' : 'group'} from the sidebar to start chatting</p>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Create Group Modal */}
                    {showCreateGroup && (
                        <div className="modal-overlay">
                            <div className="modal-content card">
                                <div className="modal-header">
                                    <h3>Create New Group</h3>
                                    <button onClick={() => setShowCreateGroup(false)} className="close-btn"><X size={20} /></button>
                                </div>
                                <div className="modal-body">
                                    <div className="form-group">
                                        <label>Group Name</label>
                                        <input 
                                            type="text" 
                                            value={newGroupName} 
                                            onChange={(e) => setNewGroupName(e.target.value)} 
                                            placeholder="Enter group name"
                                        />
                                    </div>
                                    <div className="form-group">
                                        <label>Description (Optional)</label>
                                        <textarea 
                                            value={newGroupDesc} 
                                            onChange={(e) => setNewGroupDesc(e.target.value)} 
                                            placeholder="Enter group description"
                                        />
                                    </div>
                                    <div className="form-group">
                                        <label>Select Members</label>
                                        <div className="members-selection-list">
                                            {users.map(user => (
                                                <div 
                                                    key={user.id} 
                                                    className={`member-select-item ${selectedMembers.includes(user.id) ? 'selected' : ''}`}
                                                    onClick={() => toggleMember(user.id)}
                                                >
                                                    <div className="member-info">
                                                        <div className="user-avatar small">{user.name.charAt(0)}</div>
                                                        <span>{user.name}</span>
                                                    </div>
                                                    {selectedMembers.includes(user.id) && <Check size={16} color="var(--primary)" />}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                                <div className="modal-footer">
                                    <button className="btn btn-secondary" onClick={() => setShowCreateGroup(false)}>Cancel</button>
                                    <button 
                                        className="btn btn-primary" 
                                        onClick={handleCreateGroup}
                                        disabled={!newGroupName.trim()}
                                    >
                                        Create Group
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}
            <style>{`
                .chat-container {
                    height: calc(100vh - 130px);
                    display: flex;
                    flex-direction: column;
                }

                .chat-layout {
                    display: flex;
                    height: 100%;
                    overflow: hidden;
                    padding: 0 !important;
                }

                .chat-sidebar {
                    width: 300px;
                    border-right: 1px solid var(--border);
                    display: flex;
                    flex-direction: column;
                    background: var(--bg-white);
                }

                .chat-sidebar-header {
                    padding: 20px;
                    border-bottom: 1px solid var(--border);
                }

                .sidebar-title-row {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 15px;
                }

                .tabs-row {
                    display: flex;
                    background: var(--bg-body);
                    padding: 4px;
                    border-radius: 8px;
                    margin-bottom: 10px;
                }

                .tab-btn {
                    flex: 1;
                    padding: 6px;
                    border: none;
                    background: transparent;
                    border-radius: 6px;
                    font-size: 13px;
                    font-weight: 600;
                    color: var(--text-muted);
                    cursor: pointer;
                    transition: all 0.2s;
                }

                .tab-btn.active {
                    background: white;
                    color: var(--primary);
                    box-shadow: 0 2px 4px rgba(0,0,0,0.05);
                }

                .btn-icon {
                    background: var(--bg-body);
                    border: none;
                    width: 32px;
                    height: 32px;
                    border-radius: 50%;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    cursor: pointer;
                    color: var(--text-main);
                    transition: background 0.2s;
                }

                .btn-icon:hover {
                    background: var(--primary-light);
                    color: var(--primary);
                }

                .user-list {
                    flex: 1;
                    overflow-y: auto;
                }

                .user-item {
                    display: flex;
                    align-items: center;
                    padding: 12px 20px;
                    cursor: pointer;
                    transition: all 0.2s;
                    border-bottom: 1px solid var(--divider);
                }

                .user-item:hover {
                    background: var(--bg-hover);
                }

                .user-item.active {
                    background: var(--primary-light);
                    border-left: 4px solid var(--primary);
                }

                .user-avatar-container {
                    position: relative;
                    margin-right: 12px;
                }

                .user-avatar {
                    width: 40px;
                    height: 40px;
                    background: var(--primary);
                    color: white;
                    border-radius: 50%;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-weight: 700;
                    font-size: 16px;
                }

                .user-avatar.small {
                    width: 30px;
                    height: 30px;
                    font-size: 12px;
                }

                .user-info {
                    flex: 1;
                    min-width: 0;
                }

                .user-name-row {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                }

                .user-name {
                    font-weight: 600;
                    color: var(--text-main);
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                }

                .user-role {
                    font-size: 11px;
                    color: var(--text-muted);
                    font-weight: 500;
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                    display: block;
                }

                .unread-badge {
                    background: var(--primary);
                    color: white;
                    font-size: 10px;
                    padding: 2px 6px;
                    border-radius: 10px;
                    font-weight: 700;
                }

                .chat-main {
                    flex: 1;
                    display: flex;
                    flex-direction: column;
                    background: #F9FAFB;
                }

                .chat-header {
                    height: 70px;
                    padding: 0 24px;
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    background: var(--bg-white);
                    border-bottom: 1px solid var(--border);
                }

                .selected-user-info {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                }

                .message-sender-name {
                    font-size: 11px;
                    font-weight: 700;
                    margin-bottom: 4px;
                    color: var(--primary);
                }
                
                .received .message-sender-name {
                    color: #d946ef;
                }

                .messages-area {
                    flex: 1;
                    overflow-y: auto;
                    padding: 24px;
                    display: flex;
                    flex-direction: column;
                    gap: 16px;
                    background: #f0f2f5;
                }

                .message-wrapper {
                    display: flex;
                    max-width: 70%;
                }

                .message-wrapper.sent {
                    align-self: flex-end;
                }

                .message-wrapper.received {
                    align-self: flex-start;
                }

                .message-bubble {
                    padding: 10px 14px;
                    border-radius: 16px;
                    position: relative;
                    box-shadow: 0 1px 2px rgba(0,0,0,0.1);
                }

                .sent .message-bubble {
                    background: var(--primary);
                    color: white;
                    border-bottom-right-radius: 4px;
                }

                .received .message-bubble {
                    background: var(--bg-white);
                    color: var(--text-main);
                    border-bottom-left-radius: 4px;
                }

                .chat-input-area {
                    padding: 15px 20px;
                    background: var(--bg-white);
                    border-top: 1px solid var(--border);
                }

                .chat-input-wrapper {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    background: var(--bg-body);
                    padding: 8px 16px;
                    border-radius: 24px;
                }

                .chat-input {
                    flex: 1;
                    border: none;
                    background: transparent;
                    outline: none;
                    padding: 8px 0;
                    font-size: 14px;
                }

                .send-btn {
                    background: var(--primary);
                    color: white;
                    border: none;
                    width: 36px;
                    height: 36px;
                    border-radius: 50%;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    cursor: pointer;
                }

                .empty-chat {
                    flex: 1;
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    color: var(--text-muted);
                }

                .empty-chat-icon {
                    width: 100px;
                    height: 100px;
                    background: var(--primary-light);
                    border-radius: 50%;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    margin-bottom: 20px;
                }

                /* Modal Styles */
                .modal-overlay {
                    position: fixed;
                    top: 0;
                    left: 0;
                    right: 0;
                    bottom: 0;
                    background: rgba(0,0,0,0.5);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    z-index: 1000;
                }

                .modal-content {
                    width: 100%;
                    max-width: 450px;
                    max-height: 90vh;
                    overflow-y: auto;
                    padding: 24px !important;
                }

                .modal-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 20px;
                }

                .close-btn {
                    background: transparent;
                    border: none;
                    cursor: pointer;
                }

                .members-selection-list {
                    border: 1px solid var(--border);
                    border-radius: 8px;
                    max-height: 200px;
                    overflow-y: auto;
                }

                .member-select-item {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    padding: 10px 15px;
                    cursor: pointer;
                    transition: background 0.2s;
                    border-bottom: 1px solid var(--divider);
                }

                .member-select-item:hover {
                    background: var(--bg-hover);
                }

                .member-select-item.selected {
                    background: var(--primary-light);
                }

                .member-info {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                }

                .modal-footer {
                    margin-top: 24px;
                    display: flex;
                    justify-content: flex-end;
                    gap: 12px;
                }

                .form-group {
                    display: flex;
                    flex-direction: column;
                    gap: 8px;
                    margin-bottom: 18px;
                }

                .form-group label {
                    font-size: 14px;
                    font-weight: 600;
                    color: var(--text-main);
                }

                .form-group input, .form-group textarea {
                    width: 100%;
                    padding: 10px 14px;
                    border: 1px solid var(--border);
                    border-radius: 8px;
                    font-size: 14px;
                    outline: none;
                    transition: border-color 0.2s, box-shadow 0.2s;
                }

                .form-group input:focus, .form-group textarea:focus {
                    border-color: var(--primary);
                    box-shadow: 0 0 0 3px var(--primary-light);
                }

                .form-group textarea {
                    resize: vertical;
                    min-height: 80px;
                }

                .btn {
                    padding: 10px 20px;
                    border-radius: 8px;
                    font-size: 14px;
                    font-weight: 600;
                    cursor: pointer;
                    transition: all 0.2s;
                    border: none;
                }

                .btn-primary {
                    background: var(--primary);
                    color: white;
                }

                .btn-primary:hover {
                    background: var(--primary-dark);
                }

                .btn-secondary {
                    background: var(--bg-body);
                    color: var(--text-main);
                    border: 1px solid var(--border);
                }

                .btn-secondary:hover {
                    background: var(--bg-hover);
                }

                .btn:disabled {
                    opacity: 0.6;
                    cursor: not-allowed;
                }

                .selected-file-preview {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    background: white;
                    border: 1px solid var(--border);
                    padding: 8px 12px;
                    border-radius: 8px;
                    margin-bottom: 8px;
                    box-shadow: 0 2px 4px rgba(0,0,0,0.05);
                }

                .file-info {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    font-size: 13px;
                    color: var(--text-main);
                    font-weight: 500;
                }

                .remove-file-btn {
                    background: #fee2e2;
                    border: none;
                    cursor: pointer;
                    color: #dc2626;
                    display: flex;
                    align-items: center;
                    padding: 4px;
                    border-radius: 4px;
                }

                .message-attachment {
                    margin-top: 8px;
                }

                .attachment-link {
                    display: inline-flex;
                    align-items: center;
                    gap: 6px;
                    background: #f8fafc;
                    border: 1px solid #e2e8f0;
                    padding: 8px 12px;
                    border-radius: 8px;
                    color: var(--primary);
                    text-decoration: none;
                    font-size: 13px;
                    font-weight: 600;
                }

                .sent .attachment-link {
                    background: rgba(255, 255, 255, 0.15);
                    border-color: rgba(255, 255, 255, 0.2);
                    color: white;
                }

                .reply-btn-action {
                    position: absolute;
                    top: -10px;
                    right: -10px;
                    background: white;
                    border: 1px solid var(--border);
                    border-radius: 50%;
                    width: 24px;
                    height: 24px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    cursor: pointer;
                    box-shadow: 0 2px 4px rgba(0,0,0,0.1);
                    opacity: 0;
                    transition: opacity 0.2s, background 0.2s;
                    z-index: 5;
                    color: var(--primary);
                }

                .message-bubble:hover .reply-btn-action {
                    opacity: 1;
                }

                .reply-btn-action:hover {
                    background: #f1f5f9;
                }

                .replied-message-preview {
                    background: rgba(0,0,0,0.05);
                    border-left: 3px solid var(--primary);
                    padding: 4px 8px;
                    border-radius: 4px;
                    margin-bottom: 8px;
                    font-size: 11px;
                    color: #64748b;
                    max-width: 200px;
                    overflow: hidden;
                    text-overflow: ellipsis;
                    white-space: nowrap;
                }

                .sent .replied-message-preview {
                    background: rgba(255,255,255,0.2);
                    border-left-color: white;
                    color: rgba(255,255,255,0.8);
                }

                .replying-to-preview {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    background: white;
                    border: 1px solid var(--border);
                    border-left: 4px solid var(--primary);
                    padding: 8px 12px;
                    border-radius: 8px;
                    margin-bottom: 8px;
                    box-shadow: 0 2px 4px rgba(0,0,0,0.05);
                }

                .reply-info {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                }

                .reply-text {
                    display: flex;
                    flex-direction: column;
                }

                .reply-label {
                    font-size: 10px;
                    font-weight: 700;
                    color: var(--primary);
                    text-transform: uppercase;
                }

                .reply-content-text {
                    font-size: 12px;
                    color: var(--text-main);
                    max-width: 300px;
                    overflow: hidden;
                    text-overflow: ellipsis;
                    white-space: nowrap;
                }

                .remove-reply-btn {
                    background: #fee2e2;
                    border: none;
                    cursor: pointer;
                    color: #dc2626;
                    display: flex;
                    align-items: center;
                    padding: 4px;
                    border-radius: 4px;
                }

                .highlight-message {
                    animation: messageHighlight 2s ease-out;
                }

                @keyframes messageHighlight {
                    0% {
                        background: rgba(37, 99, 235, 0.2);
                        transform: scale(1.02);
                        border-radius: 12px;
                    }
                    100% {
                        background: transparent;
                        transform: scale(1);
                    }
                }

                @media (max-width: 768px) {



                    .chat-sidebar {
                        width: 80px;
                    }
                    .user-info, .sidebar-title-row, .tabs-row, .search-bar {
                        display: none;
                    }
                }
            `}</style>
        </Layout>
    );
};

export default Chat;
