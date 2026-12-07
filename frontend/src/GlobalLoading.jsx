import React from 'react';
import './global-loading.css';

export default function GlobalLoading({visible,title,description,onTransitionEnd}){
  return <div className={`global-loading-overlay${visible?' is-visible':''}`} aria-hidden={!visible} onTransitionEnd={onTransitionEnd}>
    <section className="global-loading-card" role="status" aria-live="polite" aria-atomic="true" aria-label={`${title}. ${description}`}>
      <img className="global-loading-logo" src="/assets/logo-ggf.png" alt="Great Giant Foods"/>
      <span className="global-loading-spinner" aria-hidden="true"/>
      <h2 className="global-loading-title">{title}</h2>
      <p className="global-loading-description">{description}</p>
    </section>
  </div>;
}
