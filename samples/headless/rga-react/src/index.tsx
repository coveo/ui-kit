import React from 'react';
import ReactDOM from 'react-dom/client';
import {AnswerGenerator} from './components/AnswerGenerator.js';
import {initHeadlessEngine} from './lib/engines.js';

initHeadlessEngine().then(() => {
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <AnswerGenerator />
    </React.StrictMode>
  );
});
