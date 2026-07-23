import { createSlice } from '@reduxjs/toolkit';

const storiesSlice = createSlice({
  name: 'stories',
  initialState: {
    // Active stories, synced via Socket.io and hydrated from GET /api/stories
    items: [],
  },
  reducers: {
    storiesLoaded: (state, action) => {
      state.items = action.payload;
    },
    storyAdded: (state, action) => {
      // Prepend so newest story appears first
      state.items.unshift(action.payload);
    },
    storyRemoved: (state, action) => {
      state.items = state.items.filter((s) => s._id !== action.payload);
    },
  },
});

export const { storiesLoaded, storyAdded, storyRemoved } = storiesSlice.actions;
export default storiesSlice.reducer;
