import React, { useState } from 'react'
import { Box, Button, TextField, Typography, List, ListItem, ListItemText, Divider, Paper, Avatar } from '@mui/material'
import dayjs from 'dayjs'

const styles = {
  chatAppContainer: { display: 'flex', height: '100vh' },
  chatListContainer: {
    width: '30%',
    bgcolor: '#f0f0f0',
    borderRight: '1px solid #ccc',
    p: 2
  },
  chatWindowContainer: {
    width: '70%',
    display: 'flex',
    flexDirection: 'column',
    height: '100%'
  },
  messageListContainer: {
    flexGrow: 1,
    overflowY: 'auto',
    mb: 2,
    display: 'flex',
    flexDirection: 'column',
    gap: 1,
    p: 2
  },
  messageContainer: sender => ({
    display: 'flex',
    flexDirection: sender === 'You' ? 'row-reverse' : 'row',
    alignItems: 'flex-end',
    gap: 1,
    maxWidth: '100%'
  }),
  messageBubble: sender => ({
    maxWidth: '80%',
    padding: '12px',
    borderRadius: 16,
    bgcolor: sender === 'You' ? '#4CAF50' : '#e0e0e0',
    color: sender === 'You' ? '#fff' : '#000',
    boxShadow: 1,
    wordBreak: 'break-word',
    fontSize: '0.875rem'
  }),
  avatar: { width: 32, height: 32 },
  messageTime: {
    fontSize: '0.75rem',
    color: '#999',
    mt: 0.5,
    textAlign: 'right'
  },
  chatInputContainer: {
    display: 'flex',
    p: 2,
    borderTop: '1px solid #ccc',
    bgcolor: '#fff',
    alignItems: 'center',
    flexShrink: 0
  },
  sendButton: { ml: 2 }
}

const ChatControl = () => {
  const [chatGroups, setChatGroups] = useState([
    {
      id: 1,
      name: 'General',
      messages: [
        {
          sender: 'John',
          text: 'Hello everyone!',
          time: dayjs().subtract(10, 'minute').format('HH:mm')
        },
        {
          sender: 'You',
          text: 'Hi John!',
          time: dayjs().subtract(9, 'minute').format('HH:mm')
        },
        {
          sender: 'Alice',
          text: 'How is everyone doing?',
          time: dayjs().subtract(7, 'minute').format('HH:mm')
        },
        {
          sender: 'You',
          text: 'Doing great, thanks for asking!',
          time: dayjs().subtract(5, 'minute').format('HH:mm')
        }
      ]
    },
    {
      id: 2,
      name: 'Work',
      messages: [
        {
          sender: 'Sarah',
          text: 'Meeting at 3?',
          time: dayjs().subtract(1, 'hour').format('HH:mm')
        },
        {
          sender: 'You',
          text: 'Yes, I will be there.',
          time: dayjs().subtract(55, 'minute').format('HH:mm')
        }
      ]
    }
  ])
  const [activeChatId, setActiveChatId] = useState(null)
  const [newMessage, setNewMessage] = useState('')

  const startNewChat = () => {
    const newChat = {
      id: chatGroups.length + 1,
      name: `Chat ${chatGroups.length + 1}`,
      messages: []
    }
    setChatGroups([...chatGroups, newChat])
  }

  const selectChat = id => {
    setActiveChatId(id)
  }

  const sendMessage = () => {
    if (newMessage.trim() === '') return
    setChatGroups(prevGroups =>
      prevGroups.map(group =>
        group.id === activeChatId
          ? {
              ...group,
              messages: [
                ...group.messages,
                {
                  sender: 'You',
                  text: newMessage,
                  time: dayjs().format('HH:mm')
                }
              ]
            }
          : group
      )
    )
    setNewMessage('')
  }

  const activeChat = chatGroups.find(group => group.id === activeChatId)

  return (
    <Box sx={styles.chatAppContainer}>
      <Box sx={styles.chatListContainer}>
        <Button variant='contained' onClick={startNewChat} fullWidth>
          New Chat Group
        </Button>
        <List>
          {chatGroups.map(group => (
            <ListItem key={group.id} button selected={activeChatId === group.id} onClick={() => selectChat(group.id)}>
              <ListItemText primary={group.name} />
            </ListItem>
          ))}
        </List>
      </Box>

      <Box sx={styles.chatWindowContainer}>
        {activeChat ? (
          <>
            <Typography variant='h6' gutterBottom sx={{ p: 2 }}>
              {activeChat.name}
            </Typography>
            <Divider textAlign='center' sx={{ mt: 2, mb: 2 }}>
              Today
            </Divider>
            <Box sx={styles.messageListContainer}>
              {activeChat.messages.map((message, index) => (
                <Box key={index} sx={styles.messageContainer(message.sender)}>
                  <Avatar sx={styles.avatar}>{message.sender.charAt(0)}</Avatar>
                  <Box>
                    <Paper sx={styles.messageBubble(message.sender)}>
                      <Typography variant='body1'>{message.text}</Typography>
                    </Paper>
                    <Typography sx={styles.messageTime}>{message.time}</Typography>
                  </Box>
                </Box>
              ))}
            </Box>
            <Divider />
            <Box sx={styles.chatInputContainer}>
              <TextField
                fullWidth
                variant='outlined'
                value={newMessage}
                onChange={e => setNewMessage(e.target.value)}
                placeholder='Type a message'
              />
              <Button variant='contained' onClick={sendMessage} sx={styles.sendButton}>
                Send
              </Button>
            </Box>
          </>
        ) : (
          <Typography variant='h6' color='textSecondary' sx={{ p: 2 }}>
            Select a chat to start messaging
          </Typography>
        )}
      </Box>
    </Box>
  )
}

export default ChatControl
