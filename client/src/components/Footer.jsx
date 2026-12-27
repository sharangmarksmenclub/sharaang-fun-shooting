import Chatbot from './Chatbot';

export default function Footer() {
  return (
    <>
      <footer className="site-footer">
        <div className="container footer-grid">
          <div>
            <img src="/logo-white.png" alt="Sharaang Marksmen Club" className="footer-logo" />
            <p className="muted">A range for everyone. Walk in, take your shots, and claim your place on the board.</p>
          </div>
          <div>
            <h4>The Round</h4>
            <p><strong>₹500</strong> · 20 shots · any range · any time</p>
          </div>
          <div>
            <h4>The Board</h4>
            <p>Top 10 overall and top 10 per range, published every Sunday.</p>
          </div>
        </div>
        <div className="container footer-bottom">
          <span>© {new Date().getFullYear()} Sharaang Fun Shooting Academy, Bangalore.</span>
          <span>Built for the range.</span>
        </div>
      </footer>
      <Chatbot />
    </>
  );
}
