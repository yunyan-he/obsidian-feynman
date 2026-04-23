import * as React from "react";

interface FeynmanViewProps {
  fileName: string | null;
}

export const FeynmanView = ({ fileName }: FeynmanViewProps) => {
  if (!fileName) {
    return (
      <div className="feynman-container" style={{ 
        padding: '20px', 
        height: '100%', 
        display: 'flex', 
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--background-primary)',
        color: 'var(--text-muted)'
      }}>
        <p>当前没有文件在读</p>
      </div>
    );
  }

  return (
    <div className="feynman-container" style={{ 
      padding: '20px', 
      height: '100%', 
      display: 'flex', 
      flexDirection: 'column',
      background: 'var(--background-primary)',
      color: 'var(--text-normal)'
    }}>
      <h2 style={{ marginBottom: '20px', fontSize: '18px', fontWeight: '500', color: 'var(--text-accent)' }}>
        正在阅读：{fileName}
      </h2>
      <div style={{ 
        padding: '15px', 
        borderRadius: '8px', 
        background: 'var(--background-secondary)',
        border: '1px solid var(--background-modifier-border)',
        textAlign: 'center'
      }}>
        React 18 Environment Ready
      </div>
    </div>
  );
};
