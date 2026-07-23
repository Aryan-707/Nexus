import { createSlice } from '@reduxjs/toolkit';

const presenceSlice = createSlice({
  name: 'presence',
  initialState: {
    // Array of online user IDs received from presence_update events
    onlineUsers: [],
  },
  reducers: {
    presenceUpdated: (state, action) => {
      state.onlineUsers = action.payload;
    },
  },
});

export const { presenceUpdated } = presenceSlice.actions;
export default presenceSlice.reducer;
