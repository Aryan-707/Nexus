import { configureStore } from '@reduxjs/toolkit';
import messagesReducer from './messagesSlice';
import presenceReducer from './presenceSlice';
import storiesReducer from './storiesSlice';

const store = configureStore({
  reducer: {
    messages: messagesReducer,
    presence: presenceReducer,
    stories: storiesReducer,
  },
});

export default store;
