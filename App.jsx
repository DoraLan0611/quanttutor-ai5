import React, { useState, useMemo, useEffect } from 'react';
import {
  Calculator,
  TrendingUp,
  Activity,
  Bot,
  Sun,
  Moon,
  ChevronDown,
  ChevronUp,
  Play,
  Pause,
  StepForward,
  RotateCcw,
  Send,
  Sparkles,
  AlertCircle,
  X,
  Users,
  Search,
  LogOut,
  ArrowRight,
  ShieldCheck,
  UserCheck,
  LayoutGrid,
  Clock,
  Mail,
  UserPlus,
  KeyRound,
  RefreshCw,
  Inbox
} from 'lucide-react';

// ==========================================
// 1. 预设数据集与确定性时间序列工具
// ==========================================
const RETURN_PRESETS = {
  bond: {
    name: '稳健债券型 (%)',
    desc: '低波动、稳步向上，适合理解夏普比率与低回撤特征',
    data: [
      0.3, 0.25, 0.4, -0.1, 0.35, 0.2, 0.15, 0.3, -0.05, 0.28, 0.32, 0.18,
      0.22, -0.15, 0.4, 0.25, 0.3, 0.12, 0.28, 0.35, 0.18, -0.08, 0.26, 0.31
    ]
  },
  tech: {
    name: '科技成长股 (%)',
    desc: '中高收益伴随阶段性回撤，适合观察趋势与波动率',
    data: [
      2.4, -1.8, 3.2, 1.5, -2.6, 4.1, 0.8, -3.5, -1.2, 2.9, 3.8, -0.9,
      1.7, 4.5, -4.2, -2.1, 3.6, 2.2, -1.4, 2.8, 1.9, -3.1, 3.4, 2.5
    ]
  },
  crypto: {
    name: '加密高波动 (%)',
    desc: '大幅涨跌，直观对比夏普比率与索提诺比率（下行风险）',
    data: [
      8.5, -6.2, 12.4, -9.8, 4.2, 15.1, -11.3, -4.5, 9.7, 6.3, -14.2, 3.8,
      11.5, -7.6, 5.4, -12.8, 14.0, 2.1, -8.4, 10.2, 7.6, -9.1, 6.8, -5.3
    ]
  }
};

// 生成确定性的模拟股价序列（用于双均线策略回测与模型验证）
const generatePriceSeries = (len = 100) => {
  const prices = [100];
  for (let i = 1; i < len; i++) {
    const wave = Math.sin(i / 8) * 1.4 + Math.cos(i / 17) * 0.9;
    const trend = 0.22;
    const noise = ((Math.sin(i * 12.9898) * 43758.5453) % 1) * 1.6 - 0.8;
    const next = Math.max(60, +(prices[i - 1] + trend + wave + noise).toFixed(2));
    prices.push(next);
  }
  return prices;
};

const PRICE_SERIES = generatePriceSeries(100);

// ==========================================
// 2. localStorage 存储键名与初始种子数据
// ==========================================
const STORAGE_KEYS = {
  coTeachers: 'quanttutor_ai_co_teachers_v1',
  students: 'quanttutor_ai_official_students_v1',
  accessLogs: 'quanttutor_ai_access_logs_v1',
  emailBindings: 'quanttutor_ai_email_bindings_v1'
};

// 主管理员严格限定：用户名 Dora，邮箱 dopamixc@163.com
const MAIN_TEACHER = {
  username: 'Dora',
  email: 'dopamixc@163.com'
};

const SEED_STUDENTS = [
  {
    id: 'stu-seed-1',
    username: '林小宇',
    email: 'xiaoyu.student@qq.com',
    createdAt: new Date(Date.now() - 3600 * 1000 * 6).toISOString()
  }
];

const SEED_LOGS = [
  {
    id: 'log-seed-1',
    role: 'official_student',
    roleLabel: '正式学员',
    name: '林小宇',
    email: 'xiaoyu.student@qq.com',
    loginTime: new Date(Date.now() - 3600 * 1000 * 4).toISOString()
  },
  {
    id: 'log-seed-2',
    role: 'guest',
    roleLabel: '访客模式（已验邮箱）',
    name: '访客小王',
    email: 'guest.wang@163.com',
    loginTime: new Date(Date.now() - 3600 * 1000 * 1.5).toISOString()
  }
];

const SEED_BINDINGS = {
  'xiaoyu.student@qq.com': '林小宇',
  'guest.wang@163.com': '访客小王',
  'dopamixc@163.com': 'Dora'
};

const loadStorage = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
};

const saveStorage = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // 忽略存储配额或隐私模式异常
  }
};

// 生成 6 位数字邮箱验证码（纯前端演示模拟发信）
const generateSixDigitCode = () => {
  return String(Math.floor(100000 + Math.random() * 900000));
};

// 校验邮箱格式并拦截明显的测试/虚假占位域名
const isRealisticEmail = (email) => {
  const normalized = email.trim().toLowerCase();
  const basicRegex = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i;
  if (!basicRegex.test(normalized)) return false;

  const [, domain] = normalized.split('@');
  const blockedDomains = [
    'example.com',
    'example.org',
    'example.net',
    'test.com',
    'fake.com',
    'invalid.com',
    'localhost',
    '123.com',
    'abc.com',
    'aaa.com',
    'xxx.com'
  ];
  if (blockedDomains.includes(domain)) return false;
  if (domain.startsWith('test.') || domain.endsWith('.test') || domain.endsWith('.local')) {
    return false;
  }
  return true;
};

const formatDateTime = (iso) => {
  try {
    const d = new Date(iso);
    return d.toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  } catch {
    return iso;
  }
};

const isToday = (iso) => {
  try {
    const d = new Date(iso);
    const now = new Date();
    return (
      d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth() &&
      d.getDate() === now.getDate()
    );
  } catch {
    return false;
  }
};

// ==========================================
// 3. 轻量级 SVG 数据可视化组件
// ==========================================
const EquityDrawdownSVG = ({ equityCurve, drawdowns, darkMode }) => {
  if (!equityCurve || equityCurve.length < 2) return null;
  const w = 640;
  const h = 220;
  const pad = 36;
  const maxEq = Math.max(...equityCurve, 1);
  const minEq = Math.min(...equityCurve, 1);
  const eqRange = Math.max(maxEq - minEq, 0.05);
  const minDd = Math.min(...drawdowns, -0.05);

  const xScale = (i) => pad + (i / (equityCurve.length - 1)) * (w - pad * 2);
  const yEq = (v) => pad + (1 - (v - minEq) / eqRange) * (h * 0.58 - pad);
  const yDdBase = h * 0.68;
  const yDd = (v) => yDdBase + (v / minDd) * (h - yDdBase - 22);

  const eqPath = equityCurve
    .map((v, i) => `${i === 0 ? 'M' : 'L'}${xScale(i).toFixed(1)},${yEq(v).toFixed(1)}`)
    .join(' ');

  const ddPath =
    `M${xScale(0).toFixed(1)},${yDdBase} ` +
    drawdowns.map((v, i) => `L${xScale(i).toFixed(1)},${yDd(v).toFixed(1)}`).join(' ') +
    ` L${xScale(drawdowns.length - 1).toFixed(1)},${yDdBase} Z`;

  const gridColor = darkMode ? '#334155' : '#e2e8f0';
  const textColor = darkMode ? '#94a3b8' : '#64748b';

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto overflow-visible">
      <line x1={pad} y1={yDdBase} x2={w - pad} y2={yDdBase} stroke={gridColor} strokeDasharray="4 4" />
      <text x={pad} y={18} fill={textColor} fontSize="11">
        累计净值曲线（基准 = 1.00）
      </text>
      <text x={w - pad} y={18} textAnchor="end" fill="#6366f1" fontSize="11" fontWeight="600">
        当前净值 {equityCurve[equityCurve.length - 1].toFixed(3)}
      </text>
      <path d={eqPath} fill="none" stroke="#6366f1" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      {equityCurve.map((v, i) => (
        <circle key={i} cx={xScale(i)} cy={yEq(v)} r="2.5" fill="#6366f1" />
      ))}
      <text x={pad} y={yDdBase + 14} fill={textColor} fontSize="10">
        水下回撤区域（最大回撤 {(minDd * 100).toFixed(2)}%）
      </text>
      <path d={ddPath} fill="rgba(244, 63, 94, 0.25)" stroke="#f43f5e" strokeWidth="1.5" />
    </svg>
  );
};

const HistogramSVG = ({ returns, darkMode }) => {
  if (!returns || returns.length === 0) return null;
  const min = Math.min(...returns);
  const max = Math.max(...returns);
  const binsCount = 8;
  const step = Math.max((max - min) / binsCount, 0.001);
  const bins = Array.from({ length: binsCount }, (_, i) => ({
    label: `${((min + i * step) * 100).toFixed(1)}%`,
    count: 0,
    mid: min + (i + 0.5) * step
  }));

  returns.forEach((r) => {
    const idx = Math.min(binsCount - 1, Math.max(0, Math.floor((r - min) / step)));
    bins[idx].count += 1;
  });

  const maxCount = Math.max(...bins.map((b) => b.count), 1);
  const w = 640;
  const h = 190;
  const padX = 36;
  const padY = 26;
  const barW = (w - padX * 2) / binsCount - 6;
  const textColor = darkMode ? '#94a3b8' : '#64748b';

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto">
      {bins.map((b, i) => {
        const bh = (b.count / maxCount) * (h - padY * 2);
        const x = padX + i * ((w - padX * 2) / binsCount) + 3;
        const y = h - padY - bh;
        const isNeg = b.mid < 0;
        return (
          <g key={i}>
            <rect
              x={x}
              y={y}
              width={Math.max(barW, 4)}
              height={Math.max(bh, 2)}
              rx="4"
              fill={isNeg ? '#f43f5e' : '#10b981'}
              opacity="0.88"
            />
            <text x={x + barW / 2} y={y - 5} textAnchor="middle" fill={textColor} fontSize="10">
              {b.count}
            </text>
            <text x={x + barW / 2} y={h - 8} textAnchor="middle" fill={textColor} fontSize="9">
              {b.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
};

const StrategySVG = ({ data, step, darkMode }) => {
  const visible = data.slice(0, step);
  if (visible.length < 2) return null;
  const w = 720;
  const h = 280;
  const pad = 38;
  const allVals = visible.flatMap((d) => [d.price, d.fast, d.slow].filter((v) => v != null));
  const minV = Math.min(...allVals) * 0.985;
  const maxV = Math.max(...allVals) * 1.015;
  const range = Math.max(maxV - minV, 1);

  const xScale = (i) => pad + (i / Math.max(data.length - 1, 1)) * (w - pad * 2);
  const yScale = (v) => pad + (1 - (v - minV) / range) * (h - pad * 2);

  const makePath = (key) => {
    let started = false;
    return visible
      .map((d, i) => {
        if (d[key] == null) return '';
        const cmd = started ? 'L' : 'M';
        started = true;
        return `${cmd}${xScale(i).toFixed(1)},${yScale(d[key]).toFixed(1)}`;
      })
      .join(' ');
  };

  const gridColor = darkMode ? '#334155' : '#e2e8f0';
  const textColor = darkMode ? '#94a3b8' : '#64748b';

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto">
      {[0, 0.25, 0.5, 0.75, 1].map((t, i) => {
        const y = pad + t * (h - pad * 2);
        const val = maxV - t * range;
        return (
          <g key={i}>
            <line x1={pad} y1={y} x2={w - pad} y2={y} stroke={gridColor} strokeDasharray="3 3" />
            <text x={pad - 6} y={y + 4} textAnchor="end" fill={textColor} fontSize="10">
              {val.toFixed(0)}
            </text>
          </g>
        );
      })}
      <path d={makePath('price')} fill="none" stroke={darkMode ? '#e2e8f0' : '#334155'} strokeWidth="1.8" />
      <path d={makePath('fast')} fill="none" stroke="#6366f1" strokeWidth="2.2" />
      <path d={makePath('slow')} fill="none" stroke="#f59e0b" strokeWidth="2.2" strokeDasharray="5 3" />

      {visible.map((d, i) => {
        if (!d.signal) return null;
        const cx = xScale(i);
        const cy = yScale(d.price);
        if (d.signal === 'buy') {
          return (
            <g key={`sig-${i}`}>
              <circle cx={cx} cy={cy} r="5.5" fill="#10b981" stroke="#fff" strokeWidth="1.5" />
              <text x={cx} y={cy - 10} textAnchor="middle" fill="#10b981" fontSize="10" fontWeight="700">
                金叉买
              </text>
            </g>
          );
        }
        return (
          <g key={`sig-${i}`}>
            <circle cx={cx} cy={cy} r="5.5" fill="#f43f5e" stroke="#fff" strokeWidth="1.5" />
            <text x={cx} y={cy + 16} textAnchor="middle" fill="#f43f5e" fontSize="10" fontWeight="700">
              死叉卖
            </text>
          </g>
        );
      })}
    </svg>
  );
};

const ValidationSVG = ({ chartData, splitIndex, darkMode }) => {
  if (!chartData || chartData.length < 2) return null;
  const w = 720;
  const h = 270;
  const pad = 38;
  const allVals = chartData.flatMap((d) => [d.actual, d.pred, d.upper, d.lower].filter((v) => v != null));
  const minV = Math.min(...allVals) * 0.98;
  const maxV = Math.max(...allVals) * 1.02;
  const range = Math.max(maxV - minV, 1);

  const xScale = (i) => pad + (i / (chartData.length - 1)) * (w - pad * 2);
  const yScale = (v) => pad + (1 - (v - minV) / range) * (h - pad * 2);

  const actualPath = chartData
    .map((d, i) => `${i === 0 ? 'M' : 'L'}${xScale(i).toFixed(1)},${yScale(d.actual).toFixed(1)}`)
    .join(' ');

  const predPoints = chartData.map((d, i) => ({ ...d, i })).filter((d) => d.pred != null);
  const predPath = predPoints
    .map((d, idx) => `${idx === 0 ? 'M' : 'L'}${xScale(d.i).toFixed(1)},${yScale(d.pred).toFixed(1)}`)
    .join(' ');

  const testPoints = predPoints.filter((d) => d.upper != null && d.lower != null);
  const bandPath =
    testPoints.length > 0
      ? `M${testPoints.map((d) => `${xScale(d.i).toFixed(1)},${yScale(d.upper).toFixed(1)}`).join(' L')} ` +
        `L${[...testPoints]
          .reverse()
          .map((d) => `${xScale(d.i).toFixed(1)},${yScale(d.lower).toFixed(1)}`)
          .join(' L')} Z`
      : '';

  const splitX = xScale(splitIndex);
  const gridColor = darkMode ? '#334155' : '#e2e8f0';
  const textColor = darkMode ? '#94a3b8' : '#64748b';

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto">
      <rect
        x={splitX}
        y={pad}
        width={Math.max(0, w - pad - splitX)}
        height={h - pad * 2}
        fill={darkMode ? 'rgba(99,102,241,0.08)' : 'rgba(99,102,241,0.05)'}
      />
      <line x1={splitX} y1={pad} x2={splitX} y2={h - pad} stroke="#6366f1" strokeWidth="1.5" strokeDasharray="5 4" />
      <text x={splitX - 6} y={pad + 14} textAnchor="end" fill={textColor} fontSize="10">
        训练集
      </text>
      <text x={splitX + 6} y={pad + 14} fill="#6366f1" fontSize="10" fontWeight="600">
        测试集（样本外）
      </text>

      {[0, 0.5, 1].map((t, i) => {
        const y = pad + t * (h - pad * 2);
        return <line key={i} x1={pad} y1={y} x2={w - pad} y2={y} stroke={gridColor} strokeDasharray="3 3" />;
      })}
      {bandPath && <path d={bandPath} fill="rgba(245, 158, 11, 0.22)" stroke="none" />}
      <path d={actualPath} fill="none" stroke={darkMode ? '#e2e8f0' : '#0f172a'} strokeWidth="2" />
      <path d={predPath} fill="none" stroke="#f59e0b" strokeWidth="2.2" strokeDasharray="6 3" />
    </svg>
  );
};

// ==========================================
// 4. 主应用组件 QuantTutor-AI
// ==========================================
export default function App() {
  const [darkMode, setDarkMode] = useState(true);

  // 账号与角色 localStorage 持久化状态
  const [coTeachers, setCoTeachers] = useState(() => loadStorage(STORAGE_KEYS.coTeachers, []));
  const [officialStudents, setOfficialStudents] = useState(() => loadStorage(STORAGE_KEYS.students, SEED_STUDENTS));
  const [accessLogs, setAccessLogs] = useState(() => loadStorage(STORAGE_KEYS.accessLogs, SEED_LOGS));
  const [emailBindings, setEmailBindings] = useState(() => loadStorage(STORAGE_KEYS.emailBindings, SEED_BINDINGS));

  useEffect(() => saveStorage(STORAGE_KEYS.coTeachers, coTeachers), [coTeachers]);
  useEffect(() => saveStorage(STORAGE_KEYS.students, officialStudents), [officialStudents]);
  useEffect(() => saveStorage(STORAGE_KEYS.accessLogs, accessLogs), [accessLogs]);
  useEffect(() => saveStorage(STORAGE_KEYS.emailBindings, emailBindings), [emailBindings]);

  // 登录与当前会话状态
  const [loginTab, setLoginTab] = useState('student_guest'); // 'student_guest' | 'teacher'
  const [usernameInput, setUsernameInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginInfo, setLoginInfo] = useState('');

  // 访客模式 6 位邮箱验证码状态（浏览器本地模拟收件箱 + 倒计时）
  const [guestVerification, setGuestVerification] = useState(null);
  const [codeInput, setCodeInput] = useState('');
  const [nowTick, setNowTick] = useState(() => Date.now());

  useEffect(() => {
    if (!guestVerification) return;
    const timer = setInterval(() => {
      setNowTick(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, [guestVerification]);

  // currentUser: null | { role: 'teacher' | 'official_student' | 'guest', name: string, email: string, isMainTeacher?: boolean }
  const [currentUser, setCurrentUser] = useState(null);
  const [viewMode, setViewMode] = useState('hub'); // 'hub' | 'workspace' | 'teacher_admin'
  const [activeTab, setActiveTab] = useState('metrics'); // 'metrics' | 'strategy' | 'model' | 'ai'
  const [drawerOpen, setDrawerOpen] = useState(false);

  // 教师端管理表单状态
  const [newStuName, setNewStuName] = useState('');
  const [newStuEmail, setNewStuEmail] = useState('');
  const [stuMsg, setStuMsg] = useState({ type: '', text: '' });

  const [newTeacherName, setNewTeacherName] = useState('');
  const [newTeacherEmail, setNewTeacherEmail] = useState('');
  const [teacherMsg, setTeacherMsg] = useState({ type: '', text: '' });

  const [logSearch, setLogSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all'); // 'all' | 'official_student' | 'guest'

  // ==========================================
  // 1. 入口登录界面（学员/访客入口 & 教师端入口）
  // ==========================================
  if (!currentUser) {
    return (
      <div className={`min-h-screen flex flex-col justify-between transition-colors ${bgMain}`}>
        <div className="max-w-5xl w-full mx-auto px-4 sm:px-6 pt-5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white">
              <TrendingUp className="w-4 h-4" />
            </div>
            <span className="font-bold text-base tracking-tight">QuantTutor-AI</span>
          </div>

          <button
            type="button"
            onClick={() => setDarkMode(!darkMode)}
            aria-label="切换深浅色主题"
            className={`p-2 rounded-lg border ${
              darkMode ? 'border-slate-700 bg-slate-800 text-amber-400' : 'border-slate-200 bg-white text-slate-600'
            }`}
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>

        <div className="flex-1 flex items-center justify-center px-4 py-8">
          <div className={`w-full max-w-md rounded-2xl border p-6 ${cardCls}`}>
            <div className={`grid grid-cols-2 p-1 rounded-xl mb-5 ${darkMode ? 'bg-slate-800' : 'bg-slate-100'}`}>
              <button
                type="button"
                onClick={() => {
                  setLoginTab('student_guest');
                  setLoginError('');
                }}
                className={`py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors ${
                  loginTab === 'student_guest' ? 'bg-indigo-600 text-white' : subText
                }`}
              >
                学员 / 访客
              </button>
              <button
                type="button"
                onClick={() => {
                  setLoginTab('teacher');
                  setLoginError('');
                }}
                className={`py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors ${
                  loginTab === 'teacher' ? 'bg-indigo-600 text-white' : subText
                }`}
              >
                教师端
              </button>
            </div>

            {loginTab === 'student_guest' ? (
              <div>
                <h1 className="text-xl font-bold tracking-tight">登录 QuantTutor-AI</h1>
                <p className={`text-xs mt-1 ${subText}`}>
                  已由老师创建账号则以正式学员进入；自行填写进入为访客模式（同一邮箱不能绑定多个不同姓名）。
                </p>

                <form onSubmit={handleStudentOrGuestLogin} className="mt-4 space-y-3.5">
                  <div>
                    <label className="block text-xs font-medium mb-1">用户名 / 姓名</label>
                    <input
                      type="text"
                      value={usernameInput}
                      onChange={(e) => setUsernameInput(e.target.value)}
                      placeholder="请输入用户名或姓名"
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputCls}`}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">邮箱</label>
                    <input
                      type="email"
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      placeholder="请输入邮箱"
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputCls}`}
                    />
                  </div>

                  {loginError && (
                    <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{loginError}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <span>登录</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              </div>
            ) : (
              <div>
                <h1 className="text-xl font-bold tracking-tight">教师端登录</h1>
                <form onSubmit={handleTeacherLogin} className="mt-4 space-y-3.5">
                  <div>
                    <label className="block text-xs font-medium mb-1">教师用户名</label>
                    <input
                      type="text"
                      value={usernameInput}
                      onChange={(e) => setUsernameInput(e.target.value)}
                      placeholder="请输入教师用户名"
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputCls}`}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">教师邮箱</label>
                    <input
                      type="email"
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      placeholder="请输入教师邮箱"
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputCls}`}
                    />
                  </div>

                  {loginError && (
                    <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{loginError}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <span>登录教师端</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>

        <footer className={`py-3 text-center text-xs ${subText}`}>
          QuantTutor-AI
        </footer>
      </div>
    );
  }

  // ==========================================
  // 2. 已登录主界面（教师端 / 正式学员 / 访客）
  // ==========================================
  const [selectedPreset, setSelectedPreset] = useState('tech');
  const [rawReturnsInput, setRawReturnsInput] = useState(RETURN_PRESETS.tech.data.join(', '));
  const [period, setPeriod] = useState('monthly'); // 'daily' | 'monthly'
  const [rfRate, setRfRate] = useState(2.5);
  const [expandedMetric, setExpandedMetric] = useState('sharpe');

  const metrics = useMemo(() => {
    const nums = rawReturnsInput
      .split(/[\s,，;；\n]+/)
      .map((s) => parseFloat(s))
      .filter((n) => !Number.isNaN(n))
      .map((n) => n / 100);

    if (nums.length < 2) return null;
    const annFactor = period === 'daily' ? 252 : 12;
    const n = nums.length;
    const mean = nums.reduce((a, b) => a + b, 0) / n;
    const variance = nums.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / (n - 1);
    const std = Math.sqrt(variance);

    const annReturn = mean * annFactor;
    const annVol = std * Math.sqrt(annFactor);
    const rf = rfRate / 100;
    const sharpe = annVol > 0 ? (annReturn - rf) / annVol : 0;

    const equityCurve = [1];
    nums.forEach((r) => equityCurve.push(equityCurve[equityCurve.length - 1] * (1 + r)));

    let peak = equityCurve[0];
    const drawdowns = equityCurve.map((v) => {
      if (v > peak) peak = v;
      return (v - peak) / peak;
    });
    const maxDrawdown = Math.min(...drawdowns);

    const downside = nums.filter((r) => r < 0);
    const downVar = downside.length > 0 ? downside.reduce((a, b) => a + b * b, 0) / n : 0;
    const downVol = Math.sqrt(downVar) * Math.sqrt(annFactor);
    const sortino = downVol > 0 ? (annReturn - rf) / downVol : 0;

    return {
      nums,
      n,
      mean,
      std,
      annFactor,
      annReturn,
      annVol,
      sharpe,
      maxDrawdown,
      sortino,
      downVol,
      equityCurve,
      drawdowns
    };
  }, [rawReturnsInput, period, rfRate]);

  // ==========================================
  // 模块 2：双均线动量策略动态回测 State
  // ==========================================
  const [fastMA, setFastMA] = useState(5);
  const [slowMA, setSlowMA] = useState(15);
  const [simStep, setSimStep] = useState(65);
  const [isPlaying, setIsPlaying] = useState(false);

  const strategyData = useMemo(() => {
    const f = Math.min(fastMA, slowMA - 1);
    const s = Math.max(slowMA, f + 1);
    const rows = [];
    let holding = false;
    let entryPrice = 0;
    const trades = [];

    for (let i = 0; i < PRICE_SERIES.length; i++) {
      const price = PRICE_SERIES[i];
      const fast =
        i >= f - 1
          ? PRICE_SERIES.slice(i - f + 1, i + 1).reduce((a, b) => a + b, 0) / f
          : null;
      const slow =
        i >= s - 1
          ? PRICE_SERIES.slice(i - s + 1, i + 1).reduce((a, b) => a + b, 0) / s
          : null;

      let signal = null;
      if (i > 0 && fast != null && slow != null && rows[i - 1].fast != null && rows[i - 1].slow != null) {
        const prevDiff = rows[i - 1].fast - rows[i - 1].slow;
        const currDiff = fast - slow;
        if (prevDiff <= 0 && currDiff > 0 && !holding) {
          signal = 'buy';
          holding = true;
          entryPrice = price;
          trades.push({ day: i + 1, type: '金叉买入', price, pnl: null });
        } else if (prevDiff >= 0 && currDiff < 0 && holding) {
          signal = 'sell';
          holding = false;
          const pnl = ((price - entryPrice) / entryPrice) * 100;
          trades.push({ day: i + 1, type: '死叉卖出', price, pnl });
        }
      }
      rows.push({ day: i + 1, price, fast, slow, signal });
    }
    return { rows, trades };
  }, [fastMA, slowMA]);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = setInterval(() => {
      setSimStep((prev) => {
        if (prev >= PRICE_SERIES.length) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 180);
    return () => clearInterval(timer);
  }, [isPlaying]);

  const visibleTrades = useMemo(
    () => strategyData.trades.filter((t) => t.day <= simStep),
    [strategyData.trades, simStep]
  );

  // ==========================================
  // 模块 3：模型验证与误差分析 State
  // ==========================================
  const [trainRatio, setTrainRatio] = useState(75);
  const [modelType, setModelType] = useState('linear'); // 'linear' | 'ma5'

  const validation = useMemo(() => {
    const splitIdx = Math.floor((trainRatio / 100) * PRICE_SERIES.length);
    const train = PRICE_SERIES.slice(0, splitIdx);

    const n = Math.max(train.length, 2);
    const sumX = (n * (n - 1)) / 2;
    const sumY = train.reduce((a, b) => a + b, 0);
    const sumXY = train.reduce((acc, y, x) => acc + x * y, 0);
    const sumX2 = train.reduce((acc, _, x) => acc + x * x, 0);
    const slope = (n * sumXY - sumX * sumY) / Math.max(n * sumX2 - sumX * sumX, 1e-6);
    const intercept = (sumY - slope * sumX) / n;

    const trainRes = train.map((y, x) => y - (slope * x + intercept));
    const resStd = Math.sqrt(trainRes.reduce((a, b) => a + b * b, 0) / Math.max(n - 2, 1));
    const lastMA5 = train.slice(-5).reduce((a, b) => a + b, 0) / Math.max(Math.min(5, train.length), 1);

    const chartData = PRICE_SERIES.map((actual, i) => {
      if (i < splitIdx) {
        const fit = modelType === 'linear' ? slope * i + intercept : actual;
        return { day: i + 1, actual, pred: fit, upper: null, lower: null, error: null };
      }
      const stepAhead = i - splitIdx + 1;
      const pred = modelType === 'linear' ? slope * i + intercept : lastMA5;
      const ci = 1.96 * Math.max(resStd, 0.5) * (1 + stepAhead * 0.03);
      return {
        day: i + 1,
        actual,
        pred,
        upper: pred + ci,
        lower: pred - ci,
        error: actual - pred
      };
    });

    const testPoints = chartData.slice(splitIdx);
    const mae = testPoints.reduce((a, d) => a + Math.abs(d.error), 0) / Math.max(testPoints.length, 1);
    const rmse = Math.sqrt(
      testPoints.reduce((a, d) => a + d.error * d.error, 0) / Math.max(testPoints.length, 1)
    );
    const mape =
      (testPoints.reduce((a, d) => a + Math.abs(d.error / Math.max(d.actual, 1e-6)), 0) /
        Math.max(testPoints.length, 1)) *
      100;

    return { splitIdx, chartData, testPoints, mae, rmse, mape };
  }, [trainRatio, modelType]);

  // ==========================================
  // 模块 4：AI 量化学习助手
  // ==========================================
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: '你好！我是 QuantTutor-AI 学习助手。我已经同步读取了当前页面的量化指标、双均线参数与测试集误差。你可以问我指标含义，或让我出一道随堂测验！'
    }
  ]);
  const [chatInput, setChatInput] = useState('');
  const [aiLoading, setAiLoading] = useState(false);

  const pageContext = useMemo(() => {
    const mStr = metrics
      ? `年化收益=${(metrics.annReturn * 100).toFixed(2)}%, 年化波动率=${(metrics.annVol * 100).toFixed(2)}%, 夏普比率=${metrics.sharpe.toFixed(2)}, 最大回撤=${(metrics.maxDrawdown * 100).toFixed(2)}%, 索提诺比率=${metrics.sortino.toFixed(2)}, 无风险利率=${rfRate}%`
      : '暂无有效收益率序列';
    const sStr = `双均线：快线MA=${fastMA}, 慢线MA=${slowMA}, 步数=${simStep}/100, 已触发交易=${visibleTrades.length}笔`;
    const vStr = `模型验证：模型=${modelType === 'linear' ? '线性趋势外推' : '5日均值基准'}, 训练集占比=${trainRatio}%, MAE=${validation.mae.toFixed(2)}, RMSE=${validation.rmse.toFixed(2)}, MAPE=${validation.mape.toFixed(2)}%`;
    return `【量化指标】${mStr}\n【策略回测】${sStr}\n【模型验证】${vStr}`;
  }, [metrics, rfRate, fastMA, slowMA, simStep, visibleTrades.length, modelType, trainRatio, validation]);

  const sendToAI = async (customPrompt) => {
    const query = (customPrompt ?? chatInput).trim();
    if (!query || aiLoading) return;
    setChatInput('');
    setMessages((prev) => [...prev, { role: 'user', text: query }]);
    setAiLoading(true);

    const apiKey = '';
    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${apiKey}`;
    const systemPrompt = `你是 QuantTutor-AI 量化金融学习助教，擅长向青少年与初学者用清晰中文讲解指标、策略与模型误差，并出随堂测验。\n\n当前页面实时状态：\n${pageContext}`;

    try {
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: query }] }],
          systemInstruction: { parts: [{ text: systemPrompt }] }
        })
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const result = await response.json();
      const text =
        result?.candidates?.[0]?.content?.parts?.[0]?.text ||
        '抱歉，当前未收到有效回复，请稍后再试。';
      setMessages((prev) => [...prev, { role: 'assistant', text }]);
    } catch {
      const fallback =
        `（本地离线兜底解析 · 已读取当前页面数据）\n\n` +
        `• **量化指标**：当前夏普比率为 **${metrics ? metrics.sharpe.toFixed(2) : 'N/A'}**，最大回撤为 **${metrics ? (metrics.maxDrawdown * 100).toFixed(2) + '%' : 'N/A'}**。\n` +
        `• **双均线策略**：快线 **MA${fastMA}** / 慢线 **MA${slowMA}**，当前已触发 **${visibleTrades.length}** 笔买卖信号。\n` +
        `• **模型验证**：训练集占比 **${trainRatio}%**，测试集 **RMSE = ${validation.rmse.toFixed(2)}**。\n\n` +
        `💡 **随堂小测验**：如果快线上穿慢线且处于上升趋势，通常对应哪种交易信号？（A. 金叉买入  B. 死叉卖出）`;
      setMessages((prev) => [...prev, { role: 'assistant', text: fallback }]);
    } finally {
      setAiLoading(false);
    }
  };

  // ==========================================
  // 5. 角色权限、访客验证码与档案绑定逻辑
  // ==========================================
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  const recordAccessLog = (role, roleLabel, name, email) => {
    const entry = {
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      role,
      roleLabel,
      name,
      email,
      loginTime: new Date().toISOString()
    };
    setAccessLogs((prev) => [entry, ...prev]);
  };

  const handleTeacherLogin = (e) => {
    e.preventDefault();
    const u = usernameInput.trim();
    const em = emailInput.trim().toLowerCase();

    if (!u || !em) {
      setLoginError('请输入教师用户名与邮箱。');
      return;
    }

    // 严格限制主管理员为 Dora + dopamixc@163.com，同时支持主管理员添加的协管教师
    const isMain = u === MAIN_TEACHER.username && em === MAIN_TEACHER.email.toLowerCase();
    const matchedCoTeacher = coTeachers.find(
      (t) => t.username.toLowerCase() === u.toLowerCase() && t.email.toLowerCase() === em
    );

    if (!isMain && !matchedCoTeacher) {
      setLoginError(
        '用户名或邮箱不正确，或该教师账号尚未获得登录权限。'
      );
      return;
    }

    const displayName = isMain ? MAIN_TEACHER.username : matchedCoTeacher.username;
    setLoginError('');
    setLoginInfo('');
    setGuestVerification(null);
    setCodeInput('');
    setCurrentUser({
      role: 'teacher',
      name: displayName,
      email: em,
      isMainTeacher: isMain
    });
    setViewMode('teacher_admin');
  };

  // 发送 / 重新发送访客 6 位验证码（纯前端浏览器本地模拟收件箱，5 分钟有效）
  const handleSendGuestCode = (name, email) => {
    const code = generateSixDigitCode();
    const sentAt = Date.now();
    const expiresAt = sentAt + 5 * 60 * 1000;
    setNowTick(sentAt);
    setGuestVerification({
      name,
      email,
      code,
      sentAt,
      expiresAt
    });
    setCodeInput('');
    setLoginError('');
  };

  const handleStudentOrGuestLogin = (e) => {
    e.preventDefault();
    const name = usernameInput.trim();
    const email = emailInput.trim().toLowerCase();

    if (!name) {
      setLoginError('请输入用户名 / 姓名。');
      return;
    }
    if (!email || !isRealisticEmail(email)) {
      setLoginError(
        '请输入真实可用的邮箱地址（支持常规邮箱格式，不支持无效格式或 example.com / test.com 等测试占位邮箱）。'
      );
      return;
    }

    // 校验“一邮箱一姓名”绑定规则
    const boundName = emailBindings[email];
    if (boundName && boundName.toLowerCase() !== name.toLowerCase()) {
      setLoginError(
        `该邮箱（${email}）已绑定姓名「${boundName}」，一个邮箱不能绑定多个不同姓名。请使用原绑定姓名或更换其他邮箱。`
      );
      return;
    }

    // 检查是否由教师端预先创建为正式学员（用户名 + 邮箱完全匹配）
    const matchedOfficial = officialStudents.find(
      (s) => s.email.toLowerCase() === email && s.username.toLowerCase() === name.toLowerCase()
    );

    setLoginError('');
    if (matchedOfficial) {
      if (!boundName) {
        setEmailBindings((prev) => ({ ...prev, [email]: name }));
      }
      setGuestVerification(null);
      setCodeInput('');
      recordAccessLog('official_student', '正式学员', matchedOfficial.username, email);
      setLoginInfo('');
      setCurrentUser({
        role: 'official_student',
        name: matchedOfficial.username,
        email
      });
      setViewMode('hub');
      return;
    }

    // 未在正式学员名单中 -> 访客模式，需先获取并输入正确的 6 位验证码完成邮箱绑定
    if (
      !guestVerification ||
      guestVerification.email !== email ||
      guestVerification.name.toLowerCase() !== name.toLowerCase()
    ) {
      handleSendGuestCode(name, email);
      setLoginInfo(
        '当前为访客模式：已在浏览器本地生成 6 位验证码（纯前端演示模拟，无真实外部邮件服务器与跨设备同步）。请在下方“模拟收件箱”查看验证码并输入完成绑定。'
      );
      return;
    }

    const remainingSec = Math.max(0, Math.floor((guestVerification.expiresAt - Date.now()) / 1000));
    if (remainingSec <= 0) {
      setLoginError('当前 6 位验证码已过期，请点击“换一个码 / 重发”获取新的验证码。');
      return;
    }

    if (codeInput.trim() !== guestVerification.code) {
      setLoginError('6 位验证码不正确，请核对下方模拟收件箱中的验证码后重新输入。');
      return;
    }

    setEmailBindings((prev) => ({ ...prev, [email]: name }));
    setGuestVerification(null);
    setCodeInput('');
    recordAccessLog('guest', '访客模式（已验邮箱）', name, email);
    setLoginInfo(
      `访客邮箱 ${email} 已通过 6 位验证码校验并绑定姓名「${name}」，访问记录已写入本地演示列表供教师端查看。`
    );
    setCurrentUser({
      role: 'guest',
      name,
      email
    });
    setViewMode('hub');
  };

  // 教师端：创建正式学生账号（用户名 + 邮箱）
  const handleCreateOfficialStudent = (e) => {
    e.preventDefault();
    const name = newStuName.trim();
    const email = newStuEmail.trim().toLowerCase();

    if (!name || !email || !emailRegex.test(email)) {
      setStuMsg({ type: 'error', text: '请填写完整的学生用户名和有效邮箱。' });
      return;
    }

    const boundName = emailBindings[email];
    if (boundName && boundName.toLowerCase() !== name.toLowerCase()) {
      setStuMsg({
        type: 'error',
        text: `邮箱 ${email} 已绑定姓名「${boundName}」，一个邮箱不能绑定多个不同姓名。`
      });
      return;
    }

    const exists = officialStudents.some((s) => s.email.toLowerCase() === email);
    if (exists) {
      setStuMsg({ type: 'error', text: `该邮箱（${email}）已在正式学生名单中。` });
      return;
    }

    setOfficialStudents((prev) => [
      { id: `stu-${Date.now()}`, username: name, email, createdAt: new Date().toISOString() },
      ...prev
    ]);
    setEmailBindings((prev) => ({ ...prev, [email]: name }));
    setNewStuName('');
    setNewStuEmail('');
    setStuMsg({ type: 'success', text: `已创建正式学生账号：${name}（${email}）` });
  };

  // 教师端（仅主管理员 Dora）：添加其他管理员/老师
  const handleAddCoTeacher = (e) => {
    e.preventDefault();
    if (!currentUser?.isMainTeacher) {
      setTeacherMsg({ type: 'error', text: '仅主管理员 Dora 可添加其他老师/管理员。' });
      return;
    }
    const name = newTeacherName.trim();
    const email = newTeacherEmail.trim().toLowerCase();

    if (!name || !email || !emailRegex.test(email)) {
      setTeacherMsg({ type: 'error', text: '请填写教师用户名与有效邮箱。' });
      return;
    }
    if (email === MAIN_TEACHER.email.toLowerCase()) {
      setTeacherMsg({ type: 'error', text: '该邮箱已为主管理员邮箱。' });
      return;
    }
    if (coTeachers.some((t) => t.email.toLowerCase() === email)) {
      setTeacherMsg({ type: 'error', text: '该教师邮箱已添加。' });
      return;
    }

    setCoTeachers((prev) => [
      ...prev,
      { id: `tch-${Date.now()}`, username: name, email, addedAt: new Date().toISOString() }
    ]);
    setEmailBindings((prev) => ({ ...prev, [email]: name }));
    setNewTeacherName('');
    setNewTeacherEmail('');
    setTeacherMsg({ type: 'success', text: `已添加教师/管理员：${name}（${email}）` });
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setViewMode('hub');
    setDrawerOpen(false);
    setUsernameInput('');
    setEmailInput('');
    setLoginError('');
    setGuestVerification(null);
    setCodeInput('');
  };

  const filteredLogs = useMemo(() => {
    const q = logSearch.trim().toLowerCase();
    return accessLogs.filter((item) => {
      const matchRole = roleFilter === 'all' || item.role === roleFilter;
      const matchQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.email.toLowerCase().includes(q) ||
        item.roleLabel.toLowerCase().includes(q);
      return matchRole && matchQuery;
    });
  }, [accessLogs, logSearch, roleFilter]);

  const officialCount = accessLogs.filter((l) => l.role === 'official_student').length;
  const guestCount = accessLogs.filter((l) => l.role === 'guest').length;
  const todayCount = accessLogs.filter((l) => isToday(l.loginTime)).length;

  // 样式工具类
  const bgMain = darkMode ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900';
  const cardCls = darkMode
    ? 'bg-slate-900/90 border-slate-800 shadow-lg shadow-black/25'
    : 'bg-white border-slate-200/90 shadow-sm';
  const subText = darkMode ? 'text-slate-400' : 'text-slate-500';
  const inputCls = darkMode
    ? 'bg-slate-800 border-slate-700 text-slate-100 focus:border-indigo-500'
    : 'bg-slate-50 border-slate-200 text-slate-900 focus:border-indigo-500';

  const navItems = [
    {
      id: 'metrics',
      num: '01',
      label: '量化指标计算器',
      tag: '风险与收益测算',
      desc: '输入或选择资产收益率序列，计算年化收益、波动率、夏普比率、最大回撤与索提诺比率，附公式拆解与 SVG 图表。',
      icon: Calculator,
      accent: 'from-indigo-500 to-blue-600'
    },
    {
      id: 'strategy',
      num: '02',
      label: '策略原理与动态回测',
      tag: '双均线动量策略',
      desc: '调节快/慢均线窗口，支持播放/暂停/单步/重置动画，展示价格、双均线与金叉死叉信号及交易记录。',
      icon: TrendingUp,
      accent: 'from-emerald-500 to-teal-600'
    },
    {
      id: 'model',
      num: '03',
      label: '模型验证与误差分析',
      tag: '样本外预测评估',
      desc: '拖动训练集/测试集划分比例，展示趋势/均线拟合与 95% 置信区间预测带，计算 MAE/RMSE/MAPE 与残差误差。',
      icon: Activity,
      accent: 'from-amber-500 to-orange-600'
    },
    {
      id: 'ai',
      num: '04',
      label: 'AI 量化学习助手',
      tag: '上下文答疑与测验',
      desc: '实时读取当前页面的指标计算、策略参数与测试集误差，支持答疑与随堂测验（无 API Key 时自动本地兜底）。',
      icon: Bot,
      accent: 'from-violet-500 to-purple-600'
    }
  ];

  // AI 助手聊天面板（复用全屏标签与右侧抽屉）
  const renderAIChatPanel = () => (
    <div className="flex flex-col h-full">
      <div
        className={`px-4 py-3 border-b flex items-center justify-between ${
          darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-slate-50'
        }`}
      >
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center text-white">
            <Bot className="w-4 h-4" />
          </div>
          <div>
            <div className="text-sm font-bold leading-tight">QuantTutor-AI 助教</div>
            <div className={`text-[11px] ${subText}`}>自动同步当前页面指标、策略与误差数据</div>
          </div>
        </div>
        {drawerOpen && (
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            className={`p-1.5 rounded-lg ${darkMode ? 'hover:bg-slate-800' : 'hover:bg-slate-200'}`}
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <div
        className={`px-4 py-2 text-[11px] border-b font-mono overflow-x-auto whitespace-nowrap ${
          darkMode
            ? 'bg-slate-950/60 border-slate-800 text-indigo-300'
            : 'bg-indigo-50/70 border-indigo-100 text-indigo-700'
        }`}
      >
        上下文：夏普 {metrics ? metrics.sharpe.toFixed(2) : '--'} · MA{fastMA}/{slowMA} · RMSE {validation.rmse.toFixed(2)}
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.map((m, idx) => (
          <div key={idx} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                m.role === 'user'
                  ? 'bg-indigo-600 text-white rounded-br-sm'
                  : darkMode
                  ? 'bg-slate-800 text-slate-100 rounded-bl-sm'
                  : 'bg-slate-100 text-slate-800 rounded-bl-sm'
              }`}
            >
              {m.text}
            </div>
          </div>
        ))}
        {aiLoading && (
          <div className={`text-xs flex items-center gap-2 ${subText}`}>
            <Sparkles className="w-3.5 h-3.5 animate-pulse text-indigo-500" />
            正在结合当前页面数据生成解答...
          </div>
        )}
      </div>

      <div className={`p-3 border-t space-y-2 ${darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white'}`}>
        <div className="flex flex-wrap gap-1.5">
          {[
            '解读当前夏普与索提诺比率',
            '根据当前双均线参数出1道单选题',
            '分析当前测试集 RMSE 与预测误差'
          ].map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => sendToAI(q)}
              className={`text-[11px] px-2.5 py-1 rounded-full border transition-colors ${
                darkMode
                  ? 'border-slate-700 bg-slate-800 hover:border-indigo-500 text-slate-300'
                  : 'border-slate-200 bg-slate-50 hover:border-indigo-400 text-slate-600'
              }`}
            >
              {q}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && sendToAI()}
            placeholder="输入问题或让 AI 助教出题..."
            className={`flex-1 px-3.5 py-2 rounded-xl border text-sm outline-none ${inputCls}`}
          />
          <button
            type="button"
            onClick={() => sendToAI()}
            disabled={aiLoading}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-medium flex items-center gap-1.5"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  // ==========================================
  // 未登录入口界面（学员/访客登录 & 教师端登录）
  // ==========================================
  if (!currentUser) {
    const remainingSec = guestVerification
      ? Math.max(0, Math.floor((guestVerification.expiresAt - nowTick) / 1000))
      : 0;

    return (
      <div className={`min-h-screen flex flex-col justify-between transition-colors ${bgMain}`}>
        <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 pt-6 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-lg shadow-indigo-500/25">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <div className="font-bold text-lg tracking-tight">QuantTutor-AI</div>
              <div className={`text-xs ${subText}`}>量化金融学习与策略实验台</div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setDarkMode(!darkMode)}
            aria-label="切换深浅色主题"
            className={`p-2 rounded-xl border ${
              darkMode ? 'border-slate-700 bg-slate-800 text-amber-400' : 'border-slate-200 bg-white text-slate-600'
            }`}
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>

        <div className="flex-1 flex items-center justify-center px-4 py-8">
          <div className={`w-full max-w-lg rounded-3xl border p-6 sm:p-8 ${cardCls}`}>
            <div className={`grid grid-cols-2 p-1 rounded-2xl mb-6 ${darkMode ? 'bg-slate-800' : 'bg-slate-100'}`}>
              <button
                type="button"
                onClick={() => {
                  setLoginTab('student_guest');
                  setLoginError('');
                }}
                className={`py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-1.5 transition-all ${
                  loginTab === 'student_guest' ? 'bg-indigo-600 text-white shadow-md' : subText
                }`}
              >
                <UserCheck className="w-4 h-4" />
                学员 / 访客登录
              </button>
              <button
                type="button"
                onClick={() => {
                  setLoginTab('teacher');
                  setLoginError('');
                  setGuestVerification(null);
                }}
                className={`py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-1.5 transition-all ${
                  loginTab === 'teacher' ? 'bg-indigo-600 text-white shadow-md' : subText
                }`}
              >
                <Users className="w-4 h-4" />
                教师端登录
              </button>
            </div>

            {loginTab === 'student_guest' ? (
              <div>
                <h1 className="text-2xl font-bold tracking-tight">欢迎来到 QuantTutor-AI</h1>
                <p className={`text-sm mt-1.5 leading-relaxed ${subText}`}>
                  正式学员需由教师端提前创建「用户名 + 邮箱」；若自行进入则为<strong>访客模式</strong>，需填写真实邮箱并通过 <strong>6 位验证码</strong>绑定，且一个邮箱不能绑定多个不同姓名。
                </p>

                <div
                  className={`mt-4 p-3 rounded-2xl border flex items-start gap-2.5 text-xs leading-relaxed ${
                    darkMode
                      ? 'bg-amber-950/30 border-amber-800/50 text-amber-200'
                      : 'bg-amber-50 border-amber-200 text-amber-900'
                  }`}
                >
                  <ShieldCheck className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                  <span>
                    <strong>本地演示与隐私提示：</strong>当前为纯前端浏览器演示（数据存于 <code>localStorage</code>，<strong>6 位验证码在本地模拟收件箱生成，无真实外部邮件发送与跨设备后端同步</strong>）。请勿输入真实密码、身份证号或敏感个人隐私信息。
                  </span>
                </div>

                <form onSubmit={handleStudentOrGuestLogin} className="mt-5 space-y-4">
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">用户名 / 姓名</label>
                    <input
                      type="text"
                      value={usernameInput}
                      onChange={(e) => {
                        setUsernameInput(e.target.value);
                        if (guestVerification) setGuestVerification(null);
                      }}
                      placeholder="输入你的用户名或姓名"
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputCls}`}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1.5">真实邮箱地址</label>
                    <div className="flex gap-2">
                      <input
                        type="email"
                        value={emailInput}
                        onChange={(e) => {
                          setEmailInput(e.target.value);
                          if (guestVerification) setGuestVerification(null);
                        }}
                        placeholder="例如：name@qq.com / name@163.com / name@gmail.com"
                        className={`flex-1 px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputCls}`}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const name = usernameInput.trim();
                          const email = emailInput.trim().toLowerCase();
                          if (!name) {
                            setLoginError('请先填写用户名 / 姓名，再发送验证码。');
                            return;
                          }
                          if (!email || !isRealisticEmail(email)) {
                            setLoginError('请输入真实可用的邮箱地址后再发送验证码。');
                            return;
                          }
                          const boundName = emailBindings[email];
                          if (boundName && boundName.toLowerCase() !== name.toLowerCase()) {
                            setLoginError(
                              `该邮箱（${email}）已绑定姓名「${boundName}」，一个邮箱不能绑定多个不同姓名。`
                            );
                            return;
                          }
                          handleSendGuestCode(name, email);
                          setLoginInfo('已在浏览器本地模拟收件箱生成新的 6 位访客验证码。');
                        }}
                        className={`px-3 py-2.5 rounded-xl border text-xs font-semibold whitespace-nowrap flex items-center gap-1.5 transition-colors ${
                          darkMode
                            ? 'border-indigo-500/40 bg-indigo-500/15 text-indigo-300 hover:bg-indigo-500/25'
                            : 'border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
                        }`}
                      >
                        <Mail className="w-3.5 h-3.5" />
                        {guestVerification ? '重发验证码' : '发送验证码'}
                      </button>
                    </div>
                  </div>

                  {/* 访客模式：6 位验证码输入与浏览器模拟收件箱 */}
                  {guestVerification && (
                    <div
                      className={`p-4 rounded-2xl border space-y-3 ${
                        darkMode ? 'bg-slate-800/70 border-indigo-500/40' : 'bg-indigo-50/60 border-indigo-200'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-bold flex items-center gap-1.5 text-indigo-400">
                          <Inbox className="w-4 h-4" />
                          浏览器模拟收件箱（访客邮箱验证）
                        </span>
                        <span className={subText}>
                          {remainingSec > 0
                            ? `${Math.floor(remainingSec / 60)}分${String(remainingSec % 60).padStart(2, '0')}秒后过期`
                            : '已过期'}
                        </span>
                      </div>

                      <div
                        className={`p-3 rounded-xl border text-xs flex flex-wrap items-center justify-between gap-2 ${
                          darkMode ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'
                        }`}
                      >
                        <div>
                          <div className={subText}>收件邮箱：{guestVerification.email}</div>
                          <div className="mt-0.5">
                            演示验证码：
                            <span className="font-mono text-base font-extrabold tracking-widest text-indigo-500 ml-1">
                              {guestVerification.code}
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleSendGuestCode(guestVerification.name, guestVerification.email)}
                          className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1 ${
                            darkMode ? 'border-slate-700 bg-slate-800 hover:bg-slate-700' : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
                          }`}
                        >
                          <RefreshCw className="w-3 h-3" />
                          换一个码
                        </button>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold mb-1 flex items-center gap-1">
                          <KeyRound className="w-3.5 h-3.5 text-indigo-500" />
                          输入 6 位邮箱验证码以完成绑定与登录
                        </label>
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          value={codeInput}
                          onChange={(e) => setCodeInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                          placeholder="请输入 6 位数字验证码"
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-sm font-mono tracking-widest outline-none ${inputCls}`}
                        />
                      </div>
                    </div>
                  )}

                  {loginError && (
                    <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{loginError}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-md shadow-indigo-500/20 flex items-center justify-center gap-2 transition-colors"
                  >
                    <span>{guestVerification ? '验证 6 位验证码并绑定登录' : '进入 QuantTutor-AI'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              </div>
            ) : (
              <div>
                <h1 className="text-2xl font-bold tracking-tight">教师端管理登录</h1>
                <form onSubmit={handleTeacherLogin} className="mt-5 space-y-4">
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">教师用户名</label>
                    <input
                      type="text"
                      value={usernameInput}
                      onChange={(e) => setUsernameInput(e.target.value)}
                      placeholder="请输入教师用户名"
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputCls}`}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">教师邮箱</label>
                    <input
                      type="email"
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      placeholder="name@example.com"
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputCls}`}
                    />
                  </div>

                  {loginError && (
                    <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{loginError}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-md shadow-indigo-500/20 flex items-center justify-center gap-2 transition-colors"
                  >
                    <span>登录教师端</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>

        <footer className={`py-4 text-center text-xs ${subText}`}>
          QuantTutor-AI · 本地浏览器演示版（localStorage 持久化）
        </footer>
      </div>
    );
  }

  // ==========================================
  // 已登录主界面（教师端 / 正式学员 / 访客模式）
  // ==========================================
  const roleBadgeText =
    currentUser.role === 'teacher'
      ? currentUser.isMainTeacher
        ? '主管理员 (Dora)'
        : '协管教师'
      : currentUser.role === 'official_student'
      ? '正式学员'
      : '访客模式（已验邮箱）';

  return (
    <div className={`min-h-screen flex flex-col transition-colors ${bgMain}`}>
      {/* 顶部导航栏 */}
      <header
        className={`sticky top-0 z-30 border-b backdrop-blur-md ${
          darkMode ? 'bg-slate-900/85 border-slate-800' : 'bg-white/85 border-slate-200'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 min-h-16 py-2 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setViewMode(currentUser.role === 'teacher' ? 'teacher_admin' : 'hub')}
              className="flex items-center gap-2.5 text-left"
            >
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-md">
                <TrendingUp className="w-5 h-5" />
              </div>
              <div>
                <div className="font-bold text-base leading-tight tracking-tight">QuantTutor-AI</div>
                <div className={`text-[11px] ${subText}`}>量化学习与策略实验台</div>
              </div>
            </button>

            {currentUser.role === 'teacher' && (
              <div className="flex items-center gap-1.5 ml-2">
                <button
                  type="button"
                  onClick={() => setViewMode('teacher_admin')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                    viewMode === 'teacher_admin'
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : darkMode
                      ? 'border-slate-700 bg-slate-800 hover:bg-slate-700'
                      : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
                  }`}
                >
                  学员与权限管理
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('hub')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border flex items-center gap-1 transition-colors ${
                    viewMode !== 'teacher_admin'
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : darkMode
                      ? 'border-slate-700 bg-slate-800 hover:bg-slate-700'
                      : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  四大模块
                </button>
              </div>
            )}

            {currentUser.role !== 'teacher' && viewMode === 'workspace' && (
              <button
                type="button"
                onClick={() => setViewMode('hub')}
                className={`px-2.5 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1 ${
                  darkMode ? 'border-slate-700 bg-slate-800 hover:bg-slate-700' : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                四大选项
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <div
              className={`hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs ${
                darkMode ? 'bg-slate-800 border-slate-700' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  currentUser.role === 'teacher'
                    ? 'bg-amber-400'
                    : currentUser.role === 'official_student'
                    ? 'bg-emerald-400'
                    : 'bg-sky-400'
                }`}
              />
              <span className="font-semibold">{currentUser.name}</span>
              <span className={subText}>· {roleBadgeText}</span>
            </div>

            {viewMode === 'workspace' && activeTab !== 'ai' && (
              <button
                type="button"
                onClick={() => setDrawerOpen(!drawerOpen)}
                className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold flex items-center gap-1.5"
              >
                <Bot className="w-4 h-4" />
                <span className="hidden sm:inline">AI 助手</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleLogout}
              className={`px-2.5 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1 ${
                darkMode
                  ? 'border-slate-700 bg-slate-800 hover:bg-slate-700 text-rose-400'
                  : 'border-slate-200 bg-white hover:bg-rose-50 text-rose-600'
              }`}
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">退出登录</span>
            </button>

            <button
              type="button"
              onClick={() => setDarkMode(!darkMode)}
              aria-label="切换深浅色主题"
              className={`p-2 rounded-xl border ${
                darkMode ? 'border-slate-700 bg-slate-800 text-amber-400' : 'border-slate-200 bg-white text-slate-600'
              }`}
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* 访客绑定成功提示条 */}
        {currentUser.role === 'guest' && loginInfo && (
          <div
            className={`p-3.5 rounded-2xl border text-xs flex items-center justify-between gap-3 ${
              darkMode
                ? 'bg-sky-950/30 border-sky-800/50 text-sky-200'
                : 'bg-sky-50 border-sky-200 text-sky-900'
            }`}
          >
            <span>{loginInfo}</span>
            <button type="button" onClick={() => setLoginInfo('')} className="p-1 rounded hover:bg-black/10">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* ==================== 教师端管理后台 ==================== */}
        {currentUser.role === 'teacher' && viewMode === 'teacher_admin' && (
          <div className="space-y-6">
            <div className={`p-6 rounded-3xl border flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${cardCls}`}>
              <div>
                <div className="text-xs font-semibold text-indigo-400 mb-1">
                  教师端工作台 · {currentUser.isMainTeacher ? '主管理员权限（可添加协管教师与学员）' : '协管教师权限（可创建学员与查看记录）'}
                </div>
                <h1 className="text-2xl font-bold tracking-tight">欢迎，{currentUser.name}！</h1>
                <p className={`text-sm mt-1 ${subText}`}>
                  你可以在此创建正式学员账号、查看正式学员与访客记录，或直接进入下方四大核心模块开展教学与回测演示。
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveTab(item.id);
                        setViewMode('workspace');
                      }}
                      className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                        darkMode
                          ? 'border-slate-700 bg-slate-800 hover:border-indigo-500 text-slate-100'
                          : 'border-slate-200 bg-slate-50 hover:border-indigo-400 text-slate-800'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 text-indigo-500" />
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 统计卡片 */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className={`p-5 rounded-2xl border ${cardCls}`}>
                <div className="flex items-center justify-between mb-2">
                  <span className={`text-xs ${subText}`}>正式学员登录人次</span>
                  <UserCheck className="w-4 h-4 text-emerald-500" />
                </div>
                <div className="text-3xl font-bold">{officialCount}</div>
              </div>
              <div className={`p-5 rounded-2xl border ${cardCls}`}>
                <div className="flex items-center justify-between mb-2">
                  <span className={`text-xs ${subText}`}>访客模式登录人次</span>
                  <Users className="w-4 h-4 text-sky-500" />
                </div>
                <div className="text-3xl font-bold">{guestCount}</div>
              </div>
              <div className={`p-5 rounded-2xl border ${cardCls}`}>
                <div className="flex items-center justify-between mb-2">
                  <span className={`text-xs ${subText}`}>今日访问总人次</span>
                  <Clock className="w-4 h-4 text-amber-500" />
                </div>
                <div className="text-3xl font-bold">{todayCount}</div>
              </div>
            </div>

            {/* 创建正式学生账号 + 添加协管教师 */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className={`p-5 rounded-2xl border space-y-4 ${cardCls}`}>
                <h2 className="text-base font-bold flex items-center gap-2">
                  <UserPlus className="w-4 h-4 text-emerald-500" />
                  创建正式学生账号（用户名 + 邮箱）
                </h2>
                <p className={`text-xs ${subText}`}>
                  只有在此创建的「用户名 + 邮箱」才能以正式学员身份登录；一个邮箱不能绑定多个不同姓名。
                </p>
                <form onSubmit={handleCreateOfficialStudent} className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={newStuName}
                      onChange={(e) => setNewStuName(e.target.value)}
                      placeholder="学生用户名 / 姓名"
                      className={`px-3 py-2 rounded-xl border text-xs outline-none ${inputCls}`}
                    />
                    <input
                      type="email"
                      value={newStuEmail}
                      onChange={(e) => setNewStuEmail(e.target.value)}
                      placeholder="学生邮箱"
                      className={`px-3 py-2 rounded-xl border text-xs outline-none ${inputCls}`}
                    />
                  </div>
                  {stuMsg.text && (
                    <div
                      className={`text-xs p-2.5 rounded-xl border ${
                        stuMsg.type === 'error'
                          ? 'bg-rose-500/10 border-rose-500/30 text-rose-500'
                          : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-500'
                      }`}
                    >
                      {stuMsg.text}
                    </div>
                  )}
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                  >
                    添加正式学生
                  </button>
                </form>

                <div className="pt-2 border-t border-slate-500/15">
                  <div className={`text-xs font-semibold mb-2 ${subText}`}>
                    已创建的正式学生账号（{officialStudents.length}）
                  </div>
                  <div className="space-y-1.5 max-h-36 overflow-y-auto">
                    {officialStudents.map((s) => (
                      <div
                        key={s.id}
                        className={`px-3 py-2 rounded-xl text-xs flex items-center justify-between ${
                          darkMode ? 'bg-slate-800/60' : 'bg-slate-50'
                        }`}
                      >
                        <span className="font-semibold">{s.username}</span>
                        <span className={`font-mono ${subText}`}>{s.email}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className={`p-5 rounded-2xl border space-y-4 ${cardCls}`}>
                <h2 className="text-base font-bold flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-amber-500" />
                  添加其他管理员 / 老师
                </h2>
                <p className={`text-xs ${subText}`}>
                  主管理员为 <strong>Dora</strong>（<code>dopamixc@163.com</code>）。可在此添加协管教师账号，协助管理学生名单与查看访问记录。
                </p>
                <form onSubmit={handleAddCoTeacher} className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={newTeacherName}
                      onChange={(e) => setNewTeacherName(e.target.value)}
                      placeholder="教师用户名"
                      disabled={!currentUser.isMainTeacher}
                      className={`px-3 py-2 rounded-xl border text-xs outline-none disabled:opacity-50 ${inputCls}`}
                    />
                    <input
                      type="email"
                      value={newTeacherEmail}
                      onChange={(e) => setNewTeacherEmail(e.target.value)}
                      placeholder="教师邮箱"
                      disabled={!currentUser.isMainTeacher}
                      className={`px-3 py-2 rounded-xl border text-xs outline-none disabled:opacity-50 ${inputCls}`}
                    />
                  </div>
                  {teacherMsg.text && (
                    <div
                      className={`text-xs p-2.5 rounded-xl border ${
                        teacherMsg.type === 'error'
                          ? 'bg-rose-500/10 border-rose-500/30 text-rose-500'
                          : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-500'
                      }`}
                    >
                      {teacherMsg.text}
                    </div>
                  )}
                  <button
                    type="submit"
                    disabled={!currentUser.isMainTeacher}
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white text-xs font-semibold"
                  >
                    {currentUser.isMainTeacher ? '添加协管教师' : '仅主管理员 Dora 可添加'}
                  </button>
                </form>

                <div className="pt-2 border-t border-slate-500/15">
                  <div className={`text-xs font-semibold mb-2 ${subText}`}>
                    已添加协管教师（{coTeachers.length}）
                  </div>
                  {coTeachers.length === 0 ? (
                    <div className={`text-xs ${subText}`}>暂未添加其他协管教师。</div>
                  ) : (
                    <div className="space-y-1.5 max-h-36 overflow-y-auto">
                      {coTeachers.map((t) => (
                        <div
                          key={t.id}
                          className={`px-3 py-2 rounded-xl text-xs flex items-center justify-between ${
                            darkMode ? 'bg-slate-800/60' : 'bg-slate-50'
                          }`}
                        >
                          <span className="font-semibold">{t.username}</span>
                          <span className={`font-mono ${subText}`}>{t.email}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* 学员与访客访问明细表 */}
            <div className={`rounded-2xl border overflow-hidden ${cardCls}`}>
              <div
                className={`p-4 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  darkMode ? 'border-slate-800' : 'border-slate-200'
                }`}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-bold text-sm">学员与访客登录记录</h2>
                  {[
                    { key: 'all', label: '全部' },
                    { key: 'official_student', label: '正式学员' },
                    { key: 'guest', label: '访客模式' }
                  ].map((f) => (
                    <button
                      key={f.key}
                      type="button"
                      onClick={() => setRoleFilter(f.key)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium ${
                        roleFilter === f.key
                          ? 'bg-indigo-600 text-white'
                          : darkMode
                          ? 'bg-slate-800 text-slate-300'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="relative w-full sm:w-64">
                  <Search className={`w-4 h-4 absolute left-3 top-2.5 ${subText}`} />
                  <input
                    type="text"
                    value={logSearch}
                    onChange={(e) => setLogSearch(e.target.value)}
                    placeholder="搜索姓名、邮箱或身份..."
                    className={`w-full pl-9 pr-3 py-1.5 rounded-xl border text-xs outline-none ${inputCls}`}
                  />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className={`text-xs ${darkMode ? 'bg-slate-800/70 text-slate-400' : 'bg-slate-50 text-slate-500'}`}>
                    <tr>
                      <th className="px-4 py-3 font-semibold">#</th>
                      <th className="px-4 py-3 font-semibold">用户名 / 姓名</th>
                      <th className="px-4 py-3 font-semibold">绑定邮箱</th>
                      <th className="px-4 py-3 font-semibold">身份类型</th>
                      <th className="px-4 py-3 font-semibold">登录时间</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-500/15">
                    {filteredLogs.length === 0 ? (
                      <tr>
                        <td colSpan={5} className={`px-4 py-8 text-center text-xs ${subText}`}>
                          暂无符合条件的访问记录。
                        </td>
                      </tr>
                    ) : (
                      filteredLogs.map((log, idx) => (
                        <tr key={log.id} className={darkMode ? 'hover:bg-slate-800/40' : 'hover:bg-slate-50'}>
                          <td className={`px-4 py-3 text-xs ${subText}`}>{idx + 1}</td>
                          <td className="px-4 py-3 font-semibold">{log.name}</td>
                          <td className={`px-4 py-3 font-mono text-xs ${subText}`}>{log.email}</td>
                          <td className="px-4 py-3 text-xs">
                            <span
                              className={`px-2 py-0.5 rounded-full font-semibold ${
                                log.role === 'official_student'
                                  ? 'bg-emerald-500/15 text-emerald-400'
                                  : 'bg-sky-500/15 text-sky-400'
                              }`}
                            >
                              {log.roleLabel}
                            </span>
                          </td>
                          <td className={`px-4 py-3 text-xs ${subText}`}>{formatDateTime(log.loginTime)}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ==================== 四大核心模块 Hub ==================== */}
        {viewMode === 'hub' && (
          <div className="space-y-6">
            <div className={`p-6 rounded-3xl border ${cardCls}`}>
              <div className="text-xs font-semibold text-indigo-400 mb-1">
                {roleBadgeText} · {currentUser.email}
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                你好，{currentUser.name}！请选择你想使用的功能模块
              </h1>
              <p className={`text-sm mt-1.5 ${subText}`}>
                点击下方任意一张卡片进入交互实验台；支持实时指标计算、双均线动态回测、样本外误差分析与 AI 助教问答。
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setViewMode('workspace');
                    }}
                    className={`group text-left p-6 rounded-3xl border transition-all hover:-translate-y-0.5 hover:border-indigo-500/70 ${cardCls}`}
                  >
                    <div className="flex items-center justify-between mb-4">
                      <div
                        className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${item.accent} flex items-center justify-center text-white shadow-md`}
                      >
                        <Icon className="w-6 h-6" />
                      </div>
                      <span
                        className={`text-xs font-semibold px-3 py-1 rounded-full border ${
                          darkMode ? 'border-slate-700 bg-slate-800 text-slate-300' : 'border-slate-200 bg-slate-50 text-slate-600'
                        }`}
                      >
                        选项 {item.num} · {item.tag}
                      </span>
                    </div>
                    <h2 className="text-lg font-bold group-hover:text-indigo-400 transition-colors">{item.label}</h2>
                    <p className={`text-sm mt-2 leading-relaxed ${subText}`}>{item.desc}</p>
                    <div className="mt-5 pt-4 border-t border-slate-500/15 flex items-center justify-between text-xs font-semibold text-indigo-400">
                      <span>进入模块</span>
                      <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* ==================== 工作区（四大模块切换） ==================== */}
        {viewMode === 'workspace' && (
          <div className="space-y-6">
            <div className="flex flex-wrap gap-2">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition-colors ${
                      active
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : darkMode
                        ? 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {item.label}
                  </button>
                );
              })}
            </div>

            {/* 模块 1：量化指标计算器 */}
            {activeTab === 'metrics' && (
              <div className="space-y-6">
                <div className={`p-5 rounded-2xl border space-y-4 ${cardCls}`}>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-lg font-bold flex items-center gap-2">
                      <Calculator className="w-5 h-5 text-indigo-500" />
                      模块 1：量化指标计算器
                    </h2>
                    <div className="flex flex-wrap gap-2">
                      {Object.entries(RETURN_PRESETS).map(([key, p]) => (
                        <button
                          key={key}
                          type="button"
                          onClick={() => {
                            setSelectedPreset(key);
                            setRawReturnsInput(p.data.join(', '));
                          }}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                            selectedPreset === key
                              ? 'bg-indigo-600 text-white border-indigo-600'
                              : darkMode
                              ? 'border-slate-700 bg-slate-800 hover:bg-slate-700'
                              : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
                          }`}
                        >
                          {p.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="md:col-span-3">
                      <label className={`block text-xs font-medium mb-1 ${subText}`}>
                        收益率序列（单位 %，支持逗号、空格或换行分隔）
                      </label>
                      <textarea
                        rows={2}
                        value={rawReturnsInput}
                        onChange={(e) => setRawReturnsInput(e.target.value)}
                        className={`w-full px-3 py-2 rounded-xl border text-xs font-mono outline-none ${inputCls}`}
                      />
                    </div>
                    <div className="space-y-2">
                      <div>
                        <label className={`block text-xs font-medium mb-1 ${subText}`}>采样频率</label>
                        <select
                          value={period}
                          onChange={(e) => setPeriod(e.target.value)}
                          className={`w-full px-3 py-1.5 rounded-xl border text-xs outline-none ${inputCls}`}
                        >
                          <option value="monthly">月度序列（年化 ×12）</option>
                          <option value="daily">日度序列（年化 ×252）</option>
                        </select>
                      </div>
                      <div>
                        <label className={`block text-xs font-medium mb-1 ${subText}`}>无风险利率 (%)</label>
                        <input
                          type="number"
                          step="0.5"
                          value={rfRate}
                          onChange={(e) => setRfRate(parseFloat(e.target.value) || 0)}
                          className={`w-full px-3 py-1.5 rounded-xl border text-xs outline-none ${inputCls}`}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {metrics ? (
                  <>
                    <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
                      {[
                        {
                          id: 'ret',
                          label: '年化收益率',
                          val: `${(metrics.annReturn * 100).toFixed(2)}%`,
                          formula: '平均收益 × 年化周期',
                          step: `(${(metrics.mean * 100).toFixed(3)}%) × ${metrics.annFactor} = ${(metrics.annReturn * 100).toFixed(2)}%`
                        },
                        {
                          id: 'vol',
                          label: '年化波动率',
                          val: `${(metrics.annVol * 100).toFixed(2)}%`,
                          formula: '样本标准差 × √年化周期',
                          step: `(${(metrics.std * 100).toFixed(3)}%) × √${metrics.annFactor} = ${(metrics.annVol * 100).toFixed(2)}%`
                        },
                        {
                          id: 'sharpe',
                          label: '夏普比率',
                          val: metrics.sharpe.toFixed(2),
                          formula: '(年化收益率 - 无风险利率) / 年化波动率',
                          step: `(${(metrics.annReturn * 100).toFixed(2)}% - ${rfRate}%) / ${(metrics.annVol * 100).toFixed(2)}% = ${metrics.sharpe.toFixed(2)}`
                        },
                        {
                          id: 'mdd',
                          label: '最大回撤',
                          val: `${(metrics.maxDrawdown * 100).toFixed(2)}%`,
                          formula: 'min((当前净值 - 历史最高净值) / 历史最高净值)',
                          step: `最大峰谷跌幅 = ${(metrics.maxDrawdown * 100).toFixed(2)}%`
                        },
                        {
                          id: 'sortino',
                          label: '索提诺比率',
                          val: metrics.sortino.toFixed(2),
                          formula: '(年化收益率 - 无风险利率) / 年化下行波动率',
                          step: `(${(metrics.annReturn * 100).toFixed(2)}% - ${rfRate}%) / ${(metrics.downVol * 100).toFixed(2)}% = ${metrics.sortino.toFixed(2)}`
                        }
                      ].map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => setExpandedMetric(expandedMetric === c.id ? null : c.id)}
                          className={`text-left p-4 rounded-2xl border transition-all ${cardCls} ${
                            expandedMetric === c.id ? 'border-indigo-500 ring-1 ring-indigo-500/40' : ''
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className={`text-xs ${subText}`}>{c.label}</span>
                            {expandedMetric === c.id ? (
                              <ChevronUp className="w-3.5 h-3.5 text-indigo-500" />
                            ) : (
                              <ChevronDown className={`w-3.5 h-3.5 ${subText}`} />
                            )}
                          </div>
                          <div className="text-xl sm:text-2xl font-bold mt-1">{c.val}</div>
                          {expandedMetric === c.id && (
                            <div className={`mt-2 pt-2 border-t border-slate-500/20 text-[11px] space-y-1 ${subText}`}>
                              <div className="font-semibold text-indigo-400">{c.formula}</div>
                              <div className="font-mono break-all">{c.step}</div>
                            </div>
                          )}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                      <div className={`p-5 rounded-2xl border ${cardCls}`}>
                        <h3 className="text-sm font-bold mb-3">累计净值与水下回撤图</h3>
                        <EquityDrawdownSVG
                          equityCurve={metrics.equityCurve}
                          drawdowns={metrics.drawdowns}
                          darkMode={darkMode}
                        />
                      </div>
                      <div className={`p-5 rounded-2xl border ${cardCls}`}>
                        <h3 className="text-sm font-bold mb-3">收益率分布直方图</h3>
                        <HistogramSVG returns={metrics.nums} darkMode={darkMode} />
                      </div>
                    </div>
                  </>
                ) : (
                  <div className={`p-8 rounded-2xl border text-center text-sm ${cardCls} ${subText}`}>
                    请至少输入 2 个有效数值以计算量化指标。
                  </div>
                )}
              </div>
            )}

            {/* 模块 2：双均线动量策略 */}
            {activeTab === 'strategy' && (
              <div className="space-y-5">
                <div className={`p-5 rounded-2xl border flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${cardCls}`}>
                  <div>
                    <h2 className="text-lg font-bold flex items-center gap-2">
                      <TrendingUp className="w-5 h-5 text-emerald-500" />
                      模块 2：双均线动量策略动态回测
                    </h2>
                    <p className={`text-xs mt-1 leading-relaxed ${subText}`}>
                      策略逻辑：快线（SMA{fastMA}）向上穿越慢线（SMA{slowMA}）形成<strong>金叉</strong>买入；向下穿越形成<strong>死叉</strong>卖出。当前步数：{simStep}/{PRICE_SERIES.length}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsPlaying(!isPlaying)}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5"
                    >
                      {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                      {isPlaying ? '暂停' : '播放'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSimStep((s) => Math.min(PRICE_SERIES.length, s + 1))}
                      className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1 ${
                        darkMode ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'
                      }`}
                    >
                      <StepForward className="w-4 h-4" /> 单步
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsPlaying(false);
                        setSimStep(20);
                      }}
                      className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1 ${
                        darkMode ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'
                      }`}
                    >
                      <RotateCcw className="w-4 h-4" /> 重置
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                  <div className={`lg:col-span-2 p-5 rounded-2xl border ${cardCls}`}>
                    <div className="flex flex-wrap gap-6 mb-4 text-xs">
                      <label className="flex items-center gap-2">
                        <span>快线周期 SMA{fastMA}</span>
                        <input
                          type="range"
                          min="2"
                          max="14"
                          value={fastMA}
                          onChange={(e) => setFastMA(+e.target.value)}
                        />
                      </label>
                      <label className="flex items-center gap-2">
                        <span>慢线周期 SMA{slowMA}</span>
                        <input
                          type="range"
                          min="6"
                          max="30"
                          value={slowMA}
                          onChange={(e) => setSlowMA(+e.target.value)}
                        />
                      </label>
                    </div>
                    <StrategySVG data={strategyData.rows} step={simStep} darkMode={darkMode} />
                  </div>

                  <div className={`p-5 rounded-2xl border flex flex-col ${cardCls}`}>
                    <h3 className="text-sm font-bold mb-3">交易信号记录（已触发 {visibleTrades.length} 笔）</h3>
                    <div className="flex-1 overflow-y-auto max-h-64 space-y-2">
                      {visibleTrades.length === 0 ? (
                        <div className={`text-xs py-6 text-center ${subText}`}>
                          当前步数暂无金叉/死叉交易，点击播放或单步查看信号。
                        </div>
                      ) : (
                        visibleTrades.map((t, i) => (
                          <div
                            key={i}
                            className={`p-2.5 rounded-xl border flex items-center justify-between text-xs ${
                              darkMode ? 'border-slate-800 bg-slate-800/40' : 'border-slate-200 bg-slate-50'
                            }`}
                          >
                            <div>
                              <span
                                className={`font-bold ${
                                  t.type === '金叉买入' ? 'text-emerald-500' : 'text-rose-500'
                                }`}
                              >
                                {t.type}
                              </span>
                              <span className={`ml-2 ${subText}`}>第 {t.day} 期</span>
                            </div>
                            <div className="text-right font-mono">
                              <div>{t.price.toFixed(2)}</div>
                              {t.pnl != null && (
                                <div className={t.pnl >= 0 ? 'text-emerald-500' : 'text-rose-500'}>
                                  {t.pnl >= 0 ? '+' : ''}
                                  {t.pnl.toFixed(2)}%
                                </div>
                              )}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 模块 3：模型验证与误差分析 */}
            {activeTab === 'model' && (
              <div className="space-y-5">
                <div className={`p-5 rounded-2xl border flex flex-col md:flex-row md:items-center justify-between gap-4 ${cardCls}`}>
                  <div>
                    <h2 className="text-lg font-bold flex items-center gap-2">
                      <Activity className="w-5 h-5 text-amber-500" />
                      模块 3：模型验证与误差分析
                    </h2>
                    <p className={`text-xs mt-1 ${subText}`}>
                      调整训练集与测试集切分比例，对比趋势/均线拟合与 95% 置信区间预测带
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-4 text-xs">
                    <label className="flex items-center gap-2">
                      <span>训练集占比 {trainRatio}%</span>
                      <input
                        type="range"
                        min="50"
                        max="85"
                        value={trainRatio}
                        onChange={(e) => setTrainRatio(+e.target.value)}
                      />
                    </label>
                    <select
                      value={modelType}
                      onChange={(e) => setModelType(e.target.value)}
                      className={`px-3 py-1.5 rounded-xl border outline-none ${inputCls}`}
                    >
                      <option value="linear">线性趋势拟合模型</option>
                      <option value="ma5">5期移动平均基准模型</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className={`p-4 rounded-2xl border ${cardCls}`}>
                    <div className={`text-xs ${subText}`}>MAE（平均绝对误差）</div>
                    <div className="text-2xl font-bold mt-1">{validation.mae.toFixed(2)}</div>
                  </div>
                  <div className={`p-4 rounded-2xl border ${cardCls}`}>
                    <div className={`text-xs ${subText}`}>RMSE（均方根误差）</div>
                    <div className="text-2xl font-bold mt-1 text-amber-500">{validation.rmse.toFixed(2)}</div>
                  </div>
                  <div className={`p-4 rounded-2xl border ${cardCls}`}>
                    <div className={`text-xs ${subText}`}>MAPE（平均绝对百分比误差）</div>
                    <div className="text-2xl font-bold mt-1">{validation.mape.toFixed(2)}%</div>
                  </div>
                </div>

                <div className={`p-5 rounded-2xl border ${cardCls}`}>
                  <h3 className="text-sm font-bold mb-3">真实价格、预测曲线与 95% 置信区间</h3>
                  <ValidationSVG
                    chartData={validation.chartData}
                    splitIndex={validation.splitIdx}
                    darkMode={darkMode}
                  />
                </div>

                <div className={`p-5 rounded-2xl border ${cardCls}`}>
                  <h3 className="text-sm font-bold mb-3">测试集残差拆解（实际值 - 预测值）</h3>
                  <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2 max-h-48 overflow-y-auto">
                    {validation.testPoints.map((p, i) => (
                      <div
                        key={i}
                        className={`p-2 rounded-xl border text-xs ${
                          darkMode ? 'border-slate-800 bg-slate-800/40' : 'border-slate-200 bg-slate-50'
                        }`}
                      >
                        <div className={subText}>第 {p.day} 期</div>
                        <div className={`font-mono font-bold ${p.error >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                          {p.error >= 0 ? '+' : ''}
                          {p.error.toFixed(2)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* 模块 4：AI 量化学习助手 */}
            {activeTab === 'ai' && (
              <div className={`rounded-2xl border overflow-hidden h-[calc(100vh-180px)] min-h-[520px] ${cardCls}`}>
                {renderAIChatPanel()}
              </div>
            )}
          </div>
        )}
      </main>

      {/* 右侧 AI 悬浮抽屉 */}
      {viewMode === 'workspace' && drawerOpen && activeTab !== 'ai' && (
        <div
          className={`fixed inset-y-0 right-0 z-40 w-full sm:w-96 shadow-2xl border-l ${
            darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white'
          }`}
        >
          {renderAIChatPanel()}
        </div>
      )}
    </div>
  );
}