import React from 'react';
import ReactDOM from 'react-dom/client';
import PetApp from './pet/PetApp';
import './pet/pet.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <PetApp />
  </React.StrictMode>,
);
