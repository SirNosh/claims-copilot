import React from 'react';
import { createRoot } from 'react-dom/client';
import { SidebarApp } from '../../src/sidebar/sidebar-app';
import './style.css';

createRoot(document.querySelector('#root')!).render(
  <React.StrictMode>
    <SidebarApp />
  </React.StrictMode>,
);
