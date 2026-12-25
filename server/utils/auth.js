const crypto = require('crypto');

const ADMIN_USERNAME = 'mbadinesh1705.sathlokhar@gmail.com';
const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

const ALL_SECTIONS = [
    'candidates',
    'interestedCandidates',
    'dataHistory',
    'templates',
    'interviews',
    'addList',
    'report',
    'todoList',
    'employees'
];

const getAuthSecret = () => {
    return process.env.AUTH_SECRET || 'sathlokhar_hr_crm_auth_secret_2026';
};

const buildFullAccess = () => {
    const access = {};
    for (const section of ALL_SECTIONS) {
        access[section] = { view: true, add: true, edit: true };
    }
    return access;
};

const normalizeAccess = (rawAccess, isAdmin = false) => {
    if (isAdmin) return buildFullAccess();
    const source = rawAccess && typeof rawAccess === 'object' ? rawAccess : {};
    const normalized = {};
    for (const section of ALL_SECTIONS) {
        const entry = source[section] && typeof source[section] === 'object' ? source[section] : {};
        const add = Boolean(entry.add);
        const edit = Boolean(entry.edit);
        const view = Boolean(entry.view) || add || edit;
        normalized[section] = { view, add, edit };
    }
    return normalized;
};

const hashPassword = (plain) => {
    const salt = crypto.randomBytes(16).toString('hex');
    const derived = crypto.scryptSync(String(plain), salt, 64).toString('hex');
    return `${salt}:${derived}`;
};

const verifyPassword = (plain, stored) => {
    if (!plain || !stored || typeof stored !== 'string') return false;
    const parts = stored.split(':');
    if (parts.length !== 2) return false;
    const [salt, keyHex] = parts;
    const keyBuf = Buffer.from(keyHex, 'hex');
    const derivedBuf = crypto.scryptSync(String(plain), salt, 64);
    if (keyBuf.length !== derivedBuf.length) return false;
    return crypto.timingSafeEqual(keyBuf, derivedBuf);
};

const base64UrlEncode = (input) => {
    return Buffer.from(input).toString('base64')
        .replace(/=/g, '')
        .replace(/\+/g, '-')
        .replace(/\//g, '_');
};

const base64UrlDecode = (input) => {
    let str = String(input).replace(/-/g, '+').replace(/_/g, '/');
    while (str.length % 4) str += '=';
    return Buffer.from(str, 'base64').toString('utf8');
};

const signToken = (payload) => {
    const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
    const body = base64UrlEncode(JSON.stringify({
        ...payload,
        iat: Date.now(),
        exp: Date.now() + TOKEN_TTL_MS
    }));
    const data = `${header}.${body}`;
    const sig = crypto.createHmac('sha256', getAuthSecret()).update(data).digest('base64')
        .replace(/=/g, '')
        .replace(/\+/g, '-')
        .replace(/\//g, '_');
    return `${data}.${sig}`;
};

const verifyToken = (token) => {
    if (!token || typeof token !== 'string') return null;
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [header, body, sig] = parts;
    const data = `${header}.${body}`;
    const expected = crypto.createHmac('sha256', getAuthSecret()).update(data).digest('base64')
        .replace(/=/g, '')
        .replace(/\+/g, '-')
        .replace(/\//g, '_');
    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expected);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
        return null;
    }
    try {
        const parsed = JSON.parse(base64UrlDecode(body));
        if (parsed.exp && Date.now() > parsed.exp) return null;
        return parsed;
    } catch {
        return null;
    }
};

const sanitizeEmployee = (emp) => {
    if (!emp) return null;
    const plain = typeof emp.toJSON === 'function' ? emp.toJSON() : { ...emp };
    delete plain.password;
    plain.isAdmin = Boolean(plain.isAdmin);
    plain.priorExperience = Number(plain.priorExperience) || 0;
    plain.access = normalizeAccess(plain.access, plain.isAdmin);
    return plain;
};

const isOwnerOrAdmin = (record, user) => {
    if (!user) return false;
    if (user.isAdmin) return true;
    return Boolean(
        record &&
        record.createdById !== null &&
        record.createdById !== undefined &&
        Number(record.createdById) === Number(user.id)
    );
};

const getOwnerStamp = (user) => ({
    createdById: user ? user.id : null,
    createdByName: user ? user.name : null
});

const stripOwnerFields = (obj) => {
    if (obj && typeof obj === 'object') {
        delete obj.createdById;
        delete obj.createdByName;
    }
    return obj;
};

module.exports = {
    ADMIN_USERNAME,
    ALL_SECTIONS,
    buildFullAccess,
    normalizeAccess,
    hashPassword,
    verifyPassword,
    signToken,
    verifyToken,
    sanitizeEmployee,
    isOwnerOrAdmin,
    getOwnerStamp,
    stripOwnerFields
};
