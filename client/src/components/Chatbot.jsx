import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { extraArea } from '../locations';

const L = {
  home: { label: 'Home', href: '/' },
  board: { label: 'View leaderboard', href: '/leaderboard' },
  trainer: { label: 'Trainer login', href: '/trainer/login' },
  admin: { label: 'Admin login', href: '/admin/login' },
};

function locationText(info) {
  if (info && info.locations && info.locations.length) {
    const lines = info.locations.map((loc) => {
      const parts = [loc.name];
      const area = extraArea(loc.name, loc.area);
      if (area) parts.push(area);
      if (loc.address) parts.push(loc.address);
      return '• ' + parts.join(' — ');
    });
    return `Our ${info.locations.length} ranges in Bangalore:\n` + lines.join('\n');
  }
  return 'We have ranges across Bangalore. The full, up-to-date list is on the home page — and a trainer at any range can register you on the spot.';
}

function topText(info) {
  if (info && info.topShooters && info.topShooters.length) {
    const lines = info.topShooters.map((s) => `#${s.rank} ${s.name} — ${s.score}/${s.shots} (${s.location})`);
    return `This week (${info.weekRange}), the top shooters are:\n${lines.join('\n')}`;
  }
  return info
    ? `No scores have been recorded for this week (${info.weekRange}) yet. Walk in, shoot your 20, and you could be the first name on the board!`
    : 'The leaderboard updates live as trainers record scores, and is published every Sunday.';
}

function buildIntents(info) {
  return [
    {
      keys: ['trainer login', 'trainer account', 'demo', 'login as trainer', 'log in as trainer', 'trainer sign in'],
      reply: () => ({
        text: info && info.demoAvailable
          ? 'Trainers log in with their own username and password (one per range). Want to try it right now? Use the demo account — username: demo · password: demo123 — on the trainer login page.'
          : 'Trainers log in with the username and password created for their range by the academy admin. Head to the trainer login page to sign in.',
        links: [L.trainer, L.admin],
      }),
    },
    {
      keys: ['admin login', 'admin account', 'admin panel', 'administrator', 'manage locations', 'add trainer', 'create trainer'],
      reply: () => ({
        text: 'The admin signs in to manage range locations and trainer accounts (including password resets). Only academy admins have access to that panel.',
        links: [L.admin],
      }),
    },
    {
      keys: ['forgot password', 'reset password', 'locked out', 'password reset', 'forgot', 'cant login', 'cannot login', 'unable to login', 'password'],
      reply: () => ({
        text: 'No problem — trainers cannot reset their own password. Ask the academy admin to reset it from the admin panel (Admin login → Trainers → Reset password), then use the new password to sign in.',
        links: [L.admin, L.trainer],
      }),
    },
    {
      keys: ['price', 'cost', 'charge', 'fee', 'how much', 'rs', 'rupee', 'rupees', '500', 'package', 'per round', 'pay'],
      reply: () => ({
        text: 'One round costs ₹500 and includes 20 shots. No booking needed — walk in at any range, any time, get registered by the trainer, and shoot your 20.',
        links: [L.home, L.board],
      }),
    },
    {
      keys: ['how many shots', 'shots', 'bullets', 'pellet', 'rounds per'],
      reply: () => ({
        text: 'Each ₹500 round includes 20 shots. After your 20 shots, the trainer records your score (hits out of 20) for this week’s leaderboard.',
        links: [L.board],
      }),
    },
    {
      keys: ['location', 'where', 'address', 'range near', 'which range', 'bangalore', 'bengaluru', 'hsr', 'koramangala', 'jp nagar', 'panathur', 'varthur', 'gunjur', 'marathahalli', 'direction', 'reach'],
      reply: () => {
        const directions = ((info && info.locations) || [])
          .filter((loc) => loc.maps_url)
          .map((loc) => ({
            label: `Directions · ${loc.area || loc.name}`,
            href: loc.maps_url,
            external: true,
          }));
        return { text: locationText(info), links: [...directions, L.home, L.board] };
      },
    },
    {
      keys: ['leaderboard', 'rank', 'ranking', 'top 10', 'standings', 'board', 'scoreboard', 'winner', 'who won', 'topper', 'leading'],
      reply: () => ({
        text: topText(info) + '\n\nThe board shows the top 10 overall plus the top 10 of every range, and it is published every Sunday (weeks run Monday–Sunday).',
        links: [L.board],
      }),
    },
    {
      keys: ['this week', 'current week', 'week range'],
      reply: () => ({
        text: info
          ? `The current week runs ${info.weekRange} (Monday to Sunday, Bangalore time). ${info.totalThisWeek ? `${info.totalThisWeek} shooter(s) have scored so far this week.` : 'No scores recorded yet this week.'}`
          : 'Weeks run Monday to Sunday. The leaderboard refreshes live during the week and is published every Sunday.',
        links: [L.board],
      }),
    },
    {
      keys: ['sunday', 'published', 'publish', 'when will', 'update'],
      reply: () => ({
        text: 'Scores appear on the leaderboard live as trainers record them. Every Sunday the week’s board is published and archived — you can browse past weeks from the week picker on the leaderboard page.',
        links: [L.board],
      }),
    },
    {
      keys: ['how do i join', 'how to join', 'participate', 'book', 'booking', 'walk in', 'walk-in', 'sign up', 'signup', 'start shooting', 'take part'],
      reply: () => ({
        text: 'Easy — just walk in!\n1. Visit any Sharaang range in Bangalore.\n2. The trainer registers you and you shoot your 20 shots (₹500).\n3. Your score is recorded and you appear on this week’s leaderboard.',
        links: [L.home, L.board],
      }),
    },
    {
      keys: ['register', 'registration', 'add my name', 'entry'],
      reply: () => ({
        text: 'Participants are registered by the trainer at the range when you arrive — there is no online sign-up for shooters. Trainers use their own login to register you and record your score after your 20 shots.',
        links: [L.home, L.trainer],
      }),
    },
    {
      keys: ['score', 'scoring', 'hits', 'accuracy', 'calculated', 'points'],
      reply: () => ({
        text: 'Your score is your hits out of 20 shots. The trainer records it once you finish your round, and you get one score per week — a trainer can update it if there was a mistake. Ranks follow standard competition ranking (1, 2, 2, 4) when scores tie.',
        links: [L.board],
      }),
    },
    {
      keys: ['timing', 'timings', 'open', 'hours', 'when can', 'any time', 'everyday', 'every day'],
      reply: () => ({
        text: 'The academy is walk-in friendly — come any time during the day, no booking needed. Specific opening hours aren’t listed on the website, so if you’re planning a special visit, check with the trainer at your nearest range.',
        links: [L.home],
      }),
    },
    {
      keys: ['beginner', 'first time', 'newbie', 'never shot', 'age', 'kids', 'children', 'safety', 'safe', 'equipment', 'gun provided', 'training'],
      reply: () => ({
        text: 'First time? Perfect — this is fun shooting for everyone. A trainer at the range will get you registered, guide you through your 20 shots, and record your score. The website doesn’t list age or equipment specifics, so the trainer at the range is the best person to confirm anything before you shoot.',
        links: [L.home, L.board],
      }),
    },
    {
      keys: ['dark mode', 'light mode', 'theme', 'night mode'],
      reply: () => ({
        text: 'Use the sun/moon button in the top navigation to switch between light and dark mode. Your choice is saved in this browser.',
        links: [L.home],
      }),
    },
    {
      keys: ['contact', 'phone', 'email', 'call', 'support', 'help desk', 'reach you'],
      reply: () => ({
        text: 'The website doesn’t publish a phone or email. The quickest way to reach us is to drop by any range and talk to the trainer — or just ask me anything about the academy right here!',
        links: [L.home],
      }),
    },
    {
      keys: ['who are you', 'your name', 'chatbot', 'bot', 'assistant', 'mascot'],
      reply: () => ({
        text: 'I’m the Sharaang Assistant — your range buddy on this website. I can instantly answer questions about prices, ranges, the leaderboard, joining, and trainer logins. Try me!',
        links: [L.home, L.board],
      }),
    },
    {
      keys: ['what is sharaang', 'about', 'academy', 'club', 'sharaang'],
      reply: () => ({
        text: 'Sharaang is a fun shooting academy with ranges across Bangalore. For ₹500 you get 20 shots at any range, any time. Trainers register every shooter and record scores, and every Sunday we publish the weekly top-10 leaderboard — overall and per range.',
        links: [L.home, L.board],
      }),
    },
    {
      keys: ['thank', 'thanks', 'great', 'awesome', 'nice', 'perfect'],
      reply: () => ({ text: 'You’re welcome! Happy shooting — see you on the leaderboard. 🎯', links: [L.board] }),
    },
    {
      keys: ['bye', 'goodbye', 'see you'],
      reply: () => ({ text: 'Goodbye, and happy shooting! Come back any time you have a question. 🎯', links: [L.board] }),
    },
    {
      keys: ['hi', 'hello', 'hey', 'namaste', 'good morning', 'good evening', 'good afternoon'],
      reply: () => ({
        text: 'Hello! Great to see you. Ask me about the ₹500 round, our Bangalore ranges, the weekly leaderboard, or how to join — I answer instantly.',
        links: [L.home, L.board],
      }),
    },
  ];
}

function normalize(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9₹\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function answer(rawText, info) {
  const text = normalize(rawText);
  if (!text) {
    return { text: 'Type a question and I’ll answer right away — try “What is the price?” or “Where are the ranges?”', links: [] };
  }
  const intents = buildIntents(info);
  let best = null;
  let bestScore = 0;
  intents.forEach((intent) => {
    let score = 0;
    intent.keys.forEach((key) => {
      if (text.includes(key)) score += key.length;
    });
    if (score > bestScore) {
      bestScore = score;
      best = intent;
    }
  });
  if (best) {
    try {
      return best.reply();
    } catch {
      return { text: 'I can help with the ₹500 round, our Bangalore ranges, the weekly leaderboard, joining, and trainer logins.', links: [L.home, L.board] };
    }
  }
  return {
    text: 'Hmm, I want to give you the right answer. I can instantly help with:\n• Price & shots (₹500 · 20 shots)\n• Range locations in Bangalore\n• Weekly leaderboard & ranks\n• How to join / walk in\n• Trainer & admin login\n\nTry asking one of those!',
    links: [L.home, L.board, L.trainer],
  };
}

const CHIPS = ['Price & shots', 'Locations', 'Leaderboard', 'How do I join?', 'Trainer login'];

export default function Chatbot() {
  const [open, setOpen] = useState(false);
  const [bubbleHidden, setBubbleHidden] = useState(false);
  const [messages, setMessages] = useState([]);
  const [typing, setTyping] = useState(false);
  const [input, setInput] = useState('');
  const infoRef = useRef(null);
  const greetedRef = useRef(false);
  const listRef = useRef(null);
  const inputRef = useRef(null);
  const launcherRef = useRef(null);

  // On phones the full-screen chat follows the visual viewport, so the input stays
  // visible when the on-screen keyboard opens.
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return undefined;
    const root = document.documentElement;
    const update = () => {
      root.style.setProperty('--vv-height', `${Math.round(vv.height)}px`);
      root.style.setProperty('--vv-top', `${Math.round(vv.offsetTop)}px`);
    };
    update();
    vv.addEventListener('resize', update);
    vv.addEventListener('scroll', update);
    return () => {
      vv.removeEventListener('resize', update);
      vv.removeEventListener('scroll', update);
      root.style.removeProperty('--vv-height');
      root.style.removeProperty('--vv-top');
    };
  }, []);

  // On small screens the greeting bubble would sit on top of the content, so it
  // steps aside after a few seconds, or as soon as the visitor scrolls or taps.
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 620px)');
    if (!mq.matches) return undefined;
    const hide = () => setBubbleHidden(true);
    const timer = window.setTimeout(hide, 7000);
    const onScroll = () => {
      if (window.scrollY > 30) hide();
    };
    const onPointerDown = (event) => {
      if (event.target.closest?.('#chatLauncher')) return;
      hide();
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('pointerdown', onPointerDown, { passive: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, []);

  const loadInfo = useCallback(async () => {
    if (infoRef.current) return infoRef.current;
    try {
      const data = await api.get('/api/chat-info');
      infoRef.current = data;
      return data;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages, typing, open]);

  const ask = useCallback(async (raw) => {
    const question = String(raw || '').trim();
    if (!question) return;
    setMessages((prev) => [...prev, { who: 'user', text: question }]);
    setTyping(true);
    const info = await loadInfo();
    window.setTimeout(() => {
      const reply = answer(question, info);
      setMessages((prev) => [...prev, { who: 'bot', text: reply.text, links: reply.links }]);
      setTyping(false);
    }, 350);
  }, [loadInfo]);

  const setChatOpen = useCallback((next) => {
    setOpen(next);
    if (!next) {
      window.setTimeout(() => launcherRef.current?.focus(), 60);
    }
    if (next) {
      setBubbleHidden(true);
      loadInfo();
      if (!greetedRef.current) {
        greetedRef.current = true;
        setTyping(true);
        loadInfo().then(() => {
          window.setTimeout(() => {
            setMessages((prev) => [...prev, {
              who: 'bot',
              text: 'Hi! I’m the Sharaang Assistant 🎯 Ask me anything about the academy — price, ranges, leaderboard, timings, or trainer login — and I’ll answer instantly.',
              links: [L.home, L.board],
            }]);
            setTyping(false);
          }, 350);
        });
      }
      window.setTimeout(() => inputRef.current?.focus(), 120);
    }
  }, [loadInfo]);

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape') setChatOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [setChatOpen]);

  const onSubmit = (event) => {
    event.preventDefault();
    const value = input;
    setInput('');
    ask(value);
    inputRef.current?.focus();
  };

  return (
    <div className={`chatbot${open ? ' chat-open' : ''}${bubbleHidden ? ' bubble-hidden' : ''}`} id="chatbot">
      <div
        className={`chat-panel${open ? ' open' : ''}`}
        role="dialog"
        aria-label="Sharaang assistant chat"
        aria-hidden={!open}
      >
        <div className="chat-head">
          <img src="/mascot.svg" alt="Sharaang assistant" className="chat-avatar" />
          <div className="chat-head-text">
            <strong>Sharaang Assistant</strong>
            <span>Range buddy · answers instantly</span>
          </div>
          <button type="button" className="chat-close" id="chatClose" aria-label="Close chat" onClick={() => setChatOpen(false)}>×</button>
        </div>
        <div className="chat-messages" id="chatMessages" aria-live="polite" ref={listRef}>
          {messages.map((msg, index) => (
            <div key={index} className={`chat-msg ${msg.who}`}>
              {msg.text}
              {msg.links && msg.links.length > 0 && (
                <>
                  <br />
                  <span className="chat-links">
                    {msg.links.map((link) => (
                      link.external ? (
                        <a key={link.href} className="chat-link" href={link.href} target="_blank" rel="noopener noreferrer">{link.label}</a>
                      ) : (
                        <Link key={link.href} className="chat-link" to={link.href}>{link.label}</Link>
                      )
                    ))}
                  </span>
                </>
              )}
            </div>
          ))}
          {typing && (
            <div className="chat-typing"><span></span><span></span><span></span></div>
          )}
        </div>
        <div className="chat-chips" id="chatChips">
          {CHIPS.map((chip) => (
            <button key={chip} type="button" className="chat-chip" onClick={() => ask(chip)}>{chip}</button>
          ))}
        </div>
        <form className="chat-form" id="chatForm" autoComplete="off" onSubmit={onSubmit}>
          <label className="sr-only" htmlFor="chatInput">Type your question</label>
          <input
            id="chatInput"
            ref={inputRef}
            type="text"
            placeholder="Ask about price, locations, leaderboard…"
            maxLength="300"
            value={input}
            onChange={(event) => setInput(event.target.value)}
          />
          <button type="submit" className="btn btn-primary btn-sm chat-send">Send</button>
        </form>
      </div>
      <button
        type="button"
        className="chat-launcher"
        id="chatLauncher"
        ref={launcherRef}
        aria-label="Open chat assistant"
        aria-expanded={open}
        onClick={() => setChatOpen(!open)}
      >
        <span className="chat-bubble" aria-hidden="true">
          <strong>Hi! I'm Shaarang Shooter</strong>
          <small>Ask me anything about the academy</small>
        </span>
        <img src="/mascot.svg" alt="" className="chat-launcher-img" />
        <span className="chat-launcher-dot"></span>
      </button>
    </div>
  );
}
