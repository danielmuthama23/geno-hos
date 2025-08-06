import React, { useState, useEffect, useRef } from 'react';
import {
  Box,
  Paper,
  Typography,
  TextField,
  Button,
  List,
  ListItem,
  ListItemText,
  Divider,
  CircularProgress,
  IconButton,
  Tooltip,
  Avatar
} from '@mui/material';
import SendIcon from '@mui/icons-material/Send';
import { marked } from 'marked';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';

const GenomicChat = ({ patientId, genomicDataId }) => {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [clinicalContext, setClinicalContext] = useState('');
  const { user } = useAuth();
  const messagesEndRef = useRef(null);

  useEffect(() => {
    // Load initial messages if needed
    const initialMessages = [
      {
        id: 1,
        sender: 'ai',
        content: 'Hello! I\'m your GenoHos assistant. How can I help you with this genomic data today?',
        timestamp: new Date().toISOString()
      }
    ];
    setMessages(initialMessages);
  }, [genomicDataId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSendMessage = async () => {
    if (!input.trim()) return;

    const userMessage = {
      id: Date.now(),
      sender: 'user',
      content: input,
      timestamp: new Date().toISOString()
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
      const response = await axios.post('/api/genomic-data/query', {
        query: input,
        filters: {
          patientId,
          genomicDataId
        },
        clinicalContext
      });

      const aiMessage = {
        id: Date.now() + 1,
        sender: 'ai',
        content: marked.parse(response.data.answer),
        sources: response.data.sources,
        timestamp: new Date().toISOString()
      };

      setMessages(prev => [...prev, aiMessage]);
    } catch (error) {
      console.error('Error querying genomic knowledge:', error);
      const errorMessage = {
        id: Date.now() + 1,
        sender: 'ai',
        content: 'Sorry, I encountered an error processing your request. Please try again later.',
        isError: true,
        timestamp: new Date().toISOString()
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Typography variant="h6" gutterBottom>
        Genomic Analysis Assistant
      </Typography>

      <TextField
        label="Clinical Context (e.g., current treatments, symptoms)"
        multiline
        rows={2}
        fullWidth
        value={clinicalContext}
        onChange={(e) => setClinicalContext(e.target.value)}
        sx={{ mb: 2 }}
      />

      <Paper
        elevation={3}
        sx={{
          flexGrow: 1,
          p: 2,
          mb: 2,
          overflow: 'auto',
          backgroundColor: 'background.paper'
        }}
      >
        <List>
          {messages.map((message) => (
            <React.Fragment key={message.id}>
              <ListItem
                alignItems="flex-start"
                sx={{
                  justifyContent: message.sender === 'user' ? 'flex-end' : 'flex-start'
                }}
              >
                {message.sender === 'ai' && (
                  <Avatar sx={{ mr: 2, bgcolor: 'primary.main' }}>AI</Avatar>
                )}
                <ListItemText
                  primary={message.sender === 'user' ? 'You' : 'GenoHos AI'}
                  primaryTypographyProps={{
                    color: message.sender === 'user' ? 'primary.main' : 'text.primary',
                    fontWeight: 'bold'
                  }}
                  secondary={
                    <Box
                      component="div"
                      dangerouslySetInnerHTML={{ __html: message.content }}
                      sx={{
                        p: 1.5,
                        borderRadius: 2,
                        bgcolor: message.sender === 'user' ? 'primary.light' : 'grey.100',
                        color: message.sender === 'user' ? 'primary.contrastText' : 'text.primary',
                        display: 'inline-block',
                        maxWidth: '80%'
                      }}
                    />
                  }
                  secondaryTypographyProps={{
                    component: 'div'
                  }}
                  sx={{
                    textAlign: message.sender === 'user' ? 'right' : 'left',
                    maxWidth: '80%'
                  }}
                />
                {message.sender === 'user' && (
                  <Avatar sx={{ ml: 2, bgcolor: 'secondary.main' }}>
                    {user?.firstName?.charAt(0)}
                  </Avatar>
                )}
              </ListItem>
              <Divider variant="inset" component="li" />
            </React.Fragment>
          ))}
          {loading && (
            <ListItem>
              <CircularProgress size={24} />
            </ListItem>
          )}
          <div ref={messagesEndRef} />
        </List>
      </Paper>

      <Box sx={{ display: 'flex', gap: 1 }}>
        <TextField
          fullWidth
          multiline
          maxRows={4}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder="Ask about genomic findings, treatment options, or variant significance..."
          disabled={loading}
        />
        <Button
          variant="contained"
          color="primary"
          onClick={handleSendMessage}
          disabled={loading || !input.trim()}
          endIcon={<SendIcon />}
          sx={{ height: '56px' }}
        >
          Send
        </Button>
      </Box>
    </Box>
  );
};

export default GenomicChat;