import { createSlice } from '@reduxjs/toolkit';

const messagesSlice = createSlice({
  name: 'messages',
  initialState: {
    // Keyed by roomId for O(1) lookup per room
    byRoom: {},
    // typing: { roomId: [username, ...] }
    typing: {},
  },
  reducers: {
    messageReceived: (state, action) => {
      const { roomId } = action.payload;
      if (!state.byRoom[roomId]) state.byRoom[roomId] = [];
      state.byRoom[roomId].push(action.payload);
    },
    typingStarted: (state, action) => {
      const { roomId, username } = action.payload;
      if (!state.typing[roomId]) state.typing[roomId] = [];
      if (!state.typing[roomId].includes(username)) {
        state.typing[roomId].push(username);
      }
    },
    typingStopped: (state, action) => {
      const { roomId, username } = action.payload;
      if (state.typing[roomId]) {
        state.typing[roomId] = state.typing[roomId].filter((u) => u !== username);
      }
    },
    roomMessagesLoaded: (state, action) => {
      const { roomId, messages } = action.payload;
      state.byRoom[roomId] = messages;
    },
  },
});

export const { messageReceived, typingStarted, typingStopped, roomMessagesLoaded } = messagesSlice.actions;
export default messagesSlice.reducer;
