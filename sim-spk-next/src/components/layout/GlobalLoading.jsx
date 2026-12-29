import React from 'react';
import { loadingMessage } from './page-loading.js';

const { title, description } = loadingMessage;

export default function GlobalLoading(){
  return <div className="global-loading-overlay is-visible">
    <section className="global-loading-card" role="status" aria-live="polite" aria-atomic="true" aria-label={`${title}. ${description}`}>
      <img className="global-loading-logo" src="/assets/logo-ggf.png" alt="Great Giant Foods"/>
      <span className="global-loading-spinner" aria-hidden="true"/>
      <span className="loading-fixed-title">{title}</span>
      <span className="loading-fixed-description">{description}</span>
    </section>
  </div>;
}
