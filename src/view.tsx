import * as React from "react";

export const FeynmanView = () => {
  return (
    <div className="feynman-container" style={{ 
      padding: '20px', 
      height: '100%', 
      display: 'flex', 
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'var(--background-primary)',
      color: 'var(--text-normal)'
    }}>
      <h1 style={{ marginBottom: '20px', fontSize: '24px', fontWeight: 'bold' }}>Hello World</h1>
      <div style={{ 
        padding: '15px', 
        borderRadius: '8px', 
        background: 'var(--background-secondary)',
        border: '1px solid var(--background-modifier-border)',
        textAlign: 'center'
      }}>
        React 18 Environment Ready
      </div>
      <p style={{ marginTop: '20px', color: 'var(--text-muted)' }}>
        DeepRead Feynman Integration
      </p>
    </div>
  );
};
