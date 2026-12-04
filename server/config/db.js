const dns = require('dns');
const mongoose = require('mongoose');

const PUBLIC_DNS = ['8.8.8.8', '1.1.1.1', '9.9.9.9'];
const DNS_ERR_RX = /querySrv|ECONNREFUSED|ETIMEOUT|ENOTFOUND|ESERVFAIL/i;

const fetchDoH = async (name, type) => {
  const qs = `name=${encodeURIComponent(name)}&type=${encodeURIComponent(type)}`;
  for (const base of ['https://dns.google/resolve', 'https://cloudflare-dns.com/dns-query']) {
    try {
      const res = await fetch(`${base}?${qs}`, {
        headers: { Accept: 'application/dns-json' },
        signal: AbortSignal.timeout(5000)
      });
      if (!res.ok) continue;
      const data = await res.json();
      if (Array.isArray(data.Answer) && data.Answer.length) return data.Answer;
    } catch (_) {
      // Try next DoH provider.
    }
  }
  return [];
};

/** Resolve mongodb+srv:// into a direct mongodb:// seed-list URI over HTTPS DNS (port 443). */
const srvToDirectUri = async (uri, resolveFn = fetchDoH) => {
  const parsed = new URL(uri.replace(/^mongodb\+srv:\/\//i, 'http://'));
  const [srvAnswers, txtAnswers] = await Promise.all([
    resolveFn(`_mongodb._tcp.${parsed.hostname}`, 'SRV'),
    resolveFn(parsed.hostname, 'TXT')
  ]);

  const hosts = srvAnswers
    .map((rec) => String(rec.data || '').trim().replace(/\.$/, '').split(/\s+/))
    .filter((parts) => parts.length >= 4)
    .map((parts) => `${parts[3]}:${parts[2]}`);

  if (!hosts.length) {
    throw new Error(`Unable to resolve SRV records for ${parsed.hostname}`);
  }

  const params = new URLSearchParams(parsed.searchParams);
  for (const rec of txtAnswers) {
    const clean = String(rec.data || '').replace(/^"|"$/g, '').replace(/"\s*"/g, '');
    for (const [k, v] of new URLSearchParams(clean).entries()) {
      if (!params.has(k)) params.set(k, v);
    }
  }
  if (!params.has('tls') && !params.has('ssl')) params.set('tls', 'true');

  const auth = parsed.username ? `${parsed.username}${parsed.password ? `:${parsed.password}` : ''}@` : '';
  return `mongodb://${auth}${hosts.join(',')}${parsed.pathname || '/'}?${params.toString()}`;
};

const connectOnce = async (uri, opts) => {
  const conn = await mongoose.connect(uri, opts);
  console.log(`MongoDB connected: ${conn.connection.host} (${conn.connection.name})`);
  return conn;
};

/** Connect permanently to MongoDB using MONGO_URI with multi-network DNS & IPv4 fallbacks. */
const connectDB = async (options = {}) => {
  const uri = process.env.MONGO_URI;
  const opts = { serverSelectionTimeoutMS: 8000, ...options };

  try {
    return await connectOnce(uri, opts);
  } catch (err) {
    if (uri && uri.startsWith('mongodb+srv://') && DNS_ERR_RX.test(err.message)) {
      try {
        dns.setServers(PUBLIC_DNS);
        return await connectOnce(uri, { ...opts, family: 4 });
      } catch (udpErr) {
        err = udpErr;
      }
      // Restricted Wi-Fi/hotspots may block UDP/53 DNS entirely; fall back to HTTPS DoH -> direct URI.
      try {
        const directUri = await srvToDirectUri(uri);
        return await connectOnce(directUri, { ...opts, family: 4 });
      } catch (dohErr) {
        err = dohErr;
      }
    } else if (!opts.family) {
      // Mobile/dual-stack networks with broken IPv6 routes succeed cleanly on IPv4.
      try {
        return await connectOnce(uri, { ...opts, family: 4 });
      } catch (v4Err) {
        err = v4Err;
      }
    }

    console.error('MongoDB connection failed:', err.message);
    console.error('Hint: Verify internet access, Atlas IP whitelist (0.0.0.0/0), and outbound port 27017.');
    process.exit(1);
  }
};

connectDB.srvToDirectUri = srvToDirectUri;
module.exports = connectDB;
