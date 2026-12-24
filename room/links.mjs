/* A portfolio link is the only thing a stranger can type here, so it goes through this. Runs in the room, never only on the page.
   tidy(text) -> { url, host } or { no: code }. vet(host) -> 0 when a family-safe name server knows the site and does not block it, or a code.
   It sees the address and the name, not the page behind it. README says what that misses. */
export const NO = { OK: 0, SHAPE: 1, HTTPS: 2, NUMBER: 3, LETTERS: 4, SHORT: 5, ADULT: 6, FILE: 7, CHAT: 8, UNKNOWN: 9, BLOCKED: 10, AWAY: 11, SOON: 12, BARRED: 13 };
export const LONGEST = 200;
const set = s => new Set(s.trim().split(/\s+/));
/* short links and pages that send you on: they hide where you end up */
const SHORT = set(`bit.ly bitly.com t.co tinyurl.com goo.gl ow.ly is.gd v.gd buff.ly cutt.ly cutt.us rebrand.ly shorturl.at shorturl.com rb.gy t.ly lnkd.in tiny.cc tiny.one s.id bl.ink adf.ly ouo.io shorte.st sh.st linkvertise.com link-to.net dub.sh qr.ae amzn.to youtu.be fb.me g.co j.mp soo.gd clck.ru vk.cc x.co po.st trib.al dlvr.it href.li anon.to nullrefer.com urlz.fr u.to kutt.it zpr.io short.io short.gy page.link app.link onelink.me l.ead.me hyperurl.co snip.ly click.ru bc.vc exe.io gplinks.co shrinkme.io translate.goog web.archive.org archive.org archive.ph archive.is archive.today 12ft.io cc.cc`);
/* sites where strangers would be led into a private chat */
const CHAT = set(`t.me telegram.me telegram.dog wa.me whatsapp.com discord.gg discord.com discordapp.com kik.com snapchat.com omegle.com ome.tv chatroulette.com signal.me signal.group line.me m.me zoom.us viber.com wechat.com session.org monkey.app`);
/* sites that hand out files */
const FILES = set(`drive.google.com docs.google.com drive.usercontent.google.com googleusercontent.com dropbox.com dropboxusercontent.com mega.nz mega.io mediafire.com wetransfer.com we.tl sendspace.com zippyshare.com anonfiles.com gofile.io pixeldrain.com 1drv.ms onedrive.live.com 4shared.com catbox.moe file.io transfer.sh temp.sh workupload.com rapidgator.net uploaded.net box.com krakenfiles.com pastebin.com raw.githubusercontent.com cdn.discordapp.com ipfs.io dweb.link`);
/* sites for adults, beside those the name server knows */
const ADULT = set(`onlyfans.com fansly.com fanvue.com manyvids.com chaturbate.com stripchat.com bongacams.com livejasmin.com cam4.com myfreecams.com camsoda.com redtube.com youporn.com xnxx.com spankbang.com eporner.com tube8.com beeg.com brazzers.com rule34.xxx rule34.us e621.net gelbooru.com danbooru.donmai.us nhentai.net f95zone.to literotica.com motherless.com erome.com redgifs.com fetlife.com adultfriendfinder.com ashleymadison.com tinder.com 4chan.org 8kun.top kemono.su coomer.su simpcity.su stake.com bet365.com 1xbet.com betway.com dafabet.com parimatch.com`);
/* long words: found anywhere, also with dots, dashes and digits put between or in place of letters */
const WORDS = `porn pornhub xvideo xhamster xnxx hentai onlyfan camgirl camboy sexcam sexchat sexshop sexvideo sexting nsfw blowjob handjob creampie gangbang bukkake deepthroat cumshot masturbat dildo vibrator fleshlight striptease stripclub stripper escortservice callgirl prostitut brothel erotic erotica bondage bdsm femdom fetish lolicon shotacon bestiality zoophil nudist nudity nudegirl nakedgirl boobs titties bigtits pussy asshole fuck motherf cocksuck jizz orgasm xxxvideo adultvideo adultcontent hookup casinoonline onlinecasino slotgacor sportsbook sportsbet 1xbet bet365 cannabis cocaine methamphet killyourself suicidemethod childporn nigger nigga faggot retard bastard bhenchod madarchod chutiya bitch`.split(' ');
/* short ones: only as a word of their own, or Essex, Middlesex and analysis would be out */
const ALONE = set(`kike chink heroin hooker incest whore whores milf milfs slut sluts sex sexy sexx xxx xx nude nudes naked tits tit cum anal ass cock dick penis vagina horny kinky kink porno pron escort escorts erotik lewd ecchi loli shota rape rapist casino casinos betting poker satta matka lund gaand kys nazi hitler gore stupid idiot ugly loser dumb moron cunt twat wank slag fap onlyfans fansly r18 18plus camsex viagra cialis`);
const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', 9: 'g' };
const FINE = /cocktail|peacock|hancock|dickens|dickinson|therapist|assess|classic|scunthorpe|matsushita|shiitake|grapefruit/g;
const EXTENSION = /\.(exe|msi|scr|bat|cmd|com|ps1|vbs|jar|apk|xapk|aab|ipa|dmg|pkg|deb|rpm|appimage|iso|img|zip|rar|7z|gz|tar|tgz|bz2|xz|cab|torrent|lnk|reg|hta|docm|xlsm|pptm|bin|run|sh)$/i;
const TLD = set(`local localhost internal intranet lan home corp test example invalid onion arpa zip mov xxx porn sex adult sexy cam dating webcam bet casino poker tk ml ga cf gq`);
const on = (list, host) => { const p = host.split('.'); for (let i = 0; i < p.length - 1; i++) if (list.has(p.slice(i).join('.'))) return true; return false; };

export function rude(text) {
  let s = text.toLowerCase(); try { s = decodeURIComponent(s); } catch { return true; } s = s.replace(FINE, ' ');
  const plain = s.replace(/[0-9]/g, c => LEET[c] || c); for (const t of [s, plain, plain.replace(/i/g, 'l')]) { for (const w of t.split(/[^a-z0-9]+/)) if (ALONE.has(w)) return true; const flat = t.replace(/[^a-z0-9]/g, ''); for (const w of WORDS) if (flat.includes(w)) return true; }
  return plain.replace(/[^a-z]+/g, '').length < 24 && [...ALONE].some(w => w.length > 3 && s.replace(/[^a-z]/g, '') === w);
}
export function tidy(text) {
  if (typeof text !== 'string' || !text || text.length > LONGEST) return { no: NO.SHAPE }; if (/[^\x21-\x7e]/.test(text)) return { no: /[^\x00-\x7f]/.test(text) ? NO.LETTERS : NO.SHAPE }; if (/[\\<>"'`{}|^]/.test(text)) return { no: NO.SHAPE };
  if (/^https:\/\/\[/i.test(text)) return { no: NO.NUMBER }; if (!/^https:\/\/[^/]/i.test(text)) return { no: /^[a-z][a-z0-9+.-]*:/i.test(text) ? NO.HTTPS : NO.SHAPE }; let u; try { u = new URL(text); } catch { return { no: NO.SHAPE }; }
  if (u.protocol !== 'https:') return { no: NO.HTTPS }; if (u.username || u.password || /^https:\/\/[^/?#]*@/i.test(text)) return { no: NO.SHAPE }; if (u.port || /^https:\/\/[^/?#]*:/i.test(text)) return { no: NO.SHAPE };
  const host = u.hostname.toLowerCase(), parts = host.split('.'), end = parts.at(-1); if (host.includes('[') || /^[0-9.]+$/.test(host) || /^\d+$/.test(end)) return { no: NO.NUMBER };
  if (parts.some(p => p.startsWith('xn--') || p.slice(2, 4) === '--')) return { no: NO.LETTERS }; if (parts.length < 2 || parts.length > 5 || host.length > 60 || !/^[a-z]{2,24}$/.test(end) || !parts.every(p => /^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/.test(p))) return { no: NO.SHAPE };
  if (on(ADULT, host)) return { no: NO.ADULT }; if (TLD.has(end)) return { no: /xxx|porn|sex|adult|cam|dating|bet|casino|poker/.test(end) ? NO.ADULT : NO.SHAPE }; if (on(SHORT, host)) return { no: NO.SHORT }; if (on(CHAT, host)) return { no: NO.CHAT }; if (on(FILES, host)) return { no: NO.FILE };
  // what follows ? and # is dropped: it is where trackers and "send him on to" addresses live
  const path = u.pathname; if (path.length > 120 || /%(?![0-9a-f]{2})/i.test(path) || /%(00|0a|0d|2f|5c|25)/i.test(path)) return { no: NO.SHAPE }; if (/\/\/|https?:|%3a|www\./i.test(path) || /^\/(url|amp|redirect|redir|out|away|goto|l)(\/|$)/i.test(path)) return { no: NO.SHORT }; if (EXTENSION.test(path.replace(/\/+$/, ''))) return { no: NO.FILE };
  if (rude(host) || rude(path)) return { no: NO.ADULT }; return { url: 'https://' + host + (path === '/' ? '' : path), host };
}
/* 1.1.1.1 for Families answers 0.0.0.0 for sites it files under harmful or adult. Only the site's name is sent. No answer means no link: better none than an unchecked one */
export function namer({ ask = (u, o) => fetch(u, o), at = 'https://family.cloudflare-dns.com/dns-query', wait = 3000, keep = 3600000, most = 200, clock = () => Date.now() } = {}) {
  const known = new Map(), open = new Map();
  const query = async (host, type) => { const r = await ask(`${at}?name=${encodeURIComponent(host)}&type=${type}`, { headers: { accept: 'application/dns-json' }, signal: AbortSignal.timeout(wait) }); if (!r.ok) throw new Error('dns ' + r.status); return r.json(); };
  const judge = j => { if (j.Status === 3) return NO.UNKNOWN; if (j.Status !== 0) return NO.AWAY; const a = (j.Answer || []).filter(x => x.type === 1 || x.type === 28).map(x => String(x.data)); if (/censored|blocked|filtered/i.test(JSON.stringify(j.Comment || ''))) return NO.BLOCKED; if (!a.length) return -1; if (a.some(d => d === '0.0.0.0' || d === '::')) return NO.BLOCKED; return a.some(inside) ? NO.UNKNOWN : NO.OK; };
  const look = async host => { try { let v = judge(await query(host, 'A')); if (v < 0) v = judge(await query(host, 'AAAA')); return v < 0 ? NO.UNKNOWN : v; } catch { return NO.AWAY; } };
  return host => { const k = known.get(host); if (k && clock() - k.at < keep) return Promise.resolve(k.v); if (open.has(host)) return open.get(host); const p = look(host).then(v => { open.delete(host); if (v !== NO.AWAY) { if (known.size >= most) known.delete(known.keys().next().value); known.set(host, { v, at: clock() }); } return v; }); open.set(host, p); return p; };
}
const inside = d => /^(0|10|127)\.|^169\.254\.|^192\.168\.|^172\.(1[6-9]|2\d|3[01])\.|^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.|^(22[4-9]|2[3-5]\d)\.|^::1$|^f[cd]|^fe[89ab]/i.test(d);
