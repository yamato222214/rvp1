import React from 'react';

export default function Footer() {
  return (
    <footer style={{ borderTop: '1px solid var(--border-dark)', padding: '30px 0', marginTop: '60px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
      <div className="container">
        <p style={{ margin: 0 }}>GameDeal — учебный проект. Сделки используют учебный баланс.</p>
      </div>
    </footer>
  );
}
