import React, { useState, useEffect, useRef } from 'react';

const EmojiPicker = ({ onEmojiSelect, onClose }) => {
    const pickerRef = useRef(null);
    const emojis = [
        '😊', '😂', '🤣', '❤️', '👍', '🔥', '🙌', '🙏', 
        '✨', '🎉', '😎', '😍', '🤔', '😢', '😮', '👏', 
        '✅', '❌', '🚀', '⭐', '🎈', '🎁', '💡', '💯',
        '👋', '🤝', '💪', '📍', '📞', '📧', '📝', '💼'
    ];

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (pickerRef.current && !pickerRef.current.contains(event.target)) {
                onClose();
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [onClose]);

    return (
        <div 
            ref={pickerRef}
            className="emoji-picker-popup"
            style={{
                position: 'absolute',
                bottom: '100%',
                right: 0,
                background: 'white',
                border: '1px solid #e2e8f0',
                borderRadius: '12px',
                boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                padding: '12px',
                display: 'grid',
                gridTemplateColumns: 'repeat(8, 1fr)',
                gap: '8px',
                zIndex: 1000,
                marginBottom: '10px',
                width: '280px'
            }}
        >
            {emojis.map((emoji, index) => (
                <button
                    key={index}
                    onClick={() => {
                        onEmojiSelect(emoji);
                        onClose();
                    }}
                    style={{
                        background: 'none',
                        border: 'none',
                        fontSize: '20px',
                        cursor: 'pointer',
                        padding: '4px',
                        borderRadius: '4px',
                        transition: 'background 0.2s',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                    }}
                    onMouseOver={(e) => e.currentTarget.style.background = '#f1f5f9'}
                    onMouseOut={(e) => e.currentTarget.style.background = 'none'}
                >
                    {emoji}
                </button>
            ))}
        </div>
    );
};

export default EmojiPicker;
